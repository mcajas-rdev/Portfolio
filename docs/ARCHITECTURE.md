# Arquitectura Técnica

Este documento detalla cómo está diseñada la aplicación internamente para conseguir una experiencia 3D que se sienta como un videojuego cuidado sin sacrificar velocidad de carga ni mantenibilidad.

---

## 1. Principio de Separación: Modo Clásico vs. Escena 3D (Lazy Loading)

```text
App.tsx
 ├── RetroHud (siempre montado, ligero; botón de luz bloqueado hasta introPhase === 'ready')
 ├── TechInspector "</>" (DOM puro; lee utils/sceneTelemetry, nunca three)
 ├── mode === 'classic'  --> ClassicPortfolio (0 KB de Three.js descargados)
 │                            └── ClassicFallbackNotice (aviso si se llegó por fallback)
 └── mode === 'game'     --> WebGLErrorBoundary  (error de Canvas/chunk → Clásico + aviso 'crashed')
                              └── React.lazy(() => import('@/scene/AtticExperience'))
                                   ├── three-core / r3f-vendor (chunks separados)
                                   ├── IntroOverlay (pantalla de entrada + "Saltar intro")
                                   ├── SceneTelemetryBridge (único escritor de sceneTelemetry)
                                   ├── ExplorationCompleteToast (tarjeta CTA tras el 4/4)
                                   └── capa DOM estable para las etiquetas <Html>
                             BoxOverlayHost (DOM/React sobre el Canvas: Papers / CRT / RPG)
```

- En `vite.config.ts`, `manualChunks` separa `three`, `@react-three/*`, `motion` y `react`. `dist/index.html` solo precarga (`modulepreload`) `react-vendor` y `motion-vendor`.
- **Modo inicial** (`getInitialMode()` en el store): `/?mode=classic` → Clásico; `prefers-reduced-motion: reduce` → Clásico; **sin WebGL** (`isWebGLAvailable()`, sonda cacheada en [`src/utils/webgl.ts`](../src/utils/webgl.ts)) → Clásico con `classicFallback = 'unsupported'`; si no, juego. En los dos primeros casos ni siquiera se sondea WebGL, y en los tres el navegador **no descarga Three.js**.
- `setMode('game')` pasa por `resolveMode()`: sin WebGL se queda en Clásico. R3F relanza al árbol de React los errores del `<Canvas>` (p. ej. al crear el contexto), así que el `WebGLErrorBoundary` los captura junto con fallos de carga del chunk lazy.
- Cuando se abre una caja (`activeBox !== null`), el `<Canvas>` cambia su `frameloop` a `'demand'`: solo se renderiza mientras algún muelle o prop llama a `invalidate()`. En reposo con el panel abierto se miden **0 draw calls WebGL**.

### Inspector técnico "Bajo el capó" (`</>` o tecla `I`)
- [`src/utils/sceneTelemetry.ts`](../src/utils/sceneTelemetry.ts) es TypeScript puro (sin `three` ni `@react-three/*`): un store observable mínimo (`getTelemetrySnapshot` / `subscribeTelemetry` / `publishTelemetry` / `resetTelemetry`) que el HUD consume con `useSyncExternalStore`. Así el panel vive en el chunk de entrada sin arrastrar Three.js al Modo Clásico.
- [`SceneTelemetryBridge`](../src/scene/SceneTelemetryBridge.tsx), dentro del `<Canvas>` lazy, es el único escritor. Con el inspector cerrado su `useFrame` retorna al instante (coste 0). Abierto, desactiva `renderer.info.autoReset` y resetea él una vez por frame: three limpia los contadores **después** del pase de sombras, así que con el reset automático faltarían esas draw calls. Publica draw calls, triángulos, geometrías/texturas GPU y FPS como máximo cada 400 ms, nunca llama a `invalidate()` y al desmontarse restaura `autoReset` y llama a `resetTelemetry()`.
- Con una caja abierta el frameloop descansa y no hay publicaciones: el panel lo muestra como **En reposo · 0 draw calls**. En Modo Clásico mide con Resource Timing los bytes reales de `three-core` / `r3f-vendor` / `AtticExperience` y de `/audio/` descargados en la visita (0 KB salvo que antes se entrara al desván).

