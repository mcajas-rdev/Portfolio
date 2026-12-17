import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { playSfx } from '@/audio/sfx';
import { mergeVoxelBoxes, type VoxelBox } from '@/scene/geometry/voxelGeometry';
import { easeInCubic, INTRO_TIMING } from '@/scene/intro/introTimeline';
import { TRAPDOOR_LAYOUT } from '@/scene/physics/aabb';
import type { AtticTextures } from '@/scene/textures/pixelTextures';
import { stepSpring, type SpringState } from '@/scene/utils/spring';
import { useDisposable } from '@/scene/utils/useDisposable';
import { usePortfolioStore } from '@/store/usePortfolioStore';

interface AtticTrapdoorProps {
  textures: AtticTextures;
}

const { opening, hinge } = TRAPDOOR_LAYOUT;
const LEAF_WIDTH = opening.halfW * 2;
const LEAF_DEPTH = opening.maxZ - opening.minZ;
const LEAF_THICKNESS = 0.08;
const IRON = '#4f545b';
const { hatchProppedAngle, hatchOpenAngle } = TRAPDOOR_LAYOUT;
/** After the slam the leaf rebounds off the floor and settles (offset toward closed, ≥ 0). */
const BOUNCE_SPRING = { stiffness: 260, damping: 15 };
const BOUNCE_IMPULSE = 1.7;
const FLOOR_RESTITUTION = 0.3;
/** Landing speed (rad/s) mapped to full `trapdoorBounce` loudness; slower contacts stay silent. */
const BOUNCE_SOUND_SPEED = 0.35;
const BOUNCE_SOUND_MIN_SPEED = 0.08;

/**
 * Hatch leaf in hinge space: closed it spans x ∈ [-LEAF_WIDTH, 0] over the opening.
 * Top face: iron strap hinges and a pull handle. Underside (visible while open): Z-braced battens.
 */
function createHatchGeometry() {
  const halfDepth = LEAF_DEPTH / 2;
  const boxes: VoxelBox[] = [
    { size: [LEAF_WIDTH, LEAF_THICKNESS, LEAF_DEPTH], position: [-LEAF_WIDTH / 2, 0, 0], tint: '#c2a88c' },
    // Underside battens + diagonal brace
    { size: [LEAF_WIDTH - 0.16, 0.06, 0.14], position: [-LEAF_WIDTH / 2, -0.07, -halfDepth + 0.25], tint: '#9c8269' },
    { size: [LEAF_WIDTH - 0.16, 0.06, 0.14], position: [-LEAF_WIDTH / 2, -0.07, halfDepth - 0.25], tint: '#9c8269' },
    {
      size: [0.12, 0.05, Math.hypot(LEAF_WIDTH - 0.3, LEAF_DEPTH - 0.6)],
      position: [-LEAF_WIDTH / 2, -0.065, 0],
      rotation: [0, Math.atan2(LEAF_WIDTH - 0.3, LEAF_DEPTH - 0.6), 0],
      tint: '#8c735c',
    },
    // Hinge knuckles on the axis and strap hinges across the top face
    { size: [0.1, 0.1, 0.2], position: [0, 0, -halfDepth + 0.3], tint: IRON },
    { size: [0.1, 0.1, 0.2], position: [0, 0, halfDepth - 0.3], tint: IRON },
    { size: [0.75, 0.02, 0.09], position: [-0.375, LEAF_THICKNESS / 2 + 0.01, -halfDepth + 0.3], tint: IRON },
    { size: [0.75, 0.02, 0.09], position: [-0.375, LEAF_THICKNESS / 2 + 0.01, halfDepth - 0.3], tint: IRON },
    // Pull handle near the free edge
    { size: [0.05, 0.05, 0.22], position: [-LEAF_WIDTH + 0.14, LEAF_THICKNESS / 2 + 0.06, 0], tint: IRON },
    { size: [0.04, 0.05, 0.04], position: [-LEAF_WIDTH + 0.14, LEAF_THICKNESS / 2 + 0.025, -0.09], tint: IRON },
    { size: [0.04, 0.05, 0.04], position: [-LEAF_WIDTH + 0.14, LEAF_THICKNESS / 2 + 0.025, 0.09], tint: IRON },
  ];
  return mergeVoxelBoxes(boxes, 1);
}

