# Mario Cajas Rodríguez — Portfolio Interactivo 3D (*El Desván de Cajas*)

Portfolio personal de **Mario Cajas Rodríguez (Desarrollador Web Full Stack · Ingeniería del Software, UPM)** construido como un diorama 3D estilo **Paper Mario / HD-2D Voxel** (un desván con 4 cajas que representan distintas áreas de su vida), acompañado de un **Modo Clásico instantáneo** (sin 3D ni animaciones) y soporte **bilingüe (ES / EN)** desde una única fuente de datos.

**🌐 En producción: [https://mcajas-r.dev](https://mcajas-r.dev)** · Modo Clásico directo: [https://mcajas-r.dev/?mode=classic](https://mcajas-r.dev/?mode=classic)

![Logo Mario Cajas DEV](public/brand/logo.jpeg)

---

## ¿Cómo funciona la web?

1. **Entrada al desván (Intro corta y saltable):** El visitante entra al desván a oscuras, tira de la cuerda de la bombilla para iluminar las 4 cajas (o salta directo al **Modo Clásico** desde el segundo 0).
2. **Exploración híbrida (PC y móvil):**
   - **Teclado:** `WASD` / Flechas para mover al personaje *Paper Mario* por el suelo del desván, `Espacio` para saltar, `E` / `Enter` para abrir la caja cercana, `ESC` para cerrar.
   - **Ratón / Táctil:** Clic o toque directo sobre cualquier caja 3D para que el personaje camine hacia ella y la abra automáticamente.
3. **Las 4 cajas:**
   - **Caja 1 — Estudios:** Sobria y legible. El personaje saca unos papeles y se muestra una ficha limpia con esencia retro.
   - **Caja 2 — Vida laboral:** Misma estética sobria y rápida de leer pensada para recruiters.
   - **Caja 3 — Proyectos:** Un ordenador **CRT retro-futurista** de los 80/90 que proyecta hologramas luminosos con los proyectos, stack y enlaces directos a GitHub/Demo.
   - **Caja 4 — Hobbies y lado personal:** Interfaz estilo **inventario RPG** (amigos/familia, gimnasio, pádel, informática/videojuegos) donde inspeccionas cada objeto a la izquierda y lees su historia a la derecha.
4. **HUD superior fijo:** Acceso rápido a las 4 cajas, enlaces directos (GitHub, LinkedIn, Email, descarga de CV en PDF), selector de idioma (`ES / EN`), interruptor de luz del desván, sonido chiptune (**silenciado por defecto**) y botón para alternar al **Modo Clásico**.
5. **Modo Clásico (0% 3D):** Pensado para recruiters con prisa, dispositivos modestos o usuarios con `prefers-reduced-motion`. **No descarga ni ejecuta Three.js** (`React.lazy`) y consume exactamente los mismos datos que el modo 3D. También accesible directamente mediante `/?mode=classic`.

---

## Stack Tecnológico

| Capa | Tecnología | Motivo |
| :--- | :--- | :--- |
| **Core Web** | **Vite 6 + React 19 + TypeScript (strict)** | SPA estática ultraligera, HMR instantáneo y code-splitting nativo. |
| **Motor 3D** | **Three.js + React Three Fiber v9 + `@react-three/drei`** | Estándar para experiencias 3D integradas con UI React, cargado con *lazy-loading*. |
| **Físicas / Colisiones** | **AABB + Gravedad propios en TypeScript (`0 KB`)** | Movimiento preciso tipo Mario sin cargar motores WASM de 500 KB–1 MB. |
| **Estado (3D ↔ UI)** | **Zustand v5** | Permite leer estado dentro de `useFrame` a 60 FPS sin re-renders en React. |
| **Estilos** | **Tailwind CSS v4** | CSS mínimo purgado + utilidades retro (`pixelated`, `crt-scanlines`). |
| **Animaciones UI** | **Motion (`LazyMotion` + `domAnimation`)** | Transiciones fluidas en papeles, CRT e inventario respetando `prefers-reduced-motion`. |
| **Audio SFX** | **Web Audio API nativa (`0 KB`)** | Sintetizador chiptune procedural sin archivos `.mp3` pesados. |
| **Debug 3D (solo dev)** | **Leva** | Ajustes visuales en desarrollo (`0 KB` en producción). |
| **Tipografía** | `Silkscreen` + `VT323` + `JetBrains Mono` + `Inter` | Equilibrio entre estética retro (HUD/CRT) y legibilidad profesional. |

---

## Skills para Agentes IA instaladas

Este repositorio incluye **10 skills curadas** desde [`skills.sh`](https://skills.sh/) en `.agents/skills/` (bloqueadas en [`skills-lock.json`](skills-lock.json)) para que cualquier agente de programación (Antigravity, Claude Code, Cursor, Codex, etc.) mantenga estándares altos de diseño visual y rendimiento en Three.js / R3F:

| Origen | Skills instaladas | Propósito en este proyecto |
| :--- | :--- | :--- |
| `anthropics/skills` | `frontend-design` | Dirección estética coherente (HUD, papeles, CRT, Modo Clásico) evitando diseños genéricos. |
| `CloudAI-X/threejs-skills` | `threejs-react-three-fiber`, `threejs-performance`, `threejs-asset-pipeline`, `threejs-lighting`, `threejs-textures` | Optimización de draw calls, sombras `customDepthMaterial`, texturas `NearestFilter`, compresión glTF/meshopt. |
| `enzed/r3f-skills` | `r3f-fundamentals`, `r3f-animation`, `r3f-interaction`, `r3f-materials` | Buenas prácticas de R3F (`useFrame` sin `setState`, `dispose()`, picking y materiales). |

Consulta [`AGENTS.md`](AGENTS.md) para ver las reglas de uso de estas skills en el repo.

---

## Guía para Desarrolladores (Instalación y Comandos)

### Requisitos previos
- **Node.js** `>= 20` (probado con Node 26 y npm 12)
- **Git**

### 1. Clonar e instalar dependencias

```bash
git clone https://github.com/mcajas-rdev/Portfolio.git
cd Portfolio
npm install
```

### 2. (Opcional) Restaurar o actualizar skills de agentes IA

Las skills ya vienen copiadas en `.agents/skills/` y fijadas en `skills-lock.json`. Si necesitas restaurarlas en otra máquina:

```bash
npm run skills:restore
```

### 3. Comandos disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Levanta el servidor local de Vite con HMR en `http://localhost:5173`. |
| `npm run build` | Ejecuta chequeo de TypeScript (`tsc -b`) y genera el bundle optimizado en `dist/`. |
| `npm run preview` | Sirve localmente la build de producción (`dist/`) para verificarla. |
| `npm run typecheck` | Verifica tipos TypeScript en modo estricto sin emitir archivos. |
| `npm run lint` | Ejecuta ESLint sobre todo el código fuente. |

---

## Estructura de Carpetas

```text
.
├── .agents/skills/          # Skills de agentes IA (skills.sh)
├── docs/
│   ├── ARCHITECTURE.md      # Arquitectura técnica, Paper Mario HD-2D y rendimiento
│   ├── ASSETS_PIPELINE.md   # Guía de sprites 2D, Blockbench/MagicaVoxel y gltfpack
│   └── DESIGN_SPEC.md       # Especificación completa de producto, estética y UX
├── public/
│   ├── brand/logo.jpeg      # Logo pixel-art principal de Mario Cajas DEV
│   ├── cv/                  # CVs descargables en PDF (ES y EN)
│   ├── models/              # Modelos voxel .glb optimizados (meshopt)
│   └── sprites/             # Spritesheets PNG transparentes (personaje e iconos)
├── src/
│   ├── audio/               # Sintetizador chiptune Web Audio API (sfx.ts)
│   ├── components/
│   │   ├── boxes/           # Vistas de las 4 cajas (Papeles, CRT Holograma, Inventario RPG)
│   │   ├── classic/         # Modo Clásico sin 3D (ClassicPortfolio.tsx)
│   │   └── hud/             # Barra HUD retro fija (RetroHud.tsx)
│   ├── data/                # Única fuente de verdad bilingüe (ES/EN)
│   ├── i18n/                # Diccionario de interfaz y hook useI18n
│   ├── scene/               # Escena 3D lazy-loaded (R3F, PaperPlayer, AtticRoom, AABB)
│   ├── store/               # Estado global Zustand (puente 3D <-> UI)
│   ├── styles/              # Tailwind CSS v4 y utilidades retro
│   ├── types/               # Tipos TypeScript compartidos
│   ├── App.tsx              # Selector de modo + lazy-loading de escena 3D
│   └── main.tsx             # Punto de entrada React 19
├── AGENTS.md                # Guía para agentes IA en este repositorio
├── skills-lock.json         # Lockfile de skills instaladas
└── vite.config.ts           # Configuración Vite + Tailwind v4 + manualChunks
```

---

## Cómo editar el contenido del portfolio

Todo el contenido real (perfil, estudios, experiencia, proyectos y hobbies) vive centralizado en **`src/data/`**. Al editar cualquier archivo ahí, los cambios se reflejan automáticamente tanto en el **Modo 3D (las 4 cajas)** como en el **Modo Clásico**, en Español e Inglés:

- `src/data/profile.ts` — Nombre, rol, enlaces (GitHub, LinkedIn, Email) y rutas de CV PDF.
- `src/data/education.ts` — Caja 1 (Estudios).
- `src/data/experience.ts` — Caja 2 (Experiencia laboral).
- `src/data/projects.ts` — Caja 3 (Proyectos para el CRT holográfico).
- `src/data/hobbies.ts` — Caja 4 (Hobbies y objetos voxel del inventario RPG).

Los CVs descargables viven en `public/cv/Mario_Cajas_CV_ES.pdf` y `public/cv/Mario_Cajas_CV_EN.pdf` (1 página A4 cada uno). Si cambias los datos de `src/data/`, regenera también los PDFs para que no se desincronicen.

---

## Despliegue en Vercel

El sitio es una SPA estática de Vite y se despliega en **Vercel** bajo el dominio **`https://mcajas-r.dev`**.

1. **Importar el repo** en Vercel (*Add New → Project*). La configuración vive en [`vercel.json`](vercel.json): framework `vite`, `npm run build` y salida en `dist/`.
2. **Dominio:** en *Settings → Domains* añade `mcajas-r.dev` (y `www.mcajas-r.dev` redirigiendo al apex) y crea en tu DNS los registros que indique Vercel.
3. **Cabeceras** (definidas en `vercel.json`):
   - `/assets/*` → `Cache-Control: public, max-age=31536000, immutable` (los nombres llevan hash de contenido).
   - Todas las rutas → `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`.
4. **SEO:** `index.html` declara la URL canónica, Open Graph y Twitter Card; `public/robots.txt` y `public/sitemap.xml` apuntan a `https://mcajas-r.dev/`.
5. **Cada push a `main`** genera un despliegue de producción; las ramas y PRs obtienen *Preview Deployments* automáticos. Antes de fusionar: `npm run typecheck && npm run lint && npm run build`.

---

## Documentación Técnica Detallada

- **[Especificación de Diseño y UX (`docs/DESIGN_SPEC.md`)](docs/DESIGN_SPEC.md)** — Qué hace cada escena, cada caja, controles, accesibilidad y fases de desarrollo.
- **[Arquitectura Técnica (`docs/ARCHITECTURE.md`)](docs/ARCHITECTURE.md)** — Cómo funciona el renderizado *Paper Mario / HD-2D*, colisiones AABB, lazy-loading y presupuesto de rendimiento.
- **[Pipeline de Assets 2D y 3D (`docs/ASSETS_PIPELINE.md`)](docs/ASSETS_PIPELINE.md)** — Cómo crear y optimizar el spritesheet del personaje y los modelos voxel en Blockbench/MagicaVoxel.
- **[Guía para Agentes IA (`AGENTS.md`)](AGENTS.md)** — Convenciones estrictas de código, R3F y skills del proyecto.