### Progreso 4/4 y celebración
- `visitedBoxes` se rellena en `openBox` / `finishOpenBox`. `celebrationTriggered` solo se activa dentro de `closeBox` (modo juego, intro lista, 4 cajas visitadas, una única vez): nunca con el 4.º modal aún abierto.
- [`AtticCelebration`](../src/scene/AtticCelebration.tsx): un `InstancedMesh` de 32 piezas de confeti, oculto en reposo (0 draw calls; +1 durante ~2,6 s), con un `Object3D` reutilizado y sin partículas con `prefers-reduced-motion`. Suena el `fanfare` de `sfx.ts`, el bocadillo da las gracias y aparece la tarjeta CTA (copiar email, LinkedIn, CV), cerrable con `×` o `Escape`.
- Copiar email ([`useCopyEmail`](../src/hooks/useCopyEmail.ts)): `navigator.clipboard.writeText` con fallback a `textarea` oculto + `execCommand('copy')`; la dirección sale de `profile.links.email`. El HUD copia en 1 clic (pill "¡Copiado!"); el Modo Clásico mantiene el `mailto:` con un botón de copiar al lado.

### Intro en primera persona ([`src/scene/intro/`](../src/scene/intro/))
- `introTimeline.ts` define la coreografía (~4,15 s: `entering` 2,05 s → `pulling` 0,85 s → `transition` 1,25 s) como funciones puras del tiempo, derivadas de `TRAPDOOR_LAYOUT`, `ATTIC_SPAWN_POINT` y la posición de la bombilla (sin coordenadas mágicas).
- Sincronía sonora (orden real de un desván): primero se suben los 3 peldaños (0,14 → 1,40 s) y cada uno cruje al apoyar el pie (`footLanding` = 78 % del paso: ≈0,47 / 0,89 / 1,31 s); justo después se suelta la trampilla, que golpea el suelo a 1,78 s (`trapdoor` en el frame exacto del impacto) y rebota físicamente antes de `pulling`, donde suena `lightSwitch` al tirar de la cuerda. Si se salta la intro, la trampilla cae directamente.
- `IntroDirector` avanza un reloj en un `ref` dentro de `useFrame` y solo toca el store en los cambios de fase (`advanceIntroPhase`), además de disparar los SFX y el tirón de la cuerda. `skipIntro` salta directamente a `ready`.
- `CameraRig` y `PaperPlayer` leen ese reloj: el personaje permanece oculto mientras la cámara está en primera persona.
- **Repetir la entrada:** con el desván listo, la trampilla abierta es clicable (tooltip `↺ Repetir entrada`). `replayIntro()` vuelve a `entering` con la luz apagada y limpia destinos/hover; `AtticTrapdoor` detecta `introReplayCount`, levanta la hoja hasta su pose apuntalada (0,4 s) y la deja caer de nuevo con su golpe real tras el 3.er peldaño; `PaperPlayer` devuelve al personaje al spawn mientras está oculto. Si el visitante activó el sonido más tarde (radio/HUD), el clic precarga antes los samples de madera. El vals se funde al empezar la subida y vuelve a entrar con la bombilla (`transition`) sin duplicar el scheduler.

### Etiquetas `<Html>` con portal estable
- Todas las etiquetas flotantes de las cajas se montan con `portal` en una capa DOM fija creada por `AtticExperience` antes que el árbol 3D. Sin ella, drei recrea la raíz React de cada etiqueta cuando R3F conecta sus eventos y el desmontaje diferido de React 19 borraba la etiqueta nueva.
- Están siempre montadas y se ocultan con CSS (`invisible`), lo que además las saca del orden de tabulación. Igual el tooltip del radiocassette, el de la trampilla y el bocadillo del personaje.
- Su `position` es siempre un array constante: uno nuevo en cada render haría que R3F reaplicase la prop e invalidase el `frameloop="demand"` bajo un modal abierto.

### Bocadillo RPG del personaje ([`PlayerSpeechBubble`](../src/scene/PlayerSpeechBubble.tsx))
- Una línea sobre la cabeza, montada dentro del grupo raíz del jugador (sigue el paseo, no el giro de papel). Solo habla en eventos discretos del store (suscripción, nunca en `useFrame`): saludo al terminar la intro (~4,2 s), reacción breve (~3 s) a la luz y a la música, y una frase rotatoria cada vez que se toca o se clica al personaje (`pokePlayer()`, mini-salto + `blip`). Se cierra al instante cuando una caja empieza a abrirse o se repite la intro.

---

## 2. Técnica *Paper Mario / HD-2D* en Three.js / R3F

Implementada en [`src/scene/PaperPlayer.tsx`](../src/scene/PaperPlayer.tsx):

