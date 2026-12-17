import { useEffect, useRef, useState, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import type * as THREE from 'three';
import { playSfx, preloadIntroAudio, unlockAudio } from '@/audio/sfx';
import { useI18n } from '@/i18n/useI18n';
import { mergeVoxelBoxes, type VoxelBox } from '@/scene/geometry/voxelGeometry';
import { easeInCubic, INTRO_TIMING } from '@/scene/intro/introTimeline';
import { TRAPDOOR_LAYOUT } from '@/scene/physics/aabb';
import type { AtticTextures } from '@/scene/textures/pixelTextures';
import { stepSpring, type SpringState } from '@/scene/utils/spring';
import { useDisposable } from '@/scene/utils/useDisposable';
import { usePortfolioStore, type PortfolioState } from '@/store/usePortfolioStore';

interface AtticTrapdoorProps {
  textures: AtticTextures;
  /** DOM layer hosting the in-world labels (the "replay intro" tooltip). */
  labelLayer: RefObject<HTMLDivElement | null>;
}

/** The open hatch replays the entry only in the settled attic (no box opening or open). */
const isTrapdoorInteractive = (s: PortfolioState) =>
  s.mode === 'game' && s.introPhase === 'ready' && !s.activeBox && !s.openingBox;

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
/** Replay: the leaf swings back up from the floor to its propped pose at the start of the climb. */
const LIFT_DURATION = 0.4;
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
/** Tooltip anchor: above the middle of the leaf lying open on the floor. */
const TOOLTIP_POSITION: [number, number, number] = [hinge.x + LEAF_WIDTH / 2, 0.75, hinge.z];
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
 * the end of the climb (right after the 3rd tread) and then resting open on the floor, matching the
 * stairwell AABB. The real `trapdoor` slam plays on the exact impact frame; the rebound is physical.
 * Skipping the intro before the hatch is let go drops it straight away.
 *
 * Once the attic is settled the open leaf is a button: click → `replayIntro()`. The leaf swings back
 * up to its propped pose while the camera returns to the foot of the stairs, then falls and slams
 * again in time with the 3rd tread, exactly like the first visit.
 */
export function AtticTrapdoor({ textures, labelLayer }: AtticTrapdoorProps) {
  const { t } = useI18n();
  const leaf = useDisposable(createHatchGeometry);
  const pivotRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const interactive = usePortfolioStore(isTrapdoorInteractive);
  // Remounting after the intro (e.g. back from Classic Mode) starts with the hatch already open
  const fallTime = useRef(usePortfolioStore.getState().introPhase === 'dark' ? 0 : Infinity);
  const bounce = useRef<SpringState>({ value: 0, velocity: 0 });
  const seenReplays = useRef(usePortfolioStore.getState().introReplayCount);
  /** Replays start from the leaf lying open (the first visit starts propped on the entry screen). */
  const liftFromOpen = useRef(false);

  useEffect(
    () => () => {
      document.body.style.cursor = 'auto';
    },
    [],
  );

  useFrame((_, delta) => {
    const pivot = pivotRef.current;
    if (!pivot) return;
    const store = usePortfolioStore.getState();
    if (store.introPhase === 'dark') {
      fallTime.current = 0;
      pivot.rotation.z = hatchProppedAngle;
      return;
    }
    if (store.introReplayCount !== seenReplays.current) {
      // Replay intro: restart the hatch timeline from the top of the climb
      seenReplays.current = store.introReplayCount;
      fallTime.current = 0;
      bounce.current.value = 0;
      bounce.current.velocity = 0;
      liftFromOpen.current = true;
    }

    const dt = Math.min(delta, 0.05);
    // Skipped intro: no waiting for the end of the (no longer played) climb
    if (fallTime.current < INTRO_TIMING.hatchPushAt && usePortfolioStore.getState().introPhase === 'ready') {
      fallTime.current = INTRO_TIMING.hatchPushAt;
    }
    const previous = fallTime.current;
    fallTime.current = previous + dt;
    const fall = (fallTime.current - INTRO_TIMING.hatchPushAt) / INTRO_TIMING.hatchFall;
    if (fall < 1) {
      if (fall < 0 && liftFromOpen.current && fallTime.current < LIFT_DURATION) {
        const k = easeOutCubic(fallTime.current / LIFT_DURATION);
        pivot.rotation.z = hatchOpenAngle + (hatchProppedAngle - hatchOpenAngle) * k;
        return;
      }
      liftFromOpen.current = false;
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
        state.value = 0;
        state.velocity = Math.abs(state.velocity) * FLOOR_RESTITUTION;
        if (state.velocity < 0.05) state.velocity = 0;
      }
    }
    pivot.rotation.z = hatchOpenAngle + state.value;
  });

  const handleReplay = () => {
    const store = usePortfolioStore.getState();
    if (!isTrapdoorInteractive(store)) return;
    // Visitors who entered muted and turned sound on later (radio / HUD) still get the wood samples
    if (store.soundEnabled) {
      unlockAudio();
      preloadIntroAudio();
    }
    setHovered(false);
    document.body.style.cursor = 'auto';
    store.replayIntro();
  };

  const tooltipVisible = hovered && interactive;

  return (
    <>
      {/* rotation.z is owned by the frame loop above */}
      <group
        ref={pivotRef}
        position={[hinge.x, hinge.y, hinge.z]}
        onClick={(event) => {
          event.stopPropagation();
          handleReplay();
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          setHovered(true);
          if (isTrapdoorInteractive(usePortfolioStore.getState())) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Geometry owned (and disposed) by useDisposable; the declarative material is disposed by R3F */}
        <mesh geometry={leaf} castShadow receiveShadow>
          <meshStandardMaterial map={textures.beam} vertexColors roughness={0.9} />
        </mesh>
      </group>

      {/* Hover tooltip on the stable label layer (always mounted, hidden by CSS: React 19 + drei) */}
      <Html
        portal={labelLayer as RefObject<HTMLElement>}
        position={TOOLTIP_POSITION}
        center
        distanceFactor={11}
        zIndexRange={[10, 0]}
      >
        <p
          aria-hidden="true"
          className={`pointer-events-none whitespace-nowrap rounded border border-amber-300 bg-stone-950/95 px-2 py-1 font-pixel text-[10px] text-amber-300 shadow-lg transition-opacity duration-200 ${
            tooltipVisible ? 'visible opacity-100' : 'invisible opacity-0'
          }`}
        >
          {t.trapdoor.replayIntro}
        </p>
      </Html>
    </>
  );
}
