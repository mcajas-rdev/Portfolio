# Pipeline de Assets 2D (Pixel Art) y 3D (Voxel)

Guía práctica para crear, exportar y optimizar los gráficos del portfolio manteniendo un peso diminuto y una estética coherente.

---

## 1. Logo y Personaje Pixel Art (*Paper Mario*)

### Asset actual ya integrado
- **`public/brand/logo.jpeg`**: Ilustración principal de marca (Mario saliendo de la caja `DEV` con cielo y colinas retro). Se usa en el favicon, OpenGraph, HUD, pantalla de entrada del desván y hero del Modo Clásico.
- **Paleta oficial extraída del logo:**
  - Sudadera roja con cordones blancos (`#c81e1e`), camiseta gris oscuro (`#374151`), pelo/bigote negro, piel cálida, madera de caja (`#8b5a2b`), letras doradas/ámbar (`#fbbf24`).

### Siguiente paso para el personaje jugable (`public/sprites/`)
El archivo actual es un `.jpeg` cuadrado con fondo (sin transparencia). Para que el personaje camine y proyecte su silueta exacta en el desván 3D, crea un **spritesheet PNG con fondo transparente** en `public/sprites/mario-sheet.png` (recomendado con **Aseprite** o **Piskel**):
- **Tamaño sugerido por frame:** `32×32` px o `48×48` px (siempre el mismo tamaño para cada frame).
- **Filas recomendadas:**
  1. `idle` (2–4 frames de respiración suave)
  2. `walk` (4–6 frames caminando lateralmente; el espejo izquierda/derecha lo hace el giro 3D de `PaperPlayer`)
  3. `jump` (1–2 frames saltando / cayendo)
  4. `interact` (2–3 frames abriendo caja / levantando el brazo)
- **Regla clave:** Exportar siempre sin suavizado (`Nearest Neighbor`) y con fondo 100% transparente (`alpha = 0`).

---

## 2. Modelos 3D Voxel (`public/models/`)

Para mantener el estilo bloque/Minecraft + colorido Mario con archivos ultraligeros:

### Herramientas recomendadas (gratuitas)
1. **Blockbench** *(ideal para el estilo Minecraft / cajas articuladas / CRT)*:
   - Permite modelar con cubos, pintar texturas pixel-art de `16×16` o `32×32` directamente sobre cada cara y exportar a **glTF Binary (`.glb`)**.
2. **MagicaVoxel** *(ideal para objetos voxel detallados: pala de pádel, mancuerna, mando retro, marco de foto)*:
   - Exportar a `.obj`/`.ply` → convertir a `.glb` (en Blender o Blockbench) fusionando caras coplanares para minimizar triángulos.

### Lista de modelos `.glb` planificados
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
