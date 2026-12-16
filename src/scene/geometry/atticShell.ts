import type * as THREE from 'three';
import { mergeVoxelBoxes, type VoxelBox } from '@/scene/geometry/voxelGeometry';
import { TRAPDOOR_LAYOUT } from '@/scene/physics/aabb';

/**
 * Static diorama shell of the attic, merged per material (3 draw calls total).
 *
 * Interior: x ∈ [-5.875, 5.875], z ∈ [-4.375, 4.5]. Wall props stay outside ATTIC_BOUNDS
 * (src/scene/physics/aabb.ts); the few that reach into the floor (workbench, trunk, stairwell)
 * are registered as ATTIC_PROP_OBSTACLES. Overhead timber hugs the side walls (|x| ≥ 4.9), so
 * nothing ever crosses between the 3/4 camera and the floor.
 *
 * Every timber box carries a vertex tint: dressing is darker/greyer than the 4 life boxes so
 * they keep the visual focus, and the stairwell fades to black as it goes down.
 */

/** Window on the back wall (shared by the frame below and the pane/light patch component). */
export const ATTIC_WINDOW: {
  center: [x: number, y: number];
  paneSize: [width: number, height: number];
  paneZ: number;
} = {
  center: [0, 2.45],
  paneSize: [1.3, 1.1],
  paneZ: -4.368,
};

const { opening, steps } = TRAPDOOR_LAYOUT;
const OPENING_MIN_X = opening.x - opening.halfW;
const OPENING_MAX_X = opening.x + opening.halfW;
const OPENING_DEPTH = opening.maxZ - opening.minZ;
const OPENING_CENTER_Z = (opening.minZ + opening.maxZ) / 2;

/** Splits a full-size slab into 4 pieces around the stairwell opening (same UVs, so no seams). */
function slabAroundOpening(minX: number, maxX: number, minZ: number, maxZ: number, y: number, height: number): VoxelBox[] {
  const piece = (x0: number, x1: number, z0: number, z1: number): VoxelBox => ({
    size: [x1 - x0, height, z1 - z0],
    position: [(x0 + x1) / 2, y, (z0 + z1) / 2],
  });
  return [
    piece(minX, maxX, minZ, opening.minZ),
    piece(minX, maxX, opening.maxZ, maxZ),
    piece(minX, OPENING_MIN_X, opening.minZ, opening.maxZ),
    piece(OPENING_MAX_X, maxX, opening.minZ, opening.maxZ),
  ];
}

/** Stair treads share the floor planks (lighter than timber) so they read clearly inside the dark well. */
function stairTreadBoxes(): VoxelBox[] {
  return Array.from({ length: steps.count }, (_, i): VoxelBox => ({
    size: [steps.width, 0.07, steps.run - 0.04],
    position: [opening.x, steps.firstTopY - i * steps.rise - 0.035, steps.firstZ + i * steps.run],
  }));
}

const FLOOR_BOXES: VoxelBox[] = [
  ...slabAroundOpening(-6.125, 6.125, -4.625, 4.5, -0.2, 0.4),
  ...stairTreadBoxes(),
];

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
  // Diorama plinth under the floor slab (open under the stairwell)
  ...slabAroundOpening(-6.275, 6.275, -4.7875, 4.6625, -0.55, 0.3),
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
  // Back wall timber framing: posts in the gaps of the box row (±2.4), framing the central window
  { size: [0.3, 5, 0.12], position: [-2.4, 2.5, -4.315] },
  { size: [0.3, 5, 0.12], position: [2.4, 2.5, -4.315] },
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
  ...windowFrameBoxes(),
];

const DRESSING_WOOD = '#a8927a';
const DARK_WOOD = '#7a6655';