1. **¿Por qué NO `THREE.Sprite`?** Los sprites nativos de Three.js no proyectan sombras recortadas por transparencia.
2. **Solución pro:** Se usa una `PlaneGeometry` envuelta en `<Billboard lockX lockZ>` (siempre orientada hacia la cámara sin inclinarse hacia arriba/abajo) con:
   - `texture.magFilter = THREE.NearestFilter` y `minFilter = THREE.NearestFilter` (pixel-art 100% nítido sin borrosidad).
   - `alphaTest={0.5}` en el material para evitar errores de ordenación de transparencia en WebGL.
   - `customDepthMaterial` (`THREE.MeshDepthMaterial` con `RGBADepthPacking`, el mismo `map` y `alphaTest: 0.5`) para que **la silueta exacta del personaje proyecte sombra real** sobre el suelo de madera 3D.
   - Rotación suave de `0` a `Math.PI` en el eje Y (`flipGroupRef`) al cambiar de izquierda a derecha, replicando el giro icónico de *Paper Mario*.

### Diorama voxel procedural (0 KB de assets)

Implementado en [`src/scene/AtticRoom.tsx`](../src/scene/AtticRoom.tsx) y sus piezas (`AtticLighting`, `AtticBulb`, `AtticWindow`, `AtticDecor`, `AtticBox`):

- **Texturas pixel-art procedurales** ([`src/scene/textures/pixelTextures.ts`](../src/scene/textures/pixelTextures.ts)): `CanvasTexture` de 16–32 px dibujadas con un PRNG con semilla (siempre idénticas), `NearestFilter` sin mipmaps y `SRGBColorSpace`. `useAtticTextures()` es su **único propietario** y las libera con `.dispose()` al desmontar; el resto de componentes solo las reciben por props.
- **Geometría voxel fusionada** ([`src/scene/geometry/`](../src/scene/geometry/)): `createWorldUvBox` genera UVs en unidades de mundo (densidad de píxel constante y veta siguiendo el lado largo de cada cara) y `mergeVoxelBoxes` funde todos los bloques estáticos que comparten material en **una sola draw call** (suelo, paredes y estructura de madera = 3 llamadas). Las 4 cajas comparten un `CrateKit` (geometrías + materiales) creado una vez.
- **Luz única con sombra = `SpotLight`** en la bombilla (1 pase de sombra frente a los 6 de una `PointLight`), complementada por una `PointLight` de relleno **sin** sombra. Además, `customDepthMaterial` es el material que usan las sombras de SpotLight, así que la silueta del `PaperPlayer` se recorta correctamente.
- **Luz encendida ↔ apagada:** todas las luces permanecen montadas y se funden por `intensity` con `useLightLevel()` (montar/desmontar luces recompila todos los materiales). Con la bombilla apagada queda una penumbra azulada de luna (hemisférica fría + direccional desde la ventana + fondo/niebla azulados).
- **Cono volumétrico ligero:** `ConeGeometry` abierta con `AdditiveBlending`, gradiente pixelado y solo caras frontales (1 draw call, sin post-procesado).
- **Game feel con muelles** ([`src/scene/utils/spring.ts`](../src/scene/utils/spring.ts)): tapa de las cajas (asomarse, saltitos y rebote al cerrarse) y tirón de la cuerda, sin asignaciones por frame. Mientras un muelle se mueve se llama a `invalidate()` para que también anime con `frameloop="demand"`.
- **Decoración** (cajas, libros, telarañas, alfombra) siempre fuera de `ATTIC_BOUNDS`; los bloques repetidos usan `InstancedMesh`.
- **Ventana viva** ([`windowSky.ts`](../src/scene/textures/windowSky.ts)): un único `CanvasTexture` de 48×40 repintado a ~10 fps (solo se sube la textura en cada tick; 0 draw calls extra). De día, sol y 3 nubes que se desplazan con *wrap*; de noche, luna creciente, estrellas con fases propias y una estrella fugaz diagonal cada ~6,5–9,5 s. Se congela con un modal abierto y con `prefers-reduced-motion` (solo repinta al cambiar día/noche).
- **Polvo en suspensión de día y de noche:** un solo `<Sparkles>` (1 draw call), ámbar cálido con la bombilla y azul-plata lunar más tenue (`opacity` 0,32) a oscuras; `speed = 0` bajo un modal.
- **Props que asoman al abrir una caja** ([`src/scene/AtticBox.tsx`](../src/scene/AtticBox.tsx)): hojas de papel voxel en Estudios/Experiencia (geometría fusionada `kit.papers` con `vertexColors`), haz holográfico en Proyectos y estrella pixel-art en Personal. Cada uno es **1 draw call**, invisible con la caja cerrada, sin raycast ni sombra. `stepEmerging()` interpola su nivel 0 → 1 mientras la tapa se abre y, en cuanto el panel está arriba, lo fija en su pose final y deja de animarlo para que `frameloop="demand"` pueda reposar.

