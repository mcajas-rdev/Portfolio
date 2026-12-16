/**
 * Fixed-size, allocation-free pool of pixel dust particles (struct-of-arrays).
 * Gameplay code emits puffs; PlayerDust steps the pool and writes InstancedMesh matrices.
 */
export interface DustPool {
  readonly capacity: number;
  readonly position: Float32Array;
  readonly velocity: Float32Array;
  readonly life: Float32Array;
  readonly maxLife: Float32Array;
  cursor: number;
}

const GRAVITY = -3.2;
const DRAG = 3;

export function createDustPool(capacity: number): DustPool {
  return {
    capacity,
    position: new Float32Array(capacity * 3),
    velocity: new Float32Array(capacity * 3),
    life: new Float32Array(capacity),
    maxLife: new Float32Array(capacity),
    cursor: 0,
  };
}

/** Emits `count` particles around (x, y, z), recycling the oldest slots (ring buffer). */
export function emitDust(pool: DustPool, x: number, y: number, z: number, count: number, spread: number): void {
  for (let n = 0; n < count; n++) {
    const i = pool.cursor;
    pool.cursor = (pool.cursor + 1) % pool.capacity;

    const angle = Math.random() * Math.PI * 2;
    const speed = (0.4 + Math.random() * 0.8) * spread;
    const o = i * 3;
    pool.position[o] = x + Math.cos(angle) * 0.08;
    pool.position[o + 1] = y;
    pool.position[o + 2] = z + Math.sin(angle) * 0.08;
    pool.velocity[o] = Math.cos(angle) * speed;
    pool.velocity[o + 1] = 0.5 + Math.random() * 0.7;
    pool.velocity[o + 2] = Math.sin(angle) * speed;
    const life = 0.3 + Math.random() * 0.25;
    pool.life[i] = life;
    pool.maxLife[i] = life;
  }
}

/** Integrates every live particle. Returns true while at least one particle is alive. */
export function stepDust(pool: DustPool, dt: number): boolean {
  let alive = false;
  const damping = Math.max(0, 1 - DRAG * dt);
  for (let i = 0; i < pool.capacity; i++) {
    if (pool.life[i] <= 0) continue;
    pool.life[i] = Math.max(0, pool.life[i] - dt);
    const o = i * 3;
    pool.velocity[o] *= damping;
    pool.velocity[o + 1] += GRAVITY * dt;
    pool.velocity[o + 2] *= damping;
    pool.position[o] += pool.velocity[o] * dt;
    pool.position[o + 1] = Math.max(0.02, pool.position[o + 1] + pool.velocity[o + 1] * dt);
    pool.position[o + 2] += pool.velocity[o + 2] * dt;
    if (pool.life[i] > 0) alive = true;
  }
  return alive;
}
