import type * as THREE from 'three';
import { mergeVoxelBoxes, type VoxelBox } from '@/scene/geometry/voxelGeometry';

/**
 * Static diorama shell of the attic, merged per material (3 draw calls total).
 *
 * Interior: x ∈ [-5.875, 5.875], z ∈ [-4.375, 4.5]. Every prop placed against the walls stays
 * outside ATTIC_BOUNDS (src/scene/physics/aabb.ts), so collisions are unaffected.
 * The default 3/4 camera only sees the back wall up to y ≈ 3.4, so nothing crosses the front
 * of the view: overhead timber sits on top of the walls, never between camera and floor.
 */

/** Window on the back wall (shared by the frame below and the pane/light patch component). */
export const ATTIC_WINDOW: {
  center: [x: number, y: number];
  paneSize: [width: number, height: number];
  paneZ: number;
} = {
  center: [2.2, 2.35],
  paneSize: [1.3, 1.1],
  paneZ: -4.368,
};

const FLOOR_BOXES: VoxelBox[] = [{ size: [12.25, 0.4, 9.125], position: [0, -0.2, -0.0625] }];

const WALL_BOXES: VoxelBox[] = [
  { size: [12.25, 5, 0.25], position: [0, 2.5, -4.5] },
  { size: [0.25, 5, 8.875], position: [-6, 2.5, 0.0625] },
  { size: [0.25, 5, 8.875], position: [6, 2.5, 0.0625] },
];

const SIDE_BRACE_LENGTH = Math.hypot(3.4, 3.0);
const SIDE_BRACE_ANGLE = -Math.atan2(3.0, 3.4);

function windowFrameBoxes(): VoxelBox[] {
  const [cx, cy] = ATTIC_WINDOW.center;
  const [w, h] = ATTIC_WINDOW.paneSize;
  const bar = 0.14;
  const z = -4.31;
  return [
    { size: [w + 2 * bar, bar, bar], position: [cx, cy + h / 2 + bar / 2, z] },
    { size: [w + 2 * bar, bar, bar], position: [cx, cy - h / 2 - bar / 2, z] },
    { size: [bar, h, bar], position: [cx - w / 2 - bar / 2, cy, z] },
    { size: [bar, h, bar], position: [cx + w / 2 + bar / 2, cy, z] },
    // Muntins (cross) and sill
    { size: [0.06, h, 0.06], position: [cx, cy, -4.33] },
    { size: [w, 0.06, 0.06], position: [cx, cy, -4.33] },
    { size: [w + 0.5, 0.08, 0.26], position: [cx, cy - h / 2 - bar - 0.04, -4.25] },
  ];
}

const TIMBER_BOXES: VoxelBox[] = [
  // Diorama plinth under the floor slab
  { size: [12.55, 0.3, 9.45], position: [0, -0.55, -0.0625] },
  // Corner pillars (back corners + front wall caps)
  { size: [0.4, 5.3, 0.4], position: [-5.8, 2.65, -4.25] },
  { size: [0.4, 5.3, 0.4], position: [5.8, 2.65, -4.25] },
  { size: [0.4, 5.3, 0.3], position: [-6, 2.65, 4.45] },
  { size: [0.4, 5.3, 0.3], position: [6, 2.65, 4.45] },
  // Top plates (overhead beams resting on the walls)
  { size: [12.6, 0.32, 0.45], position: [0, 5.1, -4.45] },
  { size: [0.45, 0.32, 9.1], position: [-6, 5.1, 0] },
  { size: [0.45, 0.32, 9.1], position: [6, 5.1, 0] },
  // Baseboards
  { size: [11.3, 0.22, 0.08], position: [0, 0.11, -4.335] },
  { size: [0.08, 0.22, 8.6], position: [-5.835, 0.11, 0.2] },
  { size: [0.08, 0.22, 8.6], position: [5.835, 0.11, 0.2] },
  // Back wall timber framing
  { size: [0.3, 5, 0.12], position: [-1.4, 2.5, -4.315] },
  { size: [0.3, 5, 0.12], position: [4.3, 2.5, -4.315] },
  { size: [11.3, 0.22, 0.12], position: [0, 3.3, -4.315] },
  // Side wall framing: posts, rail and diagonal brace
  ...([-1, 1] as const).flatMap((side): VoxelBox[] => [
    { size: [0.12, 5, 0.3], position: [side * 5.815, 2.5, -1.2] },
    { size: [0.12, 5, 0.3], position: [side * 5.815, 2.5, 2.2] },
    { size: [0.12, 0.22, 8.6], position: [side * 5.815, 3.3, 0.2] },
    {
      size: [0.1, 0.18, SIDE_BRACE_LENGTH],
      position: [side * 5.82, 1.8, 0.5],
      rotation: [SIDE_BRACE_ANGLE, 0, 0],
    },
  ]),
  // Wall shelf (left of the back wall) with brackets
  { size: [2, 0.08, 0.38], position: [-3.4, 2.2, -4.185] },
  { size: [0.08, 0.24, 0.3], position: [-4.2, 2.04, -4.225] },
  { size: [0.08, 0.24, 0.3], position: [-2.6, 2.04, -4.225] },
  ...windowFrameBoxes(),
];

/** Top surface height of the wall shelf (books rest on it). */
export const SHELF_TOP_Y = 2.24;

export interface AtticShellGeometry {
  floor: THREE.BufferGeometry;
  walls: THREE.BufferGeometry;
  timber: THREE.BufferGeometry;
  dispose: () => void;
}

export function createAtticShell(): AtticShellGeometry {
  const floor = mergeVoxelBoxes(FLOOR_BOXES, 0.5);
  const walls = mergeVoxelBoxes(WALL_BOXES, 0.5);
  const timber = mergeVoxelBoxes(TIMBER_BOXES, 1);
  return {
    floor,
    walls,
    timber,
    dispose: () => {
      floor.dispose();
      walls.dispose();
      timber.dispose();
    },
  };
}
