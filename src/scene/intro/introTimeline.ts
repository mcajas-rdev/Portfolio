import * as THREE from 'three';
import { BULB_RING_POSITION } from '@/scene/geometry/bulbLayout';
import { ATTIC_SPAWN_POINT, TRAPDOOR_LAYOUT } from '@/scene/physics/aabb';
import type { IntroPhase } from '@/types/portfolio';

/**
 * First-person intro choreography (~4.2 s), as pure functions of the phase-local time.
 * Every pose derives from TRAPDOOR_LAYOUT, ATTIC_SPAWN_POINT and the bulb layout: no magic coordinates.
 */
export const INTRO_TIMING = {
  /** Phase durations in seconds (2.05 + 0.85 + 1.25 = 4.15). */
  entering: 2.05,
  pulling: 0.85,
  transition: 1.25,
  /**
   * Real attic order: climb the 3 old treads first (0.14 → 1.40 s, one creak per tread), then the
   * propped hatch is let go right after the last tread: it falls, slams on the floor at 1.78 s and
   * rebounds (≈ 2.0 s, see AtticTrapdoor) before the camera moves on to the bulb cord (`pulling`).
   */
  climbStart: 0.14,
  climbEnd: 1.4,
  /** The propped hatch is let go; it falls open over `hatchFall` seconds. */
  hatchPushAt: 1.4,
  hatchFall: 0.38,
  /** Fraction of each step at which the foot lands on the next tread (its `stairCreak` cue). */
  footLanding: 0.78,
  /** Camera reaches the cord close-up, then tugs it. */
  pullApproach: 0.35,
  cordPullAt: 0.4,
  /** The player cut-out pops in once the camera has pulled away from the eye position. */
  playerRevealAt: 0.3,
} as const;

/** Phase-local intro clock, written by IntroDirector and read by the camera / player each frame. */
export interface IntroClock {
  phase: IntroPhase;
  time: number;
}

const { steps, opening } = TRAPDOOR_LAYOUT;
const EYE_HEIGHT = ATTIC_SPAWN_POINT.eye[1] - ATTIC_SPAWN_POINT.position[1];
/** Climb starts on this tread (0 = top) so exactly 3 steps reach the attic floor. */
const CLIMB_START_TREAD = 2;
const CLIMB_STEPS = CLIMB_START_TREAD + 1;
const STEP_DURATION = (INTRO_TIMING.climbEnd - INTRO_TIMING.climbStart) / CLIMB_STEPS;
const HEAD_BOB = 0.05;
/** Small dip of the head while tugging the cord. */
const PULL_DIP = 0.045;
const PULL_DIP_DURATION = 0.3;
/** Close-up of the cord: slightly below and in front of the ring, with the back wall behind it. */
const PULL_EYE_OFFSET: readonly [number, number, number] = [-0.04, -0.55, 0.95];
/** The close-up aims a bit below the ring so the ring sits in the upper third of the frame. */
const PULL_LOOK_DROP = 0.25;

/** Eye positions of the climb: treads CLIMB_START_TREAD … 0, then the spawn eye on the floor. */
const CLIMB_PATH: THREE.Vector3[] = [
  ...Array.from({ length: CLIMB_STEPS }, (_, i) => {
    const tread = CLIMB_START_TREAD - i;
    return new THREE.Vector3(
      opening.x,
      steps.firstTopY - tread * steps.rise + EYE_HEIGHT,
      steps.firstZ + tread * steps.run,
    );
  }),
  new THREE.Vector3(...ATTIC_SPAWN_POINT.eye),
];
const SPAWN_LOOK = new THREE.Vector3(...ATTIC_SPAWN_POINT.lookAt);
const RING = new THREE.Vector3(...BULB_RING_POSITION);
const PULL_EYE = RING.clone().add(new THREE.Vector3(...PULL_EYE_OFFSET));

/** Foot-landing time of every creaky step (one `stairCreak` each): ≈ 0.47 / 0.89 / 1.31 s. */
export const STEP_CUES: readonly number[] = Array.from(
  { length: CLIMB_STEPS },
  (_, i) => INTRO_TIMING.climbStart + (i + INTRO_TIMING.footLanding) * STEP_DURATION,
);

const clamp01 = (v: number) => THREE.MathUtils.clamp(v, 0, 1);
const easeInOutSine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const easeInCubic = (t: number) => t * t * t;

/** `dark` holds t = 0: at the foot of the stairs, eyes at floor level, looking at the moonlit boxes. */
export function sampleEntering(time: number, pos: THREE.Vector3, look: THREE.Vector3): void {
  const climb = Math.max(0, time - INTRO_TIMING.climbStart) / STEP_DURATION;
  const step = Math.min(CLIMB_STEPS - 1, Math.floor(climb));
  const s = clamp01(climb - step);
  pos.lerpVectors(CLIMB_PATH[step], CLIMB_PATH[step + 1], easeInOutSine(s));
  pos.y += Math.sin(Math.PI * s) * HEAD_BOB;
  look.lerpVectors(SPAWN_LOOK, RING, easeInOutSine(clamp01(time / INTRO_TIMING.entering)));
}

/** Eye leans in toward the cord, then dips with the tug. */
export function samplePulling(time: number, pos: THREE.Vector3, look: THREE.Vector3): void {
  pos.lerpVectors(CLIMB_PATH[CLIMB_STEPS], PULL_EYE, easeInOutSine(clamp01(time / INTRO_TIMING.pullApproach)));
  const dip = clamp01((time - INTRO_TIMING.cordPullAt) / PULL_DIP_DURATION);
  const offset = dip > 0 && dip < 1 ? -Math.sin(Math.PI * dip) * PULL_DIP : 0;
  pos.y += offset;
  look.copy(RING);
  look.y += offset * 0.5 - PULL_LOOK_DROP;
}

/**
 * Eased glide from the cord close-up to the 3rd-person pose. The look target follows a quadratic
 * Bézier through the box row, so the freshly lit boxes are revealed before the camera pulls back
 * (a straight blend would aim at the floor right under the lens halfway through).
 */
export function blendTransition(
  time: number,
  from: { pos: THREE.Vector3; look: THREE.Vector3 },
  to: { pos: THREE.Vector3; look: THREE.Vector3 },
  pos: THREE.Vector3,
  look: THREE.Vector3,
): void {
  const k = easeInOutCubic(clamp01(time / INTRO_TIMING.transition));
  pos.lerpVectors(from.pos, to.pos, k);
  const a = (1 - k) * (1 - k);
  const b = 2 * k * (1 - k);
  const c = k * k;
  look.set(
    a * from.look.x + b * SPAWN_LOOK.x + c * to.look.x,
    a * from.look.y + b * SPAWN_LOOK.y + c * to.look.y,
    a * from.look.z + b * SPAWN_LOOK.z + c * to.look.z,
  );
}
