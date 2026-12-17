import { useEffect, useRef, useState, type RefObject } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import * as THREE from 'three';
import { playBoxOpenSfx, playSfx } from '@/audio/sfx';
import { createDustPool, emitDust } from '@/scene/effects/dustPool';
import { PlayerDust } from '@/scene/effects/PlayerDust';
import { INTRO_TIMING, type IntroClock } from '@/scene/intro/introTimeline';
import {
  ATTIC_OBSTACLES,
  ATTIC_SPAWN_POINT,
  findNearestInteractableBox,
  getBoxApproachPoint,
  getBoxLayout,
  PLAYER_RADIUS,
  resolveFloorMovement,
  type ApproachPoint,
} from '@/scene/physics/aabb';
import { PlayerSpeechBubble } from '@/scene/PlayerSpeechBubble';
import {
  createProceduralPlayerSheet,
  setSpriteFrame,
  type PlayerAnimation,
} from '@/scene/textures/playerSprites';
import { stepSpring, type SpringState } from '@/scene/utils/spring';
import { useDisposable } from '@/scene/utils/useDisposable';
import { usePortfolioStore, type PortfolioState } from '@/store/usePortfolioStore';

const WALK_SPEED = 4.2;
const GRAVITY = -22;
const JUMP_VELOCITY = 7.4;
/** Tap on the character: a smaller, happy hop. */
const POKE_JUMP_VELOCITY = JUMP_VELOCITY * 0.72;
/**
 * The sprite quad is wider than the cut-out: taps on its transparent margins fall through to the
 * floor (tap-to-walk) or the box behind instead of poking the character.
 */
const POKE_HIT_U: readonly [number, number] = [0.25, 0.75];
const POKE_HIT_V_MAX = 0.86;

/** World size of one 32×32 sprite frame. The art's feet sit one texel above the frame bottom. */
const SPRITE_SIZE = 1.4;
const SPRITE_CENTER_Y = SPRITE_SIZE / 2 - SPRITE_SIZE / 32;

const FLIP_SPRING = { stiffness: 170, damping: 16 };
const SQUASH_SPRING = { stiffness: 320, damping: 13 };
const TAKEOFF_STRETCH = 4.5;
const LANDING_SQUASH_MAX = 6;
const WALK_TILT = -0.07;

/** Opening choreography: gesture + lid + camera zoom before the overlay appears. */
const OPEN_DURATION = 0.42;
/** Papers boxes: the crease plays as the sheets emerge, before the dossier shows (OPEN_DURATION). */
const PAPER_CREASE_DELAY_MS = 200;
const OPEN_GESTURE_SWITCH = 0.16;
const OPEN_HOP_VELOCITY = 3.2;
const ARRIVAL_DISTANCE = 0.2;
/** Safety net: if the walk is blocked, open anyway after this long. */
const WALK_TIMEOUT = 3;
/** Tap-to-walk gives up when the player barely advances for this long (tapped behind a prop). */
const STUCK_TIMEOUT = 0.35;
const STUCK_PROGRESS = 0.3;

/** Pop-in of the cut-out when the intro hands over to the 3rd-person camera. */
const REVEAL_SPRING = { stiffness: 210, damping: 15 };

const DUST_CAPACITY = 10;
const DUST_INTERVAL = 0.11;
const STEP_INTERVAL = 0.28;

interface PaperPlayerProps {
  playerPosRef: React.RefObject<THREE.Vector3>;
  introClock: React.RefObject<IntroClock>;
  /** DOM layer hosting the in-world labels (the RPG speech bubble). */
  labelLayer: RefObject<HTMLDivElement | null>;
}

const isPokeable = (s: PortfolioState) => s.introPhase === 'ready' && !s.activeBox && !s.openingBox;

/** True when the hit lands on the cut-out itself rather than the transparent sprite margins. */
function hitsCutout(event: ThreeEvent<MouseEvent | PointerEvent>): boolean {
  const uv = event.uv;
  return !!uv && uv.x >= POKE_HIT_U[0] && uv.x <= POKE_HIT_U[1] && uv.y <= POKE_HIT_V_MAX;
}

/** Hidden while the camera is in first person (it would sit right in front of the lens). */
function isPlayerRevealed({ phase, time }: IntroClock): boolean {
  if (phase === 'ready') return true;
  return phase === 'transition' && time >= INTRO_TIMING.playerRevealAt;
}

/** Typing fields swallow every game key; focused buttons/links keep Space/Enter for themselves. */
function shouldIgnoreKey(event: KeyboardEvent): boolean {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return true;
  return (event.code === 'Space' || event.code === 'Enter') && ['BUTTON', 'A'].includes(target.tagName);
}

