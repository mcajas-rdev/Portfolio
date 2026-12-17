# Especificación de Diseño y Producto — *El Desván de Cajas*

Documento vivo que recoge todas las decisiones funcionales, estéticas y de experiencia de usuario acordadas para el portfolio de **Mario Cajas Rodríguez**.

---

## 1. Concepto y Branding
- **Juego de palabras:** **Mario** (estética retro inspirada en el universo *Paper Mario / Mario 3D World / Captain Toad*) + **Cajas** (un desván 3D lleno de cajas donde cada caja guarda una faceta de su vida).
- **Identidad propia (sin infringir IP de Nintendo):** El personaje representa al propio Mario Cajas (pelo oscuro despeinado, bigote/perilla, sudadera roja con cordones blancos y camiseta gris oscura, basado en `public/brand/logo.jpeg`), evitando copiar gorra/peto/música oficial de Nintendo.
- **Estilo visual elegido:** **Paper Mario / HD-2D Voxel**
  - Entorno, suelo de madera, vigas, cajas, ordenador CRT y objetos personales en **3D estilo voxel / bloques** (rollo *Minecraft / MagicaVoxel / Captain Toad*) con iluminación cálida y sombras reales.
  - Personaje jugable en **2D pixel-art** viviendo dentro del mundo 3D, girando como una hoja de papel al cambiar de dirección y proyectando su silueta real en el suelo.

---

## 2. Flujo de Usuario y Controles

### Distribución del desván
- Las **4 cajas** están alineadas al **fondo** del desván (Estudios, Experiencia, Proyectos, Personal, de izquierda a derecha), con su etiqueta flotante numerada.
- La **trampilla con escalera** está en el **frente**: es por donde entra el visitante. La bombilla con cuerda cuelga en el centro y la ventana con luz exterior queda arriba a la derecha.

### Intro del desván (~4,2 s, siempre saltable)
1. **Pantalla de entrada** sobre el desván en penumbra: logo, botón **«Entrar al desván»**, interruptor de **sonido retro (OFF por defecto)** y enlace directo al **Modo Clásico**.
2. **Primera persona (2,05 s):** se suben 3 peldaños viejos, cada uno con un crujido de madera real en un tono ligeramente distinto (`stairCreak`); justo después se suelta la trampilla, que cae, golpea el suelo con un portazo real (`trapdoor`, en el frame exacto del impacto) y rebota.
3. **Tirón de la cuerda (0,85 s):** primer plano de la cuerda; al tirar se enciende la bombilla.
4. **Transición a tercera persona (1,25 s):** la cámara se desliza hasta la vista diorama mostrando primero las cajas iluminadas; el personaje aparece al alejarse la cámara.
5. **Música ambiente:** al encenderse la bombilla entra con fade-in un vals original, cálido y juguetón estilo *pueblecito retro* (celesta, piano suave y bajo redondo a 108 BPM) si el sonido está activado; suena en bucle continuo, también con una caja abierta; se vuelve más íntima con la luz apagada y se pausa al cambiar de pestaña.
6. **Saltar intro:** botón «Saltar intro (ESC)», `Esc` o `Espacio`, o saltar a una caja desde el HUD. Con `prefers-reduced-motion` la intro se omite.
7. El botón de luz del HUD queda **bloqueado (visual y funcionalmente)** hasta que termina la intro; después la bombilla funciona como interruptor.

### Cámara y Controles Híbridos (PC + Móvil)
- **Cámara diorama 3/4 elevada** (estilo *Captain Toad / Super Mario 3D World*): nunca bloquea el ratón ni usa cámara en primera persona mareante.
- **Teclado:** `WASD` / Flechas para caminar, `Espacio` para saltar, `E` / `Enter` para abrir la caja cercana, `ESC` para cerrar.
- **Ratón / Pantalla táctil:** Clic o toque directo en cualquier caja 3D → el personaje camina automáticamente hasta ella, abre la tapa y la cámara hace un zoom cinematográfico suave.

---

## 3. Las 4 Cajas Principales (vistas implementadas)

Al abrir una caja, el personaje camina hasta ella, la tapa se abre con un muelle y **asoma un objeto 3D** (1 draw call, congelado en cuanto aparece el panel). Después se muestra la vista DOM correspondiente sobre el desván desenfocado.

