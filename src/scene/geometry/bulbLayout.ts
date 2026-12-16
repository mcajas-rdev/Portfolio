/**
 * Hanging bulb rig, shared by AtticBulb (geometry) and the first-person intro (cord close-up).
 * Offsets below `rig` are local to the swinging rig group.
 */
export const BULB_LAYOUT = {
  rig: [0, 5.2, 0],
  bulbY: -1.66,
  /** Top of the pull cord (the cord group moves along Y when tugged). */
  cordAnchor: [0.12, -1.5, 0],
  /** Centre of the square pull ring, relative to the cord anchor. */
  ringCenterY: -0.93,
} as const;

/** World position of the pull ring at rest. */
export const BULB_RING_POSITION: readonly [number, number, number] = [
  BULB_LAYOUT.rig[0] + BULB_LAYOUT.cordAnchor[0],
  BULB_LAYOUT.rig[1] + BULB_LAYOUT.cordAnchor[1] + BULB_LAYOUT.ringCenterY,
  BULB_LAYOUT.rig[2] + BULB_LAYOUT.cordAnchor[2],
];
