# Pipeline de Assets 2D (Pixel Art) y 3D (Voxel)

Guía práctica para crear, exportar y optimizar los gráficos del portfolio manteniendo un peso diminuto y una estética coherente.

---

## 1. Logo y Personaje Pixel Art (*Paper Mario*)

### Asset actual ya integrado
- **`public/brand/logo.jpeg`**: Ilustración principal de marca (Mario saliendo de la caja `DEV` con cielo y colinas retro). Se usa en el favicon, OpenGraph, HUD, pantalla de entrada del desván y hero del Modo Clásico.
- **Paleta oficial extraída del logo:**
  - Sudadera roja con cordones blancos (`#c81e1e`), camiseta gris oscuro (`#374151`), pelo/bigote negro, piel cálida, madera de caja (`#8b5a2b`), letras doradas/ámbar (`#fbbf24`).

### Contrato del spritesheet del personaje (`PlayerSheet`)

Hoy el personaje se dibuja **proceduralmente en memoria** (`createProceduralPlayerSheet()` en [`src/scene/textures/playerSprites.ts`](../src/scene/textures/playerSprites.ts)). Cualquier PNG hecho a mano que respete este contrato lo sustituye **sin tocar `PaperPlayer`**:

| Propiedad | Valor exacto (`PLAYER_SHEET_LAYOUT`) |
| :--- | :--- |
| Archivo | `public/sprites/mario-sheet.png` (PNG-32, fondo 100% transparente, `alpha = 0`) |
| Tamaño total | **128 × 128 px** |
| Rejilla | **4 columnas × 4 filas** de frames de **32 × 32 px** (sin márgenes ni separación) |
| Orientación | El personaje mira **a la DERECHA** en todos los frames; el giro a la izquierda lo hace el *flip* de papel 3D |
| Anclaje | Centrado en horizontal y con las zapatillas en la parte baja del frame (en el sheet procedural llegan a `y ≈ 30` de 32) |

| Fila | Animación | Frames usados | FPS | Uso |
| :---: | :--- | :---: | :---: | :--- |
| 0 | `idle` | 2 (col. 0–1) | 2 | Respiración en reposo (bucle) |
| 1 | `walk` | 4 (col. 0–3) | 10 | Caminar (bucle) |
| 2 | `jump` | 2 (col. 0–1) | manual | Col. 0 = subiendo, col. 1 = cayendo |
| 3 | `openBox` | 2 (col. 0–1) | manual | Col. 0 = metiendo las manos en la caja, col. 1 = celebrando con el puño en alto |

Las columnas sobrantes de cada fila pueden quedar vacías (transparentes). Exporta siempre con *Nearest Neighbor* (Aseprite / Piskel), sin suavizado ni premultiplicar alpha: la sombra se recorta con `alphaTest = 0.5`, así que los bordes semitransparentes desaparecen.

**Cómo enchufarlo** (único cambio: `createPlayerResources()` en [`src/scene/PaperPlayer.tsx`](../src/scene/PaperPlayer.tsx)):

```ts
import { useTexture } from '@react-three/drei';
import { PLAYER_SHEET_LAYOUT, configurePixelSprite, type PlayerSheet } from '@/scene/textures/playerSprites';

const texture = useTexture('/sprites/mario-sheet.png'); // dentro del <Suspense> de la escena
const sheet: PlayerSheet = useMemo(() => {
  const own = texture.clone(); // textura propia: setSpriteFrame mueve su offset UV
  configurePixelSprite(own, PLAYER_SHEET_LAYOUT); // NearestFilter, sin mipmaps, sRGB, repeat 1/4
  return { texture: own, layout: PLAYER_SHEET_LAYOUT };
}, [texture]);
// El MeshDepthMaterial de la sombra recibe el mismo sheet.texture; ambos se liberan con .dispose() al desmontar.
```

Si el PNG usa otro tamaño de frame u otro número de frames, basta con pasar un `PlayerSheetLayout` propio: `setSpriteFrame()` calcula el offset UV a partir del layout.

---

## 2. Modelos 3D Voxel (`public/models/`)

Para mantener el estilo bloque/Minecraft + colorido Mario con archivos ultraligeros:

### Herramientas recomendadas (gratuitas)
1. **Blockbench** *(ideal para el estilo Minecraft / cajas articuladas / CRT)*:
   - Permite modelar con cubos, pintar texturas pixel-art de `16×16` o `32×32` directamente sobre cada cara y exportar a **glTF Binary (`.glb`)**.
2. **MagicaVoxel** *(ideal para objetos voxel detallados: pala de pádel, mancuerna, mando retro, marco de foto)*:
   - Exportar a `.obj`/`.ply` → convertir a `.glb` (en Blender o Blockbench) fusionando caras coplanares para minimizar triángulos.

### Lista de modelos `.glb` planificados (opcionales)

> Hoy **no hay ningún `.glb`**: cajas, CRT, trampilla, decoración y papeles son geometría voxel procedural fusionada (`src/scene/geometry/`) y los objetos de la Caja 4 son pixel-art SVG. Esta tabla queda como presupuesto si algún día se sustituyen por modelos hechos a mano.
| Archivo | Uso | Tamaño objetivo |
| :--- | :--- | :---: |
| `public/models/crate-education.glb` | Caja 1 (Estudios, con tapa separada para animar) | `< 15 KB` |
| `public/models/crate-experience.glb` | Caja 2 (Experiencia, con tapa separada) | `< 15 KB` |
| `public/models/crate-projects.glb` | Caja 3 (Proyectos, con estética tech/retro) | `< 20 KB` |
| `public/models/crate-hobbies.glb` | Caja 4 (Personal, con pegatinas/detalles) | `< 20 KB` |
| `public/models/retro-crt.glb` | Ordenador CRT de los 80/90 para el holograma | `< 30 KB` |
| `public/models/hobby-friends-frame.glb` | Marco de foto voxel (Amigos y familia) | `< 15 KB` |
| `public/models/hobby-dumbbell.glb` | Mancuerna voxel (Gimnasio) | `< 15 KB` |
| `public/models/hobby-padel-racket.glb` | Pala de pádel voxel (Pádel) | `< 15 KB` |
| `public/models/hobby-retro-gamepad.glb` | Mando retro voxel (Informática y juegos) | `< 15 KB` |

---

## 3. Optimización Obligatoria antes de subir un `.glb`

Antes de guardar cualquier modelo nuevo en `public/models/`, pásalo por **`gltfpack`** (meshopt) para comprimir geometría, cuantizar vértices y fusionar nodos:

```bash
npx gltfpack -i raw-model.glb -o public/models/model.glb -cc -d -mi
```

Y si quieres generar automáticamente un componente React Three Fiber tipado a partir del `.glb`:

```bash
npx gltfjsx public/models/model.glb --types --transform
```

> **Nota para Three.js:** En todas las texturas pixel-art cargadas sobre modelos voxel, aplica `texture.magFilter = THREE.NearestFilter`, `texture.minFilter = THREE.NearestFilter` y `texture.colorSpace = THREE.SRGBColorSpace`.