---

## 3. Físicas y Colisiones sin Motores WASM Pesados

Implementadas en [`src/scene/physics/aabb.ts`](../src/scene/physics/aabb.ts):

- En lugar de cargar Rapier o Cannon.js (~500 KB–1 MB), las colisiones del suelo del desván se resuelven con **círculo vs. AABB 2D en el plano XZ** + **gravedad vertical simple** para el salto.
- Esto permite:
  - Movimiento instantáneo y preciso (sin inercia "resbaladiza").
  - Empuje suave al rodear las cajas en modo teclado y llegada exacta frente a la caja en modo *click-to-walk*.
  - **Tap-to-walk:** un clic/toque en el suelo (`walkTargetPoint`, exclusivo con `walkTargetBox`) pasa por `resolveWalkTarget()`: se ignora en el hueco de la escalera o fuera del suelo y, si cae dentro de un prop o junto a una pared, se empuja al punto alcanzable más cercano con el mismo solver. El jugador camina con la misma física y se detiene al llegar, por timeout o si apenas avanza durante 0,35 s (bloqueado detrás de un obstáculo). Teclas, abrir/cerrar caja y cambiar de modo cancelan el destino. Un anillo pixelado (1 draw call solo mientras se ve) marca el destino.
  - Cero dependencias externas y latencia nula de inicialización.

---

## 4. Puente de Estado 3D ↔ UI con Zustand

Implementado en [`src/store/usePortfolioStore.ts`](../src/store/usePortfolioStore.ts):

- **Regla de oro de rendimiento en R3F:** Nunca llamar a `setState` de React en cada frame dentro de `useFrame`.
- El bucle 3D lee el estado mediante `usePortfolioStore.getState()` y almacena la posición continua del jugador en un `useRef<THREE.Vector3>` compartido entre `PaperPlayer` y `CameraRig`.
- Solo se disparan actualizaciones al store de Zustand en eventos discretos (entrar/salir del radio de una caja, abrir/cerrar caja, cambiar luz o sonido).

---

## 5. Audio Retro Procedural + Micro-samples Foley Lazy

Implementado en [`src/audio/sfx.ts`](../src/audio/sfx.ts):

- Usa la **Web Audio API** nativa para sintetizar ondas `square`, `triangle` y `sawtooth` en tiempo real (`lightSwitch`, `step`, `jump`, `boxOpen`, `crtPower`, `blip`). Cada voz desconecta todos sus nodos en `onended`.
- **Madera real de la intro:** dos grabaciones CC0 en [`public/audio/`](../public/audio/) (`stair-creak.mp3` ≈46 KB y `trapdoor-slam.mp3` ≈54 KB). `preloadIntroAudio()` las descarga y decodifica una sola vez (`AudioBuffer` cacheado en el contexto compartido) solo cuando el visitante activa el sonido (interruptor de la pantalla de entrada o HUD durante la intro) o pulsa «Entrar al desván» con el sonido ya activo: **el Modo Clásico y las visitas en silencio no descargan ni un byte**. Si falla, se reintenta en la siguiente llamada y, si un buffer aún no está listo, el SFX se omite en silencio.
  - Se reproduce una ventana medida de cada archivo con `start(now, offset, duration)` (sin recodificar): `stairCreak` = 0,31 s + 0,25 s (transitorio principal del crujido, sin el «crack» posterior) con `playbackRate` ×0,94 / ×1,06 / ×0,99 por peldaño; `trapdoor` = 0,24 s + 0,93 s (impacto a ≈7 ms del inicio). Envolvente con fade-in de 4 ms y fade-out lineal.
- **Foley del desván:** tres micro-samples recortados a nivel de frame MP3 (CBR, sin recodificar; 76 KB en total): `cassette-click.mp3` (11,5 KB), `chest-open.mp3` (24,5 KB) y `paper-crease.mp3` (39,9 KB). `preloadAtticAudio()` sigue la misma regla de cero bytes (solo tras activar el sonido en 3D: interruptor de entrada, HUD, botón de música o el propio radiocassette). Ventanas medidas sobre el decodificado de Chromium: `cassette` 0,075 s + 0,36 s (×1,06 «play» / ×0,94 «stop»), `boxOpen` → cofre 0,255 s + 0,60 s (chiptune de respaldo si aún no está decodificado) y `paperCrease` 0,28 s + 0,60 s.
  - `playBoxOpenSfx(box, delay)`: cofre en t = 0 y, solo en Estudios / Experiencia, papel a los 200 ms (apertura en el mundo, cuando emergen las hojas voxel) o 120 ms (salto desde el HUD). Se cancela si la caja se cierra o se sale del modo 3D antes.
