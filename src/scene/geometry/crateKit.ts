import * as THREE from 'three';
import {
  BOX_FACE,
  mergeVoxelBoxes,
  placeGeometry,
  remapBoxFacesUv,
  type Vec3Tuple,
  type VoxelBox,
} from '@/scene/geometry/voxelGeometry';
import { CRATE_FRAME_UV, EMBLEM_BORDER_UV, type AtticTextures } from '@/scene/textures/pixelTextures';

/**
 * Shared geometry + materials for the 4 voxel crates. Built once and reused by every AtticBox,
 * so the crates cost GPU memory once and stay cheap to draw (5 calls per crate).
 *
 * Local layout (crate origin on the floor): body 1.2 × 1.06 × 1.2 centred at y = 0.55,
 * dark timber edges, iron hinges on the back and a lid hinged at LID_PIVOT.
 * The footprint (≤ 1.31) stays inside the ATTIC_BOX_LAYOUT collision boxes.
 */

/** Hinge axis of the lid, in crate-local space. Lid geometry is expressed relative to it. */
export const LID_PIVOT: Vec3Tuple = [0, 1.1, -0.62];

const EDGE = 0.11;
const HALF = 0.6;
const HINGE_TINT = '#8b93a1';

function frameBoxes(): VoxelBox[] {
  const boxes: VoxelBox[] = [];
  for (const x of [-HALF, HALF]) {
    for (const z of [-HALF, HALF]) {
      boxes.push({ size: [EDGE, 1.1, EDGE], position: [x, 0.55, z] });
    }
  }
  for (const y of [EDGE / 2, 1.1 - EDGE / 2]) {
    for (const z of [-HALF, HALF]) boxes.push({ size: [1.3, EDGE, EDGE], position: [0, y, z] });
    for (const x of [-HALF, HALF]) boxes.push({ size: [EDGE, EDGE, 1.09], position: [x, y, 0] });
  }
  for (const x of [-0.35, 0.35]) {
    boxes.push({ size: [0.22, 0.3, 0.04], position: [x, 0.93, -0.675], tint: HINGE_TINT });
    boxes.push({ size: [0.28, 0.08, 0.08], position: [x, 1.1, -0.66], tint: HINGE_TINT });
  }
  // Untinted wood boxes get an explicit white tint so every part shares the colour attribute.
  return boxes.map((box) => ({ ...box, tint: box.tint ?? '#ffffff' }));
}

/** Height of the hologram beam rising from the Projects crate (scaled 0 → 1 while it opens). */
export const BEAM_HEIGHT = 1.7;

/**
 * Open cone whose vertex colours fade from white at the base to black at the tip: with additive
 * blending black adds nothing, so the beam dissolves upward without any texture.
 * Its origin sits at the base so scaling Y grows the beam out of the crate.
 */
function createBeamGeometry(): THREE.BufferGeometry {
  const beam = new THREE.CylinderGeometry(0.46, 0.2, BEAM_HEIGHT, 14, 4, true);
  beam.translate(0, BEAM_HEIGHT / 2, 0);
  const positions = beam.getAttribute('position');
  const colors = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) {
    const fade = (1 - positions.getY(i) / BEAM_HEIGHT) ** 1.6;
    colors.fill(fade, i * 3, i * 3 + 3);
  }
  beam.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return beam;
}

const SHEET_SIZE: Vec3Tuple = [0.5, 0.68, 0.012];
const PAPER_TINTS = ['#f3ead6', '#fbf6ea', '#ece0c6'] as const;
const INK = '#8a8174';

/**
 * Three upright sheets fanned like a hand of cards (origin at their common base centre), the front
 * one "printed" with a heading bar and text lines so it reads as a CV page from the diorama camera.
 */
function createPapersGeometry(): THREE.BufferGeometry {
  const [width, height, thickness] = SHEET_SIZE;
  const sheets: VoxelBox[] = [-1, 0, 1].map((slot, i) => ({
    size: SHEET_SIZE,
    position: [slot * 0.14, height / 2 + (slot === 0 ? 0.06 : 0), -slot * 0.03 + i * 0.035],
    rotation: [0, slot * 0.12, -slot * 0.16],
    tint: PAPER_TINTS[i],
  }));
  const front = sheets[2];
  const [fx, fy, fz] = front.position;
  const frontRotation = front.rotation ?? [0, 0, 0];
  const lines: VoxelBox[] = [0.2, 0.12, 0.05, -0.02, -0.09].map((dy, i) => {
    const lineWidth = i === 0 ? width * 0.45 : width * (i % 2 ? 0.7 : 0.6);
    // Rotate the line's offset with the sheet so it stays glued to the front face
    const offset = new THREE.Vector3(-width * 0.33 + lineWidth / 2, dy, thickness / 2 + 0.003).applyEuler(
      new THREE.Euler(...frontRotation),
    );
    return {
      size: [lineWidth, i === 0 ? 0.035 : 0.02, 0.004],
      position: [fx + offset.x, fy + offset.y, fz + offset.z],
      rotation: frontRotation,
      tint: i === 0 ? '#b45309' : INK,
    };
  });
  return mergeVoxelBoxes([...sheets, ...lines], 1);
}

