/**
 * Allocation-free damped spring for "game feel" motion (lid bounces, cord tugs).
 * Mutates the given state so it can live inside a `useRef` and be stepped from `useFrame`.
 */
export interface SpringState {
  value: number;
  velocity: number;
}

export interface SpringConfig {
  stiffness: number;
  damping: number;
}

const MAX_SUBSTEP = 1 / 120;
const REST_EPSILON = 1e-3;

/**
 * Advances the spring toward `target` using semi-implicit Euler with fixed sub-steps,
 * so the motion stays stable and frame-rate independent.
 * Returns `true` while the spring is still moving (useful to keep `invalidate()`-ing on demand).
 */
export function stepSpring(
  state: SpringState,
  target: number,
  { stiffness, damping }: SpringConfig,
  delta: number,
): boolean {
  let remaining = Math.min(delta, 0.1);
  while (remaining > 0) {
    const h = Math.min(remaining, MAX_SUBSTEP);
    const acceleration = stiffness * (target - state.value) - damping * state.velocity;
    state.velocity += acceleration * h;
    state.value += state.velocity * h;
    remaining -= h;
  }

  const moving =
    Math.abs(target - state.value) > REST_EPSILON || Math.abs(state.velocity) > REST_EPSILON;
  if (!moving) {
    state.value = target;
    state.velocity = 0;
  }
  return moving;
}