| Caja | En el desván 3D | Vista (panel) | Tono |
| :--- | :--- | :--- | :--- |
| **1. Estudios** | Asoman 3 hojas de papel voxel | **Dossier de papel retro:** pestaña de carpeta `01 · ESTUDIOS`, hojas apiladas, sello «Archivo 01-NN», fechas en `JetBrains Mono`, contenido en `Inter`, botón discreto **Descargar CV (PDF)** en el pie | Sobria y legible |
| **2. Experiencia** | Asoman 3 hojas de papel voxel | Mismo dossier (`02 · EXPERIENCIA`) con logros en viñetas y chips de stack | Sobria y legible |
| **3. Proyectos** | Haz holográfico verde | **Terminal CRT de los 80:** encendido del tubo, hologramas por proyecto (logos reales relucientes en fósforo o emblema pixel-art), descripción, stack, repositorio y demo en 1–2 clics | Creativa (retro-futurista) |
| **4. Personal** | Estrella pixel-art flotante | **Inventario RPG:** cofre con 4 objetos pixel-art, escenario de inspección con el personaje sosteniendo el objeto, hoja de atributos (Tipo · Ritual · Efecto) | Personal |

Tipografía: `Inter` para contenido, `JetBrains Mono` para fechas/stack/datos, `Silkscreen` solo para micro-etiquetas, pestañas y sellos. Todas las vistas respetan `prefers-reduced-motion` y no desbordan a 1440×900 ni a 390×844.

---

## 4. HUD Fijo y Modo Clásico
- **HUD minimalista siempre visible arriba:**
  - Acceso rápido a las 4 cajas (permite saltar de una a otra sin volver al desván cada vez).
  - Enlaces directos siempre a mano: **GitHub, LinkedIn, Email y descarga directa de CV (PDF)**.
  - Selector de idioma **ES / EN**.
  - Interruptor de luz del desván + botón de sonido chiptune (**silenciado por defecto**).
  - Botón visible para cambiar al **Modo Clásico** (*"¿Con prisa? Modo clásico"* / *"In a rush? Classic mode"*).
- **Modo Clásico:**
  - Web editorial, tradicional y ultrarrápida para recruiters con prisa o usuarios con `prefers-reduced-motion` (también con `/?mode=classic`).
  - **Hero:** logo enmarcado como una caja del desván, rol, nombre, ubicación, tagline y contacto directo (**CV PDF** como acción principal, GitHub, LinkedIn, email) + enlace «Explorar el Desván 3D».
  - **Índice** de anclas en orden de lectura de recruiter: Experiencia → Estudios → Proyectos → Personal.
  - Experiencia/Estudios en línea temporal (fecha | contenido), proyectos en tarjetas con franja de color, hobbies con su pixel-art y atributos en una lista sobria. Pie «Hablemos».
  - Comparte el 100% de los datos con el Modo 3D (`src/data/`) y **no descarga ni un byte de Three.js**.
- **Fallback automático a Clásico:**
  - Sin WebGL → arranca directamente en Clásico (ni siquiera se descarga el chunk 3D) y el botón de volver al desván queda inerte.
  - Si el `<Canvas>` falla en tiempo de ejecución, un `WebGLErrorBoundary` cambia a Clásico.
  - En ambos casos aparece un aviso bilingüe descartable explicando el motivo.

---

## 5. Hoja de Ruta por Fases

### Fase 1 — Fundación y MVP Publicable
- [x] Instalación de stack técnico + skills curadas de agentes IA + documentación completa.
- [x] Estructura de carpetas limpia, datos bilingües ES/EN, Modo Clásico instantáneo y HUD fijo.
- [x] Escena 3D base del desván, colisiones AABB, cámara diorama, personaje *PaperPlayer* y las 4 vistas de caja funcionales.
- [x] Datos reales en `src/data/` (ES/EN) y CVs PDF de 1 página en `public/cv/`.
- [ ] Spritesheet PNG hecho a mano del personaje (contrato en [`ASSETS_PIPELINE.md`](ASSETS_PIPELINE.md)); hoy es procedural.

### Fase 2 — Arte Voxel y "Game Feel" Pulido
- [x] Desván voxel procedural detallado (vigas, ventana, decoración, trampilla con escalera, bombilla con cuerda).
- [x] Intro en primera persona → tercera persona con SFX retro y opción de saltarla.
- [x] Vistas finales de las 4 cajas (dossier de papel, CRT holográfico, inventario RPG) y objetos 3D que asoman al abrir.
- [x] Fallback automático a Modo Clásico sin WebGL o si la escena 3D falla.
- [x] Configuración de despliegue en Vercel (`vercel.json`, SEO/OpenGraph, `robots.txt`, `sitemap.xml`) para `https://mcajas-r.dev`.
- [ ] Medición en dispositivos móviles reales tras el primer despliegue.
