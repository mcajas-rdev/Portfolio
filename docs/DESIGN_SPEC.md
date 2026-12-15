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

### Intro del desván (2–3 s, siempre saltable)
1. El usuario entra en el desván en penumbra.
2. Puede tirar de la cuerda de la bombilla para encender la luz cálida del desván e iluminar las 4 cajas (la bombilla queda con un suave balanceo físico y actúa luego como interruptor de luz desde el HUD).
3. Desde el segundo 0 tiene un enlace visible para ir directo al **Modo Clásico**.

### Cámara y Controles Híbridos (PC + Móvil)
- **Cámara diorama 3/4 elevada** (estilo *Captain Toad / Super Mario 3D World*): nunca bloquea el ratón ni usa cámara en primera persona mareante.
- **Teclado:** `WASD` / Flechas para caminar, `Espacio` para saltar, `E` / `Enter` para abrir la caja cercana, `ESC` para cerrar.
- **Ratón / Pantalla táctil:** Clic o toque directo en cualquier caja 3D → el personaje camina automáticamente hasta ella, abre la tapa y la cámara hace un zoom cinematográfico suave.

---

## 3. Las 4 Cajas Principales

| Caja | Contenido | Tono y Experiencia |
| :--- | :--- | :--- |
| **1. Estudios** | Formación académica, hitos, certificaciones | **Sobria y legible.** El personaje abre la caja y saca unos papeles → transición limpia a vista tipo hoja de papel retro con tipografía muy legible (`Inter`). |
| **2. Vida Laboral** | Experiencia profesional, logros y stack | **Sobria y legible.** Misma mecánica de papeles que la Caja 1 para que los recruiters escaneen el perfil sin fricción. |
| **3. Proyectos** | Proyectos de software, stack, repositorios y demos | **Creativa (Retro-Futurista).** Sale un **ordenador CRT de los 80/90** que, al encenderse, proyecta hologramas fosforescentes con el logo/icono de cada proyecto. En 1–2 clics se accede a descripción, stack, GitHub y demo en vivo. |
| **4. Hobbies y Personal** | Amigos y familia, Gimnasio, Pádel, Informática/Videojuegos | **Personal (Inventario RPG).** Interfaz de inspección tipo RPG: a la izquierda se inspecciona el objeto voxel correspondiente y a la derecha aparece la historia personal de por qué está ahí. |

---

## 4. HUD Fijo y Modo Clásico
- **HUD minimalista siempre visible arriba:**
  - Acceso rápido a las 4 cajas (permite saltar de una a otra sin volver al desván cada vez).
  - Enlaces directos siempre a mano: **GitHub, LinkedIn, Email y descarga directa de CV (PDF)**.
  - Selector de idioma **ES / EN**.
  - Interruptor de luz del desván + botón de sonido chiptune (**silenciado por defecto**).
  - Botón visible para cambiar al **Modo Clásico** (*"¿Con prisa? Modo clásico"* / *"In a rush? Classic mode"*).
- **Modo Clásico:**
  - Web limpia, tradicional y ultrarrápida para recruiters con prisa o usuarios con `prefers-reduced-motion`.
  - Comparte el 100% de los datos con el Modo 3D (`src/data/`).

---

## 5. Hoja de Ruta por Fases

### Fase 1 — Fundación y MVP Publicable *(En curso)*
- [x] Instalación de stack técnico + skills curadas de agentes IA + documentación completa.
- [x] Estructura de carpetas limpia, datos bilingües ES/EN, Modo Clásico instantáneo y HUD fijo.
- [x] Escena 3D base del desván, colisiones AABB, cámara diorama, personaje *PaperPlayer* y las 4 vistas de caja funcionales.
- [ ] Rellenar datos reales en `src/data/` y añadir PDFs de CV en `public/cv/`.
- [ ] Crear spritesheet PNG transparente de cuerpo completo del personaje (idle, caminar, saltar, abrir caja).

### Fase 2 — Arte Voxel y "Game Feel" Pulido
- [ ] Enriquecer el desván 3D con detalles voxel (vigas, estanterías, telarañas pixeladas, ventana con luz exterior).
- [ ] Modelar en **Blockbench / MagicaVoxel** (y comprimir con `gltfpack`) las 4 cajas temáticas, el monitor CRT 3D con holograma flotante y los 4 objetos voxel de la Caja 4 (marco de foto, mancuerna, pala de pádel, mando retro).
- [ ] Animaciones detalladas de apertura de cada caja (papeles volando en 1 y 2, CRT encendiéndose en 3, vista 3D giratoria del objeto en 4).
- [ ] Ajuste fino de rendimiento en móvil, fallback automático si WebGL no está disponible y despliegue en Cloudflare Pages / Vercel.