/** Knee braces + a purlin high on each side wall: hints of the roof without crossing the view. */
function roofBraceBoxes(): VoxelBox[] {
  const run = 0.75;
  const rise = 0.9;
  const length = Math.hypot(run, rise);
  const angle = Math.atan2(rise, run);
  return ([-1, 1] as const).flatMap((side): VoxelBox[] => [
    { size: [0.16, 0.18, 8.7], position: [side * 4.95, 4.62, 0.05], tint: DARK_WOOD },
    ...[-2.9, -0.4, 2.2].map(
      (z): VoxelBox => ({
        size: [length, 0.14, 0.14],
        position: [side * (5.75 - run / 2), 3.75 + rise / 2, z],
        rotation: [0, 0, side * -angle],
        tint: DARK_WOOD,
      }),
    ),
  ]);
}

/** Old workbench against the left wall with a pegboard for the hanging tools. */
export const WORKBENCH = { x: -5.45, z: 0.4, topY: 0.9, pegboardX: -5.82 } as const;

function workbenchBoxes(): VoxelBox[] {
  const { x, z, topY } = WORKBENCH;
  const legs = [-1, 1].flatMap((dz) =>
    [-0.32, 0.32].map(
      (dx): VoxelBox => ({ size: [0.1, topY - 0.08, 0.1], position: [x + dx, (topY - 0.08) / 2, z + dz * 0.9], tint: DARK_WOOD }),
    ),
  );
  return [
    { size: [0.82, 0.08, 2.0], position: [x, topY - 0.04, z], tint: DRESSING_WOOD },
    { size: [0.7, 0.05, 1.86], position: [x, 0.24, z], tint: DARK_WOOD },
    ...legs,
    { size: [0.04, 0.95, 1.7], position: [WORKBENCH.pegboardX, 1.6, z], tint: '#8c7a66' },
  ];
}

/** Shelf on the right wall (books and jars rest on it). */
export const SIDE_SHELF = { x: 5.69, topY: 2.04, minZ: -1.6, maxZ: 0.2 } as const;

function sideShelfBoxes(): VoxelBox[] {
  const { x, topY, minZ, maxZ } = SIDE_SHELF;
  return [
    { size: [0.38, 0.08, maxZ - minZ], position: [x, topY - 0.04, (minZ + maxZ) / 2], tint: DRESSING_WOOD },
    { size: [0.3, 0.24, 0.08], position: [x + 0.03, topY - 0.2, minZ + 0.2], tint: DARK_WOOD },
    { size: [0.3, 0.24, 0.08], position: [x + 0.03, topY - 0.2, maxZ - 0.2], tint: DARK_WOOD },
  ];
}

/** Old painting leaning against the right wall (frame here; the canvas is a decor instance). */
export const LEANING_PAINTING = { x: 5.66, y: 0.55, z: -0.55, width: 0.95, height: 1.05, lean: 0.16 } as const;

function paintingFrameBoxes(): VoxelBox[] {
  const { x, y, z, width, height, lean } = LEANING_PAINTING;
  const bar = 0.08;
  const rotation: [number, number, number] = [0, 0, -lean];
  // Rotating by -lean about Z tilts the top toward +x, i.e. against the right wall
  const shift = (h: number): [number, number] => [x + h * Math.sin(lean), y + h * Math.cos(lean)];
  const [topX, topY] = shift(height / 2 - bar / 2);
  const [bottomX, bottomY] = shift(-height / 2 + bar / 2);
  return [
    { size: [0.06, bar, width], position: [topX, topY, z], rotation, tint: '#6b4f38' },
    { size: [0.06, bar, width], position: [bottomX, bottomY, z], rotation, tint: '#6b4f38' },
    { size: [0.06, height, bar], position: [x, y, z - width / 2 + bar / 2], rotation, tint: '#6b4f38' },
    { size: [0.06, height, bar], position: [x, y, z + width / 2 - bar / 2], rotation, tint: '#6b4f38' },
  ];
}