- **Música independiente de los SFX:** `musicEnabled` (ON por defecto, audible solo con `soundEnabled`) se alterna con el radiocassette voxel del banco de trabajo ([`AtticRadio`](../src/scene/AtticRadio.tsx), 4 draw calls + 3 sprites de notas) o con el botón de música del HUD (`switchMusic()`). Al pulsarlo con todo silenciado, enciende sonido y música. En el desván ya listo, el vals entra tras un respiro de 180 ms para que se oiga el clic del cassette y se apaga con un fade de 0,18 s. El radiocassette late en cada compás real del vals (`getBgmBarPhase()`, reloj de audio) y se congela bajo un modal abierto (0 draw calls).
- **Música ambiente original** ([`src/audio/bgm.ts`](../src/audio/bgm.ts)): vals acogedor estilo *pueblecito retro* (3/4 a 108 BPM, 16 compases en Sol mayor, melodía propia) con celesta FM filtrada, piano suave en «um-pa-pa», bajo seno redondo y un pad muy ligero, programado con un scheduler `setInterval` de 25 ms y 400 ms de *lookahead* (sin huecos aunque un frame pesado, como abrir una caja, bloquee el hilo principal). Comparte el `AudioContext` de `sfx.ts` (`getSharedAudioContext()`), pasa por un paso-bajo (2800 Hz de día, 1100 Hz con la luz apagada) y un eco suave, y suena a volumen medio (pico ≈0,08) por debajo de los transitorios de los SFX. El grafo se crea al hacer fade-in (1,2 s) y se destruye tras el fade-out (0,8 s).
- [`useBackgroundMusic()`](../src/audio/useBackgroundMusic.ts), montado solo por `AtticExperience`, la activa cuando `soundEnabled && musicEnabled && mode === 'game' && introPhase ∈ {transition, ready}` y la pestaña está visible (`visibilitychange`); al desmontar (Modo Clásico o fallback WebGL) la apaga. Vive en el chunk 3D lazy: el Modo Clásico no la descarga.
- **Silenciado por defecto** (`soundEnabled: false`) para respetar a recruiters en oficinas; solo se activa bajo interacción explícita del usuario (HUD o pantalla de entrada), que además desbloquea el `AudioContext`.

---

## 6. Única Fuente de Verdad Bilingüe (ES / EN)

- Los datos en `src/data/` usan `LocalizedText` (`{ es: string; en: string }`).
- El diccionario de interfaz vive en `src/i18n/translations.ts` y se consume con `useI18n()`.
- El idioma inicial se detecta automáticamente desde `navigator.language` y se puede alternar en vivo desde el HUD actualizando `document.documentElement.lang`.
- La pista de controles se adapta al dispositivo con `useMediaQuery('(pointer: coarse)')` (reactiva): teclado + clic en escritorio, solo toques en pantallas táctiles (sin WASD ni Espacio).

---

## 7. Presupuesto de Rendimiento (medido en build de producción)

| Métrica | Objetivo | Medido | Cómo se mantiene |
| :--- | :--- | :--- | :--- |
| **Carga inicial / Modo Clásico (JS + CSS gzip)** | lo mínimo posible | **~130 KB** (`react-vendor` 71 + `motion-vendor` 28 + `index` 20 + CSS 11) | Escena 3D detrás de `React.lazy`; `index.html` solo precarga `react-vendor` y `motion-vendor` |
| **Escena 3D (lazy, gzip)** | solo bajo demanda | **~256 KB** (`three-core` 178 + `r3f-vendor` 60 + `AtticExperience` 20) | Chunks separados con `manualChunks`; nunca se piden en Clásico |
| **Draw calls en el Desván 3D** | `< 80` | **58–59** día / **60** noche en escritorio (+1 con el marcador de destino, +1 durante el confeti) · **52–53** en móvil · **0** en reposo con el panel abierto (visible en vivo en el inspector `</>`) | `InstancedMesh`, materiales compartidos, geometría voxel fusionada por material, props de caja de 1 draw call y `frameloop="demand"` |
| **Pixel Ratio (`dpr`)** | `[1, 2]` máx. | — | Evita renderizar a 3x/4x en móviles Retina |
| **Shadow Map** | `1024×1024` | 1 pase | Una sola `SpotLight` con sombra en la bombilla del desván |
| **Modelos `.glb`** | `5–30 KB` c/u | 0 modelos | Todo es geometría procedural; si se añaden, `gltfpack -cc -d -mi` (ver [`ASSETS_PIPELINE.md`](ASSETS_PIPELINE.md)) |
