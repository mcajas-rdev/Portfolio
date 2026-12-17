import type { BoxId } from '@/types/portfolio';

/** Axis-aligned footprint on the attic floor (XZ plane). */
export interface Aabb2D {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
}

/** One of the 4 interactive life boxes. */
export interface BoxLayout extends Aabb2D {
  id: BoxId;
  labelKey: BoxId;
  color: string;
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

/**
 * The 4 life boxes in one row against the back wall (interior wall plane z = -4.375).
 * z = -2.65 keeps the lid clear of the wall even at the spring overshoot of its opening swing
 * (peak ≈ 2.34 rad → lid tip at z ≈ -4.25); x follows the gaps of the back-wall framing (±2.4).
 */
export const BACK_ROW_Z = -2.65;

export const ATTIC_BOX_LAYOUT: BoxLayout[] = [
  { id: 'education', labelKey: 'education', x: -3.6, z: BACK_ROW_Z, halfW: 0.72, halfD: 0.72, color: '#d97706' },
  { id: 'experience', labelKey: 'experience', x: -1.2, z: BACK_ROW_Z, halfW: 0.72, halfD: 0.72, color: '#c2703d' },
  { id: 'projects', labelKey: 'projects', x: 1.2, z: BACK_ROW_Z, halfW: 0.72, halfD: 0.72, color: '#10b981' },
  { id: 'hobbies', labelKey: 'hobbies', x: 3.6, z: BACK_ROW_Z, halfW: 0.72, halfD: 0.72, color: '#e11d48' },
];

/**
 * Attic access in the front floor: a stairwell going down toward +z with a hinged hatch.
 * Decorative in this feature; Feature #4B starts its first-person intro from here.
 */
export const TRAPDOOR_LAYOUT = {
  /** Floor opening (x ∈ [-halfW, halfW] around x, z ∈ [minZ, maxZ]). */
  opening: { x: 0, minZ: 2.4, maxZ: 4.0, halfW: 0.65 },
  /** Treads, top to bottom: each lower one sits further toward +z. */
  steps: { count: 4, firstZ: 2.62, run: 0.4, firstTopY: -0.24, rise: 0.3, width: 1.12 },
  /** Hatch hinge axis runs along Z on the opening's right edge. */
  hinge: { x: 0.65, y: 0.05, z: 3.2 },
  /** Hatch rotation about its hinge (Z axis): closed covers the opening, open rests on the floor. */
  hatchClosedAngle: 0,
  /** Intro entry screen: leaf propped just short of upright, leaning over the opening. */
  hatchProppedAngle: -Math.PI * 0.42,
  hatchOpenAngle: -Math.PI * 0.985,
} as const;

/** Player start, right in front of the stairwell and facing the boxes (also the #4B handoff pose). */
export const ATTIC_SPAWN_POINT = {
  position: [0, 0, 1.7],
  /** First-person eye and look target for the climb-in intro (see scene/intro/introTimeline). */
  eye: [0, 1.1, 1.7],
  lookAt: [0, 0.9, BACK_ROW_Z],
} as const satisfies Record<string, readonly [number, number, number]>;

const { opening } = TRAPDOOR_LAYOUT;

/**
 * Static floor obstacles besides the boxes: the stairwell plus the open hatch lying on the floor
 * beside it, the workbench (left wall) and the dusty trunk (right wall).
 */
export const ATTIC_PROP_OBSTACLES: Aabb2D[] = [
  { x: 0.575, z: (opening.minZ + opening.maxZ) / 2, halfW: 1.425, halfD: (opening.maxZ - opening.minZ) / 2 },
  { x: -5.45, z: 0.4, halfW: 0.45, halfD: 1.0 },
  { x: 5.35, z: 1.5, halfW: 0.55, halfD: 0.45 },
];

/** Everything the player collides with on the floor. */
export const ATTIC_OBSTACLES: Aabb2D[] = [...ATTIC_BOX_LAYOUT, ...ATTIC_PROP_OBSTACLES];

/** Collision radius of the paper cut-out on the floor. */
export const PLAYER_RADIUS = 0.48;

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
export function getBoxLayout(id: BoxId): BoxLayout | null {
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

/** Small sideways offset toward the room centre, so the sprite never hides the front emblem. */
const APPROACH_SIDE = 0.7;
/** Gap between the box front and the player centre (player radius 0.48 + clearance). */
const APPROACH_FRONT_GAP = 0.83;

/**
 * Spot slightly diagonal in front of a back-row box where the player stands to open it.
 * Writes into `out` so it can run every frame without allocations. For the back-row layout it is
 * clear of every box AABB (≥ player radius) and inside ATTIC_BOUNDS.
 */
export function getBoxApproachPoint(box: Aabb2D, out: ApproachPoint): ApproachPoint {
  const side = box.x < 0 ? 1 : -1;
  out.x = box.x + side * APPROACH_SIDE;
  out.z = box.z + box.halfD + APPROACH_FRONT_GAP;
  out.facing = side === 1 ? -1 : 1;
  return out;
}

/** The stairwell plus the open hatch (first prop obstacle): never a walk destination. */
const STAIRWELL = ATTIC_PROP_OBSTACLES[0];

/**
 * Tap-to-walk: turns a floor hit into a reachable destination, or null when it should be ignored
 * (stairwell / hatch, or outside the attic floor). A tap inside a prop or beside a wall is pushed
 * out to the nearest spot the player can actually stand on (same solver as the movement).
 */
export function resolveWalkTarget(x: number, z: number): [number, number] | null {
  const margin = 0.6;
  if (
    x < ATTIC_BOUNDS.minX - margin ||
    x > ATTIC_BOUNDS.maxX + margin ||
    z < ATTIC_BOUNDS.minZ - margin ||
    z > ATTIC_BOUNDS.maxZ + margin
  ) {
    return null;
  }
  if (Math.abs(x - STAIRWELL.x) <= STAIRWELL.halfW && Math.abs(z - STAIRWELL.z) <= STAIRWELL.halfD) return null;
  const resolved = resolveFloorMovement(x, z, PLAYER_RADIUS, ATTIC_OBSTACLES);
  return [resolved.x, resolved.z];
}
