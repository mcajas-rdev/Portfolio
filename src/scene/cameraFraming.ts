import { BACK_ROW_Z } from '@/scene/physics/aabb';

/** Vertical FOV used on landscape screens. */
export const BASE_FOV = 42;
const MAX_FOV = 66;
/** How far the camera may pull back (× the home offset) before widening the FOV instead. */
const MAX_DOLLY = 1.35;

/** Point the 3/4 diorama camera looks at when idle: room centre, nudged toward the stairwell. */
export const CAMERA_HOME_TARGET: readonly [number, number, number] = [0, 0.3, 0.35];
/** Camera offset from the home target (high 3/4 view from the front). */
export const CAMERA_HOME_OFFSET: readonly [number, number, number] = [0, 7.3, 9.4];
export const CAMERA_HOME_POSITION: [number, number, number] = [
  CAMERA_HOME_TARGET[0] + CAMERA_HOME_OFFSET[0],
  CAMERA_HOME_TARGET[1] + CAMERA_HOME_OFFSET[1],
  CAMERA_HOME_TARGET[2] + CAMERA_HOME_OFFSET[2],
];

/** Half-width that must stay visible at the back row: the 4 crates (x ±4.32) plus their labels. */
const BACK_ROW_HALF_WIDTH = 4.75;
const HOME_DISTANCE = Math.hypot(CAMERA_HOME_OFFSET[1], CAMERA_HOME_OFFSET[2]);
/** View-axis distance from the home target to the back row (the camera pitch is ≈ 38°). */
const TARGET_TO_BACK_ROW = (CAMERA_HOME_TARGET[2] - BACK_ROW_Z) * (CAMERA_HOME_OFFSET[2] / HOME_DISTANCE);

export interface CameraFraming {
  /** Vertical FOV in degrees. */
  fov: number;
  /** Multiplier applied to CAMERA_HOME_OFFSET. */
  dolly: number;
  /** How much the idle camera follows the player sideways (0 = fixed). */
  follow: number;
}

/**
 * Fits the whole back row on any aspect ratio: wide screens keep the base framing; narrow
 * (portrait) screens first dolly out, then widen the FOV, until ±BACK_ROW_HALF_WIDTH fits.
 */
export function computeCameraFraming(aspect: number): CameraFraming {
  const baseTan = Math.tan((BASE_FOV * Math.PI) / 360);
  const distanceAt = (dolly: number) => HOME_DISTANCE * dolly + TARGET_TO_BACK_ROW;
  const halfWidthAt = (tanHalfFov: number, dolly: number) => tanHalfFov * aspect * distanceAt(dolly);

  if (halfWidthAt(baseTan, 1) >= BACK_ROW_HALF_WIDTH) return { fov: BASE_FOV, dolly: 1, follow: 0.35 };

  const neededDistance = BACK_ROW_HALF_WIDTH / (baseTan * aspect);
  const dolly = Math.min(MAX_DOLLY, (neededDistance - TARGET_TO_BACK_ROW) / HOME_DISTANCE);
  const tanHalfFov = Math.max(baseTan, BACK_ROW_HALF_WIDTH / (aspect * distanceAt(dolly)));
  const fov = Math.min(MAX_FOV, (Math.atan(tanHalfFov) * 360) / Math.PI);
  // A tight frame cannot follow the player sideways without cropping the outer crates
  return { fov, dolly, follow: 0.08 };
}
