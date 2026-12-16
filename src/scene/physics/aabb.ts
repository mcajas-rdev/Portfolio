import type { BoxId } from '@/types/portfolio';

export interface Aabb2D {
  id: BoxId;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
}

export interface RoomBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const ATTIC_BOUNDS: RoomBounds = {
  minX: -5.2,
  maxX: 5.2,
  minZ: -3.6,
  maxZ: 3.6,
};

export const ATTIC_BOX_LAYOUT: Array<Aabb2D & { labelKey: BoxId; color: string }> = [
  { id: 'education', labelKey: 'education', x: -3.2, z: -1.7, halfW: 0.72, halfD: 0.72, color: '#d97706' },
  { id: 'experience', labelKey: 'experience', x: 3.2, z: -1.7, halfW: 0.72, halfD: 0.72, color: '#c2703d' },
  { id: 'projects', labelKey: 'projects', x: -2.9, z: 1.8, halfW: 0.78, halfD: 0.78, color: '#10b981' },
  { id: 'hobbies', labelKey: 'hobbies', x: 2.9, z: 1.8, halfW: 0.75, halfD: 0.75, color: '#e11d48' },
];

/**
 * Resolves simple 2D circle-vs-AABB collisions on the attic floor (XZ plane).
 * Zero WASM physics overhead, crisp Mario-style movement.
 */
export function resolveFloorMovement(
  nextX: number,
  nextZ: number,
  playerRadius: number,
  obstacles: Aabb2D[],
  bounds: RoomBounds = ATTIC_BOUNDS,
): { x: number; z: number } {
  let x = Math.max(bounds.minX + playerRadius, Math.min(bounds.maxX - playerRadius, nextX));
  let z = Math.max(bounds.minZ + playerRadius, Math.min(bounds.maxZ - playerRadius, nextZ));

  for (const box of obstacles) {
    const closestX = Math.max(box.x - box.halfW, Math.min(x, box.x + box.halfW));
    const closestZ = Math.max(box.z - box.halfD, Math.min(z, box.z + box.halfD));
    const dx = x - closestX;
    const dz = z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < playerRadius * playerRadius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = playerRadius - dist;
        x += (dx / dist) * push;
        z += (dz / dist) * push;
      } else {
        z += playerRadius;
      }
    }
  }

  return { x, z };
}

export function findNearestInteractableBox(
  playerX: number,
  playerZ: number,
  maxDistance = 2.0,
): BoxId | null {
  let nearest: BoxId | null = null;
  let bestDistSq = maxDistance * maxDistance;

  for (const box of ATTIC_BOX_LAYOUT) {
    const dx = playerX - box.x;
    const dz = playerZ - box.z;
    const distSq = dx * dx + dz * dz;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      nearest = box.id;
    }
  }

  return nearest;
}

/** Look-up without allocating a closure (safe to call inside useFrame). */
export function getBoxLayout(id: BoxId): Aabb2D | null {
  for (const box of ATTIC_BOX_LAYOUT) {
    if (box.id === id) return box;
  }
  return null;
}

export interface ApproachPoint {
  x: number;
  z: number;
  /** Direction the player must face to look at the box (1 = right, -1 = left). */
  facing: 1 | -1;
}

const APPROACH_SIDE = 1.2;
const APPROACH_FRONT = 1.1;

/**
 * Spot diagonally in front of a box, on the room-centre side, where the player stands to open it.
 * Writes into `out` so it can run every frame without allocations. Kept clear of the box AABB
 * (≥ player radius) and inside ATTIC_BOUNDS for the current layout.
 */
export function getBoxApproachPoint(box: Aabb2D, out: ApproachPoint): ApproachPoint {
  const side = box.x < 0 ? 1 : -1;
  out.x = box.x + side * APPROACH_SIDE;
  out.z = box.z + APPROACH_FRONT;
  out.facing = side === 1 ? -1 : 1;
  return out;
}
