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

export interface CrateKit {
  body: THREE.BufferGeometry;
  frame: THREE.BufferGeometry;
  lid: THREE.BufferGeometry;
  emblemPlate: THREE.BufferGeometry;
  glow: THREE.BufferGeometry;
  led: THREE.BufferGeometry;
  sticker: THREE.BufferGeometry;
  frameMaterial: THREE.MeshStandardMaterial;
  lidMaterial: THREE.MeshStandardMaterial;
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

  const geometries = [body, frame, lid, emblemPlate, glow, led, sticker];
  return {
    body,
    frame,
    lid,
    emblemPlate,
    glow,
    led,
    sticker,
    frameMaterial,
    lidMaterial,
    dispose: () => {
      for (const geometry of geometries) geometry.dispose();
      frameMaterial.dispose();
      lidMaterial.dispose();
    },
  };
}
