# Arquitectura Técnica

Este documento detalla cómo está diseñada la aplicación internamente para conseguir una experiencia 3D que se sienta como un videojuego cuidado sin sacrificar velocidad de carga ni mantenibilidad.

---

## 1. Principio de Separación: Modo Clásico vs. Escena 3D (Lazy Loading)

```text
App.tsx
 ├── RetroHud (siempre montado, ~ligero)
 ├── mode === 'classic'  --> ClassicPortfolio (0 KB de Three.js descargados)
 └── mode === 'game'     --> React.lazy(() => import('@/scene/AtticExperience'))
                              ├── three-core (chunk separado)
                              ├── r3f-vendor (chunk separado)
                              └── BoxOverlayHost (DOM/React sobre el Canvas)
```

- En `vite.config.ts`, `manualChunks` separa `three`, `@react-three/*`, `motion` y `react`.
- Si un visitante entra con `/?mode=classic` o tiene activado `prefers-reduced-motion: reduce` en su sistema operativo, el navegador **ni siquiera descarga Three.js ni los modelos 3D**.
- Cuando se abre una caja a pantalla completa (`activeBox !== null`), el `<Canvas>` cambia su `frameloop` a `'demand'`, reduciendo el uso de GPU/CPU prácticamente a cero mientras el usuario lee.

---

## 2. Técnica *Paper Mario / HD-2D* en Three.js / R3F

Implementada en [`src/scene/PaperPlayer.tsx`](../src/scene/PaperPlayer.tsx):

1. **¿Por qué NO `THREE.Sprite`?** Los sprites nativos de Three.js no proyectan sombras recortadas por transparencia.
2. **Solución pro:** Se usa una `PlaneGeometry` envuelta en `<Billboard lockX lockZ>` (siempre orientada hacia la cámara sin inclinarse hacia arriba/abajo) con:
   - `texture.magFilter = THREE.NearestFilter` y `minFilter = THREE.NearestFilter` (pixel-art 100% nítido sin borrosidad).
   - `alphaTest={0.5}` en el material para evitar errores de ordenación de transparencia en WebGL.
   - `customDepthMaterial` (`THREE.MeshDepthMaterial` con `RGBADepthPacking`, el mismo `map` y `alphaTest: 0.5`) para que **la silueta exacta del personaje proyecte sombra real** sobre el suelo de madera 3D.
   - Rotación suave de `0` a `Math.PI` en el eje Y (`flipGroupRef`) al cambiar de izquierda a derecha, replicando el giro icónico de *Paper Mario*.

---

## 3. Físicas y Colisiones sin Motores WASM Pesados

Implementadas en [`src/scene/physics/aabb.ts`](../src/scene/physics/aabb.ts):

- En lugar de cargar Rapier o Cannon.js (~500 KB–1 MB), las colisiones del suelo del desván se resuelven con **círculo vs. AABB 2D en el plano XZ** + **gravedad vertical simple** para el salto.
- Esto permite:
  - Movimiento instantáneo y preciso (sin inercia "resbaladiza").
  - Empuje suave al rodear las cajas en modo teclado y llegada exacta frente a la caja en modo *click-to-walk*.
  - Cero dependencias externas y latencia nula de inicialización.

---

## 4. Puente de Estado 3D ↔ UI con Zustand

Implementado en [`src/store/usePortfolioStore.ts`](../src/store/usePortfolioStore.ts):

- **Regla de oro de rendimiento en R3F:** Nunca llamar a `setState` de React en cada frame dentro de `useFrame`.
- El bucle 3D lee el estado mediante `usePortfolioStore.getState()` y almacena la posición continua del jugador en un `useRef<THREE.Vector3>` compartido entre `PaperPlayer` y `CameraRig`.
- Solo se disparan actualizaciones al store de Zustand en eventos discretos (entrar/salir del radio de una caja, abrir/cerrar caja, cambiar luz o sonido).

---

## 5. Audio Retro Procedural (0 KB de Assets)

Implementado en [`src/audio/sfx.ts`](../src/audio/sfx.ts):

- Usa la **Web Audio API** nativa para sintetizar ondas `square`, `triangle` y `sawtooth` en tiempo real (`lightSwitch`, `step`, `jump`, `boxOpen`, `crtPower`, `blip`).
- **Silenciado por defecto** (`soundEnabled: false`) para respetar a recruiters en oficinas; solo se activa bajo interacción explícita del usuario en el HUD.

---

## 6. Única Fuente de Verdad Bilingüe (ES / EN)

- Los datos en `src/data/` usan `LocalizedText` (`{ es: string; en: string }`).
- El diccionario de interfaz vive en `src/i18n/translations.ts` y se consume con `useI18n()`.
- El idioma inicial se detecta automáticamente desde `navigator.language` y se puede alternar en vivo desde el HUD actualizando `document.documentElement.lang`.

---

## 7. Presupuesto de Rendimiento Objetivo

| Métrica | Objetivo | Cómo se mantiene |
| :--- | :--- | :--- |
| **Modo Clásico (JS + CSS gzip)** | `< 80 KB` | Lazy-loading de `AtticExperience` + Tailwind CSS v4 purgado |
| **Draw calls en el Desván 3D** | `< 80` | `InstancedMesh` para bloques repetidos, materiales compartidos, modelos fusionados |
| **Pixel Ratio (`dpr`)** | `[1, 2]` máx. | Evita renderizar a 3x/4x en móviles Retina |
| **Shadow Map** | `1024×1024` | Una sola luz puntual con sombra en la bombilla del desván |
| **Tamaño por modelo `.glb`** | `5–30 KB` | Compresión con `gltfpack -cc -d -mi` (meshopt) |