/** Stairwell: shaft lining fading to black, stringers, floor trim and a low left railing (treads live in the floor). */
function stairwellBoxes(): VoxelBox[] {
  const boxes: VoxelBox[] = [];
  const lining = 0.06;
  const bands: Array<[top: number, bottom: number, tint: string]> = [
    [0, -0.5, '#7a634e'],
    [-0.5, -1.0, '#2f241b'],
    [-1.0, -1.7, '#120d09'],
  ];
  for (const [top, bottom, tint] of bands) {
    const height = top - bottom;
    const y = (top + bottom) / 2;
    boxes.push(
      { size: [lining, height, OPENING_DEPTH], position: [OPENING_MIN_X - lining / 2, y, OPENING_CENTER_Z], tint },
      { size: [lining, height, OPENING_DEPTH], position: [OPENING_MAX_X + lining / 2, y, OPENING_CENTER_Z], tint },
      { size: [opening.halfW * 2, height, lining], position: [opening.x, y, opening.minZ - lining / 2], tint },
      { size: [opening.halfW * 2, height, lining], position: [opening.x, y, opening.maxZ + lining / 2], tint },
    );
  }
  boxes.push({ size: [opening.halfW * 2, 0.05, OPENING_DEPTH], position: [opening.x, -1.7, OPENING_CENTER_Z], tint: '#050302' });

  // Stringers under the tread ends
  const drop = steps.rise * steps.count + 0.25;
  const length = Math.hypot(OPENING_DEPTH, drop);
  for (const x of [OPENING_MIN_X + 0.04, OPENING_MAX_X - 0.04]) {
    boxes.push({
      size: [0.06, 0.16, length],
      position: [x, -drop / 2 - 0.12, OPENING_CENTER_Z],
      rotation: [Math.atan2(drop, OPENING_DEPTH), 0, 0],
      tint: '#4a3a2c',
    });
  }

  // Floor trim around the opening
  const trim = 0.12;
  boxes.push(
    { size: [opening.halfW * 2 + 2 * trim, 0.05, trim], position: [opening.x, 0.025, opening.minZ - trim / 2], tint: DRESSING_WOOD },
    { size: [opening.halfW * 2 + 2 * trim, 0.05, trim], position: [opening.x, 0.025, opening.maxZ + trim / 2], tint: DRESSING_WOOD },
    { size: [trim, 0.05, OPENING_DEPTH], position: [OPENING_MIN_X - trim / 2, 0.025, OPENING_CENTER_Z], tint: DRESSING_WOOD },
    { size: [trim, 0.05, OPENING_DEPTH], position: [OPENING_MAX_X + trim / 2, 0.025, OPENING_CENTER_Z], tint: DRESSING_WOOD },
  );

  // Low railing on the left side (the open hatch rests on the right side)
  const railX = OPENING_MIN_X - trim / 2;
  for (const z of [opening.minZ + 0.06, opening.maxZ - 0.06]) {
    boxes.push({ size: [0.09, 0.62, 0.09], position: [railX, 0.31, z], tint: DRESSING_WOOD });
  }
  boxes.push(
    { size: [0.08, 0.07, OPENING_DEPTH + 0.1], position: [railX, 0.62, OPENING_CENTER_Z], tint: DRESSING_WOOD },
    { size: [0.05, 0.05, OPENING_DEPTH - 0.1], position: [railX, 0.32, OPENING_CENTER_Z], tint: DARK_WOOD },
  );
  return boxes;
}

const DRESSING_BOXES: VoxelBox[] = [
  ...roofBraceBoxes(),
  ...workbenchBoxes(),
  ...sideShelfBoxes(),
  ...paintingFrameBoxes(),
  ...stairwellBoxes(),
];

export interface AtticShellGeometry {
  floor: THREE.BufferGeometry;
  walls: THREE.BufferGeometry;
  timber: THREE.BufferGeometry;
  dispose: () => void;
}

export function createAtticShell(): AtticShellGeometry {
  const floor = mergeVoxelBoxes(FLOOR_BOXES, 0.5);
  const walls = mergeVoxelBoxes(WALL_BOXES, 0.5);
  // Structural timber stays untinted (white); dressing and the stairwell carry their own tints
  const timber = mergeVoxelBoxes([...TIMBER_BOXES, ...DRESSING_BOXES], 1);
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
