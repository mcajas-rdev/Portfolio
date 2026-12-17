import type * as THREE from 'three';
import { LEANING_PAINTING, SIDE_SHELF, WORKBENCH } from '@/scene/geometry/atticShell';
import type { Vec3Tuple } from '@/scene/geometry/voxelGeometry';

/** One unit cube instance: scaled to `size`, placed and optionally tinted. */
export interface DecorInstance {
  position: Vec3Tuple;
  size: Vec3Tuple;
  rotation?: Vec3Tuple;
  color: THREE.ColorRepresentation;
}

/*
 * Visual hierarchy: every colour here is desaturated and darker than the 4 life boxes
 * (accents #d97706 / #c2703d / #10b981 / #e11d48), so the dressing reads as background noise.
 */
const THREE_DEG_18 = (18 * Math.PI) / 180;
const DUST = '#a39686';
const DUST_DARK = '#857a6c';
const IRON = '#5b6068';
const STEEL = '#8a9099';

/** Spare crates (crate texture × dusty tint). Back corners, front-left and a right-wall stack. */
export const SPARE_CRATES: DecorInstance[] = [
  { position: [-5.35, 0.31, -3.9], size: [0.62, 0.62, 0.62], rotation: [0, 0.15, 0], color: DUST },
  { position: [-5.38, 0.86, -3.95], size: [0.48, 0.48, 0.48], rotation: [0, -0.25, 0], color: DUST_DARK },
  { position: [-4.65, 0.25, -4.02], size: [0.5, 0.5, 0.5], rotation: [0, 0.1, 0], color: DUST_DARK },
  { position: [5.3, 0.3, -3.92], size: [0.6, 0.6, 0.6], rotation: [0, -0.12, 0], color: DUST },
  { position: [4.62, 0.22, -4.02], size: [0.44, 0.44, 0.44], rotation: [0, 0.2, 0], color: DUST_DARK },
  { position: [-5.5, 0.25, 3.0], size: [0.5, 0.5, 0.5], rotation: [0, 0.3, 0], color: DUST_DARK },
  // Dusty stack on the right wall, behind the trunk
  { position: [5.45, 0.27, 2.55], size: [0.54, 0.54, 0.54], rotation: [0, -0.2, 0], color: DUST },
  { position: [5.48, 0.74, 2.58], size: [0.4, 0.4, 0.4], rotation: [0, 0.18, 0], color: DUST_DARK },
  // Small trunk body (its iron bands and lock are small props below)
  { position: [5.37, 0.28, 1.5], size: [0.72, 0.56, 0.88], color: '#8f6f52' },
];

const BOOK_COLORS = ['#7d3a33', '#3e4f6e', '#4b6248', '#7a6338', '#5b4566', '#3f5f5c', '#80573a', '#4a5160'];

function shelfBooks(): DecorInstance[] {
  const { x, topY, minZ } = SIDE_SHELF;
  const standing: Array<[thickness: number, height: number]> = [
    [0.1, 0.38],
    [0.12, 0.32],
    [0.08, 0.42],
    [0.11, 0.34],
    [0.1, 0.36],
    [0.09, 0.3],
  ];
  const books: DecorInstance[] = [];
  let z = minZ + 0.32;
  standing.forEach(([t, h], i) => {
    books.push({ position: [x, topY + h / 2, z + t / 2], size: [0.26, h, t], color: BOOK_COLORS[i] });
    z += t + 0.012;
  });
  books.push({ position: [x, topY + 0.16, z + 0.12], size: [0.26, 0.36, 0.09], rotation: [0.38, 0, 0], color: BOOK_COLORS[6] });
  return books;
}

function shelfJars(): DecorInstance[] {
  const { x, topY, maxZ } = SIDE_SHELF;
  return [
    { position: [x, topY + 0.1, maxZ - 0.62], size: [0.13, 0.2, 0.13], color: '#6f8172' },
    { position: [x, topY + 0.21, maxZ - 0.62], size: [0.1, 0.03, 0.1], color: IRON },
    { position: [x, topY + 0.08, maxZ - 0.42], size: [0.12, 0.16, 0.12], color: '#7d6f57' },
    { position: [x, topY + 0.17, maxZ - 0.42], size: [0.09, 0.03, 0.09], color: IRON },
    { position: [x, topY + 0.12, maxZ - 0.24], size: [0.12, 0.24, 0.12], color: '#61727d' },
  ];
}