/**
 * Wooden hatch of the attic stairwell (the stairwell itself is baked into the shell timber).
 * The leaf pivots on its own hinge axis: propped near upright on the entry screen, pushed over at
 * the start of the climb and then resting open on the floor, matching the stairwell AABB.
 * Sound follows the motion frame by frame: `hatchCreak` on the push, `trapdoor` on the exact
 * impact frame and `trapdoorBounce` when the leaf lands again after its first rebound.
 * Skipping the intro lets the fall finish.
 */
export function AtticTrapdoor({ textures }: AtticTrapdoorProps) {
  const leaf = useDisposable(createHatchGeometry);
  const pivotRef = useRef<THREE.Group>(null);
  // Remounting after the intro (e.g. back from Classic Mode) starts with the hatch already open
  const fallTime = useRef(usePortfolioStore.getState().introPhase === 'dark' ? 0 : Infinity);
  const bounce = useRef<SpringState>({ value: 0, velocity: 0 });
  const floorContacts = useRef(0);

  useFrame((_, delta) => {
    const pivot = pivotRef.current;
    if (!pivot) return;
    if (usePortfolioStore.getState().introPhase === 'dark') {
      fallTime.current = 0;
      floorContacts.current = 0;
      pivot.rotation.z = hatchProppedAngle;
      return;
    }

    const dt = Math.min(delta, 0.05);
    const previous = fallTime.current;
    fallTime.current = previous + dt;
    const fall = (fallTime.current - INTRO_TIMING.hatchPushAt) / INTRO_TIMING.hatchFall;
    if (previous < INTRO_TIMING.hatchPushAt && fallTime.current >= INTRO_TIMING.hatchPushAt) {
      // Push frame: the hinge squeals for the whole fall
      playSfx('hatchCreak');
    }
    if (fall < 1) {
      const k = easeInCubic(Math.max(0, fall));
      pivot.rotation.z = hatchProppedAngle + (hatchOpenAngle - hatchProppedAngle) * k;
      return;
    }
    if ((previous - INTRO_TIMING.hatchPushAt) / INTRO_TIMING.hatchFall < 1) {
      // Impact frame: slam + rebound
      playSfx('trapdoor');
      bounce.current.velocity = BOUNCE_IMPULSE;
    }

    const state = bounce.current;
    if (state.value !== 0 || state.velocity !== 0) {
      stepSpring(state, 0, BOUNCE_SPRING, dt);
      if (state.value < 0) {
        // The leaf cannot sink into the floor: bounce back with some energy lost
        const landingSpeed = Math.abs(state.velocity);
        if (floorContacts.current === 0 && landingSpeed >= BOUNCE_SOUND_MIN_SPEED) {
          playSfx('trapdoorBounce', landingSpeed / BOUNCE_SOUND_SPEED);
        }
        floorContacts.current += 1;
        state.value = 0;
        state.velocity = Math.abs(state.velocity) * FLOOR_RESTITUTION;
        if (state.velocity < 0.05) state.velocity = 0;
      }
    }
    pivot.rotation.z = hatchOpenAngle + state.value;
  });

  return (
    // rotation.z is owned by the frame loop above
    <group ref={pivotRef} position={[hinge.x, hinge.y, hinge.z]}>
      {/* Geometry owned (and disposed) by useDisposable; the declarative material is disposed by R3F */}
      <mesh geometry={leaf} castShadow receiveShadow>
        <meshStandardMaterial map={textures.beam} vertexColors roughness={0.9} />
      </mesh>
    </group>
  );
}