export interface CrateKit {
  body: THREE.BufferGeometry;
  frame: THREE.BufferGeometry;
  lid: THREE.BufferGeometry;
  emblemPlate: THREE.BufferGeometry;
  glow: THREE.BufferGeometry;
  led: THREE.BufferGeometry;
  sticker: THREE.BufferGeometry;
  beam: THREE.BufferGeometry;
  /** Hobbies only: pixel star that floats out of the open crate (reuses `textures.star`). */
  floatingStar: THREE.BufferGeometry;
  /** Education / Experience: three fanned voxel sheets peeking out of the open crate (one merged mesh). */
  papers: THREE.BufferGeometry;
  frameMaterial: THREE.MeshStandardMaterial;
  lidMaterial: THREE.MeshStandardMaterial;
  /** Only the Projects crate owns a beam, so it may drive this material's opacity directly. */
  beamMaterial: THREE.MeshBasicMaterial;
  /** Unlit so the star reads as a glowing pickup in moonlight too; only the Hobbies crate drives it. */
  starMaterial: THREE.MeshBasicMaterial;
  /** Untextured paper: vertex tints only (sheets in cream tones, printed lines in ink grey). */
  papersMaterial: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createCrateKit(textures: AtticTextures): CrateKit {
  const body = placeGeometry(new THREE.BoxGeometry(1.2, 1.06, 1.2), [0, 0.55, 0]);

  const frame = mergeVoxelBoxes(frameBoxes(), 2);

  const lid = new THREE.BoxGeometry(1.34, 0.14, 1.34);
  remapBoxFacesUv(
    lid,
    [BOX_FACE.right, BOX_FACE.left, BOX_FACE.bottom, BOX_FACE.front, BOX_FACE.back],
    CRATE_FRAME_UV,
  );
  placeGeometry(lid, [0, 0.07, -LID_PIVOT[2]]);

  const emblemPlate = new THREE.BoxGeometry(0.7, 0.52, 0.05);
  remapBoxFacesUv(
    emblemPlate,
    [BOX_FACE.right, BOX_FACE.left, BOX_FACE.top, BOX_FACE.bottom, BOX_FACE.back],
    EMBLEM_BORDER_UV,
  );
  placeGeometry(emblemPlate, [0, 0.56, 0.625]);

  const glow = placeGeometry(new THREE.PlaneGeometry(1.08, 1.08), [0, 1.085, 0], [-Math.PI / 2, 0, 0]);
  const led = placeGeometry(new THREE.BoxGeometry(0.08, 0.08, 0.03), [0.42, 0.93, 0.615]);
  // Star sticker slapped on the lid top (lid-pivot space), slightly rotated for charm
  const sticker = placeGeometry(
    new THREE.PlaneGeometry(0.36, 0.36),
    [0.36, 0.142, 0.92],
    [-Math.PI / 2, 0, 0.35],
  );

  const frameMaterial = new THREE.MeshStandardMaterial({
    map: textures.beam,
    vertexColors: true,
    roughness: 0.9,
  });
  const lidMaterial = new THREE.MeshStandardMaterial({ map: textures.crate, roughness: 0.85 });

  const beam = createBeamGeometry();
  const beamMaterial = new THREE.MeshBasicMaterial({
    color: '#5eead4',
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
    fog: false,
  });

  // Centred plane: the crate spins it around Y, so both faces show the (symmetric) star
  const floatingStar = new THREE.PlaneGeometry(0.62, 0.62);
  const starMaterial = new THREE.MeshBasicMaterial({
    map: textures.star,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const papers = createPapersGeometry();
  const papersMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });

  const geometries = [body, frame, lid, emblemPlate, glow, led, sticker, beam, floatingStar, papers];
  return {
    body,
    frame,
    lid,
    emblemPlate,
    glow,
    led,
    sticker,
    beam,
    floatingStar,
    papers,
    frameMaterial,
    lidMaterial,
    beamMaterial,
    starMaterial,
    papersMaterial,
    dispose: () => {
      for (const geometry of geometries) geometry.dispose();
      frameMaterial.dispose();
      lidMaterial.dispose();
      beamMaterial.dispose();
      starMaterial.dispose();
      papersMaterial.dispose();
    },
  };
}