function createPlayerResources() {
  const sheet = createProceduralPlayerSheet();
  setSpriteFrame(sheet, 'idle', 0);
  // Same texture as the visible material → the shadow is the exact cut-out of the current frame
  const depthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: sheet.texture,
    alphaTest: 0.5,
  });
  return {
    sheet,
    depthMaterial,
    dispose: () => {
      sheet.texture.dispose();
      depthMaterial.dispose();
    },
  };
}

/**
 * Paper Mario / HD-2D player: a pixel-art cut-out living in the 3D voxel attic.
 * - Billboard (lockX/lockZ) plane + alphaTest + customDepthMaterial → real silhouette shadow
 * - Spring-driven 180° paper flip, squash & stretch on take-off/landing, walking tilt
 * - Spritesheet frames swapped through the texture UV offset (no per-frame allocations)
 * - Pixel dust puffs while running and on landing
 * - Box opening choreography: walk to the box, face it, gesture, then reveal the overlay
 */
export function PaperPlayer({ playerPosRef, introClock, labelLayer }: PaperPlayerProps) {
  const { sheet, depthMaterial } = useDisposable(createPlayerResources);
  const [dustPool] = useState(() => createDustPool(DUST_CAPACITY));

  const rootRef = useRef<THREE.Group>(null);
  const flipRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);

  const keysRef = useRef<Record<string, boolean>>({});
  const velocityY = useRef(0);
  const facing = useRef<1 | -1>(1);
  const flip = useRef<SpringState>({ value: 0, velocity: 0 });
  const squash = useRef<SpringState>({ value: 0, velocity: 0 });
  const tilt = useRef(0);
  const wasAirborne = useRef(false);
  const stepCooldown = useRef(0);
  const dustCooldown = useRef(0);
  const walkTime = useRef(0);
  const stuckTime = useRef(0);
  /** This sprite set the pointer cursor (so it only ever resets its own, never a box's). */
  const pointerCursor = useRef(false);
  const openTime = useRef(0);
  const animation = useRef<{ clip: PlayerAnimation; frame: number; time: number }>({
    clip: 'idle',
    frame: 0,
    time: 0,
  });
  const approach = useRef<ApproachPoint>({ x: 0, z: 0, facing: 1 });
  const reveal = useRef<SpringState>({ value: isPlayerRevealed(introClock.current) ? 1 : 0, velocity: 0 });

  useEffect(() => {
    const keys = keysRef.current;

    const onKeyDown = (event: KeyboardEvent) => {
      // Already consumed elsewhere (e.g. Escape / Space skipping the intro)
      if (event.defaultPrevented) return;
      const state = usePortfolioStore.getState();
      if (event.code === 'Escape') {
        // Cancels a pending walk, the opening choreography or the open overlay
        if (state.activeBox || state.openingBox || state.walkTargetBox || state.walkTargetPoint) state.closeBox();
        return;
      }
      if (shouldIgnoreKey(event)) return;
      keys[event.code] = true;

      if (state.introPhase !== 'ready' || state.activeBox || state.openingBox) return;

      if (event.code === 'Space' && playerPosRef.current.y <= 0.01) {
        velocityY.current = JUMP_VELOCITY;
        squash.current.velocity += TAKEOFF_STRETCH;
        playSfx('jump');
      }

      if ((event.code === 'KeyE' || event.code === 'Enter') && state.nearbyBox) {
        playSfx('blip');
        state.requestWalkToBox(state.nearbyBox);
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      keys[event.code] = false;
    };

    // Avoid "stuck" movement when the window loses focus with a key held down
    const onBlur = () => {
      for (const code of Object.keys(keys)) keys[code] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [playerPosRef]);

  useFrame((_, delta) => {
    const state = usePortfolioStore.getState();
    const root = rootRef.current;
    const flipGroup = flipRef.current;
    const body = bodyRef.current;
    if (state.activeBox || !root || !flipGroup || !body) return;

    const dt = Math.min(delta, 0.05);
    // --- Intro hand-over: hidden in first person, then a springy pop-in with a dust puff ----
    // (also on "replay intro": back to the spawn point, facing the boxes, standing still)
    if (!isPlayerRevealed(introClock.current)) {
      root.visible = false;
      reveal.current.value = 0;
      reveal.current.velocity = 0;
      playerPosRef.current.set(...ATTIC_SPAWN_POINT.position);
      root.position.copy(playerPosRef.current);
      facing.current = 1;
      flip.current.value = 0;
      flip.current.velocity = 0;
      velocityY.current = 0;
      squash.current.value = 0;
      squash.current.velocity = 0;
      wasAirborne.current = false;
      walkTime.current = 0;
      stuckTime.current = 0;
      return;
    }
    if (!root.visible) {
      root.visible = true;
      emitDust(dustPool, playerPosRef.current.x, 0.05, playerPosRef.current.z + 0.05, 6, 1.2);
    }
    stepSpring(reveal.current, 1, REVEAL_SPRING, dt);
    root.scale.setScalar(Math.max(0.001, reveal.current.value));

    const pos = playerPosRef.current;
    const playable = state.introPhase === 'ready';
    const opening = state.openingBox;
    const grounded = pos.y <= 0.01;

    // --- Input: keyboard or automatic walk toward the clicked / selected box -------------
    let moveX = 0;
    let moveZ = 0;
    if (playable && !opening) {
      const keys = keysRef.current;
      if (keys.KeyA || keys.ArrowLeft) moveX -= 1;
      if (keys.KeyD || keys.ArrowRight) moveX += 1;
      if (keys.KeyW || keys.ArrowUp) moveZ -= 1;
      if (keys.KeyS || keys.ArrowDown) moveZ += 1;

      if (moveX !== 0 || moveZ !== 0) {
        // Keys always win over a pending walk (to a box or to a tapped point)
        if (state.walkTargetBox) state.requestWalkToBox(null);
        if (state.walkTargetPoint) state.requestWalkToPoint(null);
        walkTime.current = 0;
      } else if (state.walkTargetBox) {
        const box = getBoxLayout(state.walkTargetBox);
        if (box) {
          const goal = getBoxApproachPoint(box, approach.current);
          const dx = goal.x - pos.x;
          const dz = goal.z - pos.z;
          const dist = Math.hypot(dx, dz);
          walkTime.current += dt;

          if (dist < ARRIVAL_DISTANCE || walkTime.current > WALK_TIMEOUT) {
            // Arrived: face the box and start the opening choreography (discrete store event)
            facing.current = goal.facing;
            walkTime.current = 0;
            openTime.current = 0;
            if (grounded) velocityY.current = OPEN_HOP_VELOCITY;
            squash.current.velocity += TAKEOFF_STRETCH * 0.6;
            state.beginOpenBox(box.id);
            // Chest creak as the lid springs open; paper crease as the voxel sheets rise (≈ 200 ms)
            playBoxOpenSfx(box.id, PAPER_CREASE_DELAY_MS);
          } else {
            moveX = dx / dist;
            moveZ = dz / dist;
          }
        }
      } else if (state.walkTargetPoint) {
        // Tap-to-walk: same physics and animation as the keys; stops on arrival, timeout or a wall
        const [goalX, goalZ] = state.walkTargetPoint;
        const dx = goalX - pos.x;
        const dz = goalZ - pos.z;
        const dist = Math.hypot(dx, dz);
        walkTime.current += dt;
        if (dist < ARRIVAL_DISTANCE || walkTime.current > WALK_TIMEOUT || stuckTime.current > STUCK_TIMEOUT) {
          walkTime.current = 0;
          stuckTime.current = 0;
          state.requestWalkToPoint(null);
        } else {
          moveX = dx / dist;
          moveZ = dz / dist;
        }
      } else {
        walkTime.current = 0;
      }
    }

    if (opening) {
      openTime.current += dt;
      if (openTime.current >= OPEN_DURATION) state.finishOpenBox();
    }

    // --- Horizontal movement with AABB collisions ---------------------------------------
    const isMoving = moveX !== 0 || moveZ !== 0;
    if (isMoving) {
      const len = Math.hypot(moveX, moveZ);
      const nx = moveX / len;
      const nz = moveZ / len;
      if (Math.abs(nx) > 0.1) facing.current = nx < 0 ? -1 : 1;

      const resolved = resolveFloorMovement(
        pos.x + nx * WALK_SPEED * dt,
        pos.z + nz * WALK_SPEED * dt,
        PLAYER_RADIUS,
        ATTIC_OBSTACLES,
      );
      // Blocked tap-to-walk (pushed back by a prop / wall): counts toward giving up
      const advanced = Math.hypot(resolved.x - pos.x, resolved.z - pos.z);
      stuckTime.current = advanced < WALK_SPEED * dt * STUCK_PROGRESS ? stuckTime.current + dt : 0;
      pos.x = resolved.x;
      pos.z = resolved.z;

      if (grounded) {
        stepCooldown.current -= dt;
        if (stepCooldown.current <= 0) {
          playSfx('step');
          stepCooldown.current = STEP_INTERVAL;
        }
        dustCooldown.current -= dt;
        if (dustCooldown.current <= 0) {
          emitDust(dustPool, pos.x - facing.current * 0.22, 0.05, pos.z + 0.05, 1, 0.6);
          dustCooldown.current = DUST_INTERVAL;
        }
      }
    }

    // --- Vertical: gravity, jump, landing ----------------------------------------------
    velocityY.current += GRAVITY * dt;
    pos.y += velocityY.current * dt;
    if (pos.y < 0) {
      if (wasAirborne.current) {
        const impact = Math.min(LANDING_SQUASH_MAX, Math.abs(velocityY.current) * 0.6);
        squash.current.velocity -= impact;
        emitDust(dustPool, pos.x, 0.05, pos.z + 0.05, 6, 1.4);
      }
      pos.y = 0;
      velocityY.current = 0;
    }
    wasAirborne.current = pos.y > 0.01;
    root.position.set(pos.x, pos.y, pos.z);

    // --- Paper flip, squash & stretch, tilt ----------------------------------------------
    stepSpring(flip.current, facing.current === 1 ? 0 : Math.PI, FLIP_SPRING, dt);
    flipGroup.rotation.y = flip.current.value;

    stepSpring(squash.current, 0, SQUASH_SPRING, dt);
    const s = THREE.MathUtils.clamp(squash.current.value * 0.06, -0.3, 0.3);
    body.scale.set(1 - s * 0.5, 1 + s, 1);

    tilt.current = THREE.MathUtils.damp(tilt.current, isMoving && grounded ? WALK_TILT : 0, 10, dt);
    body.rotation.z = tilt.current;

    // --- Spritesheet frame selection (only touches the UV offset when the frame changes) --
    const anim = animation.current;
    let clip: PlayerAnimation;
    let frame: number;
    if (opening) {
      clip = 'openBox';
      frame = openTime.current < OPEN_GESTURE_SWITCH ? 0 : 1;
    } else if (wasAirborne.current) {
      clip = 'jump';
      frame = velocityY.current > 0 ? 0 : 1;
    } else {
      clip = isMoving ? 'walk' : 'idle';
      anim.time = clip === anim.clip ? anim.time + dt : 0;
      const { fps, frames } = sheet.layout.animations[clip];
      frame = Math.floor(anim.time * fps) % frames;
    }
    if (clip !== anim.clip || frame !== anim.frame) {
      anim.clip = clip;
      anim.frame = frame;
      setSpriteFrame(sheet, clip, frame);
    }

    // --- Proximity prompt (discrete store update only when it changes) -------------------
    const nearby = playable && !opening ? findNearestInteractableBox(pos.x, pos.z) : null;
    if (nearby !== state.nearbyBox) state.setNearbyBox(nearby);
  });

  /** Tap / click on the character: happy hop, squash, blip and the next line in its bubble. */
  const handlePoke = (event: ThreeEvent<MouseEvent>) => {
    const store = usePortfolioStore.getState();
    if (!isPokeable(store) || !hitsCutout(event)) return; // falls through to the floor / box behind
    event.stopPropagation();
    if (playerPosRef.current.y <= 0.01) velocityY.current = POKE_JUMP_VELOCITY;
    squash.current.velocity += TAKEOFF_STRETCH;
    playSfx('blip');
    store.pokePlayer();
  };

  return (
    <>
      <group ref={rootRef} position={[0, 0, 0.5]}>
        <Billboard lockX lockZ>
          <group ref={flipRef}>
            <group ref={bodyRef}>
              <mesh
                position={[0, SPRITE_CENTER_Y, 0]}
                castShadow
                receiveShadow
                customDepthMaterial={depthMaterial}
                onClick={handlePoke}
                onPointerMove={(event) => {
                  const over = isPokeable(usePortfolioStore.getState()) && hitsCutout(event);
                  if (over === pointerCursor.current) return;
                  pointerCursor.current = over;
                  document.body.style.cursor = over ? 'pointer' : 'auto';
                }}
                onPointerOut={() => {
                  if (!pointerCursor.current) return;
                  pointerCursor.current = false;
                  document.body.style.cursor = 'auto';
                }}
              >
                <planeGeometry args={[SPRITE_SIZE, SPRITE_SIZE]} />
                {/* alphaTest cut-out (no blending): single pass, no transparency sorting issues */}
                <meshStandardMaterial
                  map={sheet.texture}
                  alphaTest={0.5}
                  side={THREE.DoubleSide}
                  roughness={0.85}
                />
              </mesh>
            </group>
          </group>
        </Billboard>
        {/* Follows the walk but not the paper flip / squash */}
        <PlayerSpeechBubble labelLayer={labelLayer} />
      </group>
      <PlayerDust pool={dustPool} />
    </>
  );
}
