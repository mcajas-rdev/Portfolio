import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { UvRect } from '@/scene/textures/pixelTextures';

export type Vec3Tuple = [number, number, number];

export interface VoxelBox {
  size: Vec3Tuple;
  position: Vec3Tuple;
  rotation?: Vec3Tuple;
  /** Per-box vertex tint (the material needs `vertexColors`). */
  tint?: THREE.ColorRepresentation;
}

/** Face order produced by THREE.BoxGeometry (one segment → 4 vertices per face). */
export const BOX_FACE = {
  right: 0,
  left: 1,
  top: 2,
  bottom: 3,
  front: 4,
  back: 5,
} as const;

const VERTICES_PER_FACE = 4;

/**
 * Box with UVs expressed in world units: tiling textures keep a constant texel density on any size,
 * and the texture's U axis always follows the longest edge of each face (wood grain along beams).
 */
export function createWorldUvBox(
  width: number,
  height: number,
  depth: number,
  repeatsPerUnit: number,
): THREE.BoxGeometry {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  const uv = geometry.getAttribute('uv');
  const faceSizes: Array<[number, number]> = [
    [depth, height],
    [depth, height],
    [width, depth],
    [width, depth],
    [width, height],
    [width, height],
  ];

  faceSizes.forEach(([du, dv], face) => {
    const swap = dv > du;
    for (let i = 0; i < VERTICES_PER_FACE; i++) {
      const index = face * VERTICES_PER_FACE + i;
      const u = uv.getX(index);
      const v = uv.getY(index);
      const worldU = swap ? v * dv : u * du;
      const worldV = swap ? u * du : v * dv;
      uv.setXY(index, worldU * repeatsPerUnit, worldV * repeatsPerUnit);
    }
  });
  uv.needsUpdate = true;
  return geometry;
}

/** Squeezes the UVs of the given faces into a small rect, e.g. to skin thin edges with a flat border colour. */
export function remapBoxFacesUv(
  geometry: THREE.BufferGeometry,
  faces: readonly number[],
  [u0, v0, u1, v1]: UvRect,
): void {
  const uv = geometry.getAttribute('uv');
  for (const face of faces) {
    for (let i = 0; i < VERTICES_PER_FACE; i++) {
      const index = face * VERTICES_PER_FACE + i;
      uv.setXY(index, u0 + uv.getX(index) * (u1 - u0), v0 + uv.getY(index) * (v1 - v0));
    }
  }
  uv.needsUpdate = true;
}

const scratchMatrix = new THREE.Matrix4();
const scratchQuaternion = new THREE.Quaternion();
const scratchEuler = new THREE.Euler();
const scratchPosition = new THREE.Vector3();
const unitScale = new THREE.Vector3(1, 1, 1);
const scratchColor = new THREE.Color();

/** Applies a position + Euler rotation to a geometry in place. */
export function placeGeometry<T extends THREE.BufferGeometry>(
  geometry: T,
  position: Vec3Tuple,
  rotation: Vec3Tuple = [0, 0, 0],
): T {
  scratchEuler.set(rotation[0], rotation[1], rotation[2]);
  scratchQuaternion.setFromEuler(scratchEuler);
  scratchPosition.set(position[0], position[1], position[2]);
  scratchMatrix.compose(scratchPosition, scratchQuaternion, unitScale);
  geometry.applyMatrix4(scratchMatrix);
  return geometry;
}

/** Merges already placed geometries into one draw call and frees the intermediate parts. */
export function mergeAndDispose(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  if (!merged) throw new Error('Voxel geometry merge failed: parts have incompatible attributes');
  return merged;
}

/**
 * Bakes many static voxel boxes sharing one material into a single geometry (one draw call).
 * Boxes keep world-space UVs so a single tiling texture covers all of them consistently.
 */
export function mergeVoxelBoxes(boxes: readonly VoxelBox[], repeatsPerUnit: number): THREE.BufferGeometry {
  const useTint = boxes.some((box) => box.tint !== undefined);

  const parts = boxes.map((box) => {
    const geometry = createWorldUvBox(box.size[0], box.size[1], box.size[2], repeatsPerUnit);
    if (useTint) {
      scratchColor.set(box.tint ?? 0xffffff);
      const count = geometry.getAttribute('position').count;
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        colors[i * 3] = scratchColor.r;
        colors[i * 3 + 1] = scratchColor.g;
        colors[i * 3 + 2] = scratchColor.b;
      }
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    return placeGeometry(geometry, box.position, box.rotation);
  });

  return mergeAndDispose(parts);
}
