# AGENTS.md — Guía para Agentes IA

Este archivo define las reglas de ingeniería y el mapa de skills instaladas para cualquier agente IA que colabore en el portfolio de **Mario Cajas Rodríguez**.

---

## 1. Contexto Rápido del Proyecto
- **Concepto:** Portfolio bilingüe (ES/EN) con un **Desván 3D estilo Paper Mario / HD-2D Voxel** (4 cajas interactivas: Estudios, Experiencia, Proyectos con CRT holográfico y Hobbies tipo inventario RPG) + **Modo Clásico instantáneo** sin 3D.
- **Documentación clave:** Lee [`docs/DESIGN_SPEC.md`](docs/DESIGN_SPEC.md) y [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) antes de hacer cambios estructurales.

---

## 2. Skills Instaladas (`.agents/skills/`)

Consulta la skill correspondiente antes de implementar cambios en cada área:

| Área | Skill en `.agents/skills/` | Cuándo leerla |
| :--- | :--- | :--- |
| Diseño visual, HUD, Cajas 1–4, Modo Clásico | `frontend-design` | Antes de diseñar o rediseñar cualquier pantalla o componente UI. |
| Arquitectura general de escena R3F | `r3f-fundamentals`, `threejs-react-three-fiber` | Al estructurar `<Canvas>`, hooks, lifecycles y carga lazy. |
| Animaciones 3D y cámara | `r3f-animation` | Al animar personaje, tapas de cajas, bombilla o `CameraRig` en `useFrame`. |
| Raycasting, hover, teclado y controles | `r3f-interaction` | Al trabajar con clics sobre cajas 3D, cursor y controles híbridos. |
| Materiales pixelados y sombras *Paper Mario* | `r3f-materials`, `threejs-textures`, `threejs-lighting` | Al configurar `NearestFilter`, `alphaTest`, `customDepthMaterial` e iluminación. |
| Rendimiento y optimización de modelos `.glb` | `threejs-performance`, `threejs-asset-pipeline` | Al añadir modelos voxel, `InstancedMesh`, compresión `gltfpack`/meshopt o auditar FPS. |

---

## 3. Reglas No Negociables del Repositorio

1. **Modo Clásico siempre aislado del 3D:** Nunca importes `three` o `@react-three/*` de forma estática desde `App.tsx`, `RetroHud.tsx` o `ClassicPortfolio.tsx`. La escena 3D debe permanecer detrás de `React.lazy`.
2. **Única fuente de verdad bilingüe:** Todo contenido visible del portfolio debe vivir en `src/data/` y `src/i18n/translations.ts` con soporte completo para `es` y `en`. No hardcodees textos en un solo idioma en los componentes.
3. **Cero `setState` dentro de `useFrame`:** Usa `usePortfolioStore.getState()` y `useRef` dentro del render loop 3D. Reutiliza instancias de `THREE.Vector3` fuera de `useFrame` para evitar basura en el GC.
4. **Limpieza de memoria GPU:** Cualquier textura, geometría o material creado manualmente en código debe llamar a `.dispose()` al desmontar el componente.
5. **Sin motores de físicas pesados:** Mantén las colisiones en `src/scene/physics/aabb.ts`. No introduzcas Rapier, Cannon ni Ammo salvo cambio explícito de alcance aprobado por el autor.
6. **Audio respetuoso:** Todo efecto de sonido debe pasar por `src/audio/sfx.ts` y permanecer silenciado por defecto hasta activación explícita del usuario.
7. **Verificación obligatoria antes de dar una tarea por terminada:** Ejecuta `npm run typecheck`, `npm run lint` y `npm run build`.