function workbenchTools(): DecorInstance[] {
  const { x, z, topY, pegboardX } = WORKBENCH;
  const wallX = pegboardX + 0.04;
  return [
    // Hanging on the pegboard: hammer, wrench, screwdriver
    { position: [wallX, 1.5, z - 0.5], size: [0.04, 0.36, 0.05], color: '#7a5d42' },
    { position: [wallX, 1.7, z - 0.5], size: [0.06, 0.08, 0.2], color: IRON },
    { position: [wallX, 1.52, z - 0.05], size: [0.03, 0.34, 0.05], color: STEEL },
    { position: [wallX, 1.71, z - 0.05], size: [0.03, 0.08, 0.13], color: STEEL },
    { position: [wallX, 1.68, z + 0.35], size: [0.05, 0.13, 0.05], color: '#874437' },
    { position: [wallX, 1.52, z + 0.35], size: [0.02, 0.2, 0.02], color: STEEL },
    // On the bench: toolbox with handle, paint can and bench vise, leaving the middle to the radio
    { position: [x + 0.02, topY + 0.09, z + 0.55], size: [0.32, 0.18, 0.5], color: '#7a3b31' },
    { position: [x + 0.02, topY + 0.21, z + 0.55], size: [0.04, 0.06, 0.3], color: IRON },
    { position: [x + 0.08, topY + 0.1, z - 0.72], size: [0.17, 0.2, 0.17], color: '#66704f' },
    { position: [x + 0.08, topY + 0.21, z - 0.72], size: [0.18, 0.02, 0.18], color: STEEL },
    { position: [x + 0.33, topY + 0.06, z - 0.46], size: [0.14, 0.12, 0.2], color: IRON },
  ];
}

/**
 * The interactive boombox (AtticRadio) in the middle of the workbench, its front turned ~18° from
 * the wall toward the room and the camera. Clear of the toolbox (z ≥ 0.7), the vise (z ≤ 0.04)
 * and the paint can (z ≤ -0.24) on the same bench top.
 */
export const RADIO_SPOT = {
  position: [WORKBENCH.x + 0.01, WORKBENCH.topY, 0.22] as Vec3Tuple,
  yaw: Math.PI / 2 - THREE_DEG_18,
} as const;

function trunkAndPainting(): DecorInstance[] {
  const { x, y, z, width, height, lean } = LEANING_PAINTING;
  return [
    // Iron bands wrapping the trunk + brass lock facing the room
    { position: [5.37, 0.285, 1.22], size: [0.74, 0.58, 0.06], color: IRON },
    { position: [5.37, 0.285, 1.78], size: [0.74, 0.58, 0.06], color: IRON },
    { position: [5.0, 0.42, 1.5], size: [0.04, 0.1, 0.09], color: '#8f7d4c' },
    // Faded canvas inside the leaning frame (pushed slightly toward the room)
    {
      position: [x - 0.025 * Math.cos(lean), y + 0.025 * Math.sin(lean), z],
      size: [0.02, height - 0.12, width - 0.12],
      rotation: [0, 0, -lean],
      color: '#5e6a63',
    },
  ];
}

/**
 * Small wooden cross on the back-wall post between Education and Experience, above the reach of
 * the open lids: a quiet personal detail in plain warm wood.
 */
const WOODEN_CROSS: DecorInstance[] = [
  { position: [-2.4, 2.72, -4.225], size: [0.08, 0.5, 0.05], color: '#9a7453' },
  { position: [-2.4, 2.84, -4.225], size: [0.3, 0.08, 0.05], color: '#9a7453' },
];

/** Untextured small props: books, jars, tools, trunk ironwork, the canvas and the cross (one draw call). */
export const SMALL_PROPS: DecorInstance[] = [
  ...WOODEN_CROSS,
  ...shelfBooks(),
  ...shelfJars(),
  ...workbenchTools(),
  ...trunkAndPainting(),
];
