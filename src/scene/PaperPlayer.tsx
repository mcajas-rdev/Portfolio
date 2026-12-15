import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import * as THREE from 'three';
import { playSfx } from '@/audio/sfx';
import {
  ATTIC_BOX_LAYOUT,
  findNearestInteractableBox,
  resolveFloorMovement,
} from '@/scene/physics/aabb';
import { usePortfolioStore } from '@/store/usePortfolioStore';

const WALK_SPEED = 4.2;
const GRAVITY = -22;
const JUMP_VELOCITY = 7.4;
const PLAYER_RADIUS = 0.48;

interface PaperPlayerProps {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
}

/**
 * Paper Mario / HD-2D character sprite inside the 3D voxel attic:
 * - PlaneGeometry inside <Billboard> (lockX/lockZ so it stands upright)
 * - NearestFilter for razor-sharp pixel art
 * - customDepthMaterial with alphaTest so the exact cutout casts real 3D shadows
 * - Iconic Paper Mario 180-degree Y-flip + subtle squash/stretch on jump & walk
 */
export function PaperPlayer({ playerPosRef }: PaperPlayerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const flipGroupRef = useRef<THREE.Group>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const velocityYRef = useRef(0);
  const facingRef = useRef<1 | -1>(1);
  const bobPhaseRef = useRef(0);
  const stepCooldownRef = useRef(0);

  // Placeholder sprite texture using Mario's pixel-art brand logo until dedicated full-body PNG spritesheet is added
  const { texture, depthMaterial } = useMemo(() => {
    const tex = new THREE.TextureLoader().load('/brand/logo.jpeg');
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;

    const depth = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: tex,
      alphaTest: 0.5,
    });

    return { texture: tex, depthMaterial: depth };
  }, []);

  useEffect(() => {
    return () => {
      texture.dispose();
      depthMaterial.dispose();
    };
  }, [texture, depthMaterial]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      keysRef.current[code] = true;

      const state = usePortfolioStore.getState();
      if (state.activeBox) {
        if (code === 'Escape') state.closeBox();
        return;
      }
      if (!state.lightOn) return;

      if (code === 'Space' && playerPosRef.current.y <= 0.01) {
        velocityYRef.current = JUMP_VELOCITY;
        playSfx('jump');
      }

      if ((code === 'KeyE' || code === 'Enter') && state.nearbyBox) {
        playSfx('boxOpen');
        state.openBox(state.nearbyBox);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [playerPosRef]);

  useFrame((_, delta) => {
    const state = usePortfolioStore.getState();
    if (!state.lightOn || state.activeBox || !groupRef.current || !flipGroupRef.current) return;

    const dt = Math.min(delta, 0.05);
    const keys = keysRef.current;

    let moveX = 0;
    let moveZ = 0;
    if (keys['KeyA'] || keys['ArrowLeft']) moveX -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) moveX += 1;
    if (keys['KeyW'] || keys['ArrowUp']) moveZ -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) moveZ += 1;

    // Manual keyboard input cancels automatic click-to-walk
    if (moveX !== 0 || moveZ !== 0) {
      if (state.walkTargetBox) state.requestWalkToBox(null);
    } else if (state.walkTargetBox) {
      const target = ATTIC_BOX_LAYOUT.find((b) => b.id === state.walkTargetBox);
      if (target) {
        // Stand slightly in front of the box
        const goalX = target.x;
        const goalZ = target.z + 1.25;
        const dx = goalX - playerPosRef.current.x;
        const dz = goalZ - playerPosRef.current.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.25) {
          playSfx('boxOpen');
          state.openBox(target.id);
          return;
        }
        moveX = dx / dist;
        moveZ = dz / dist;
      }
    }

    const isMoving = moveX !== 0 || moveZ !== 0;
    if (isMoving) {
      const len = Math.hypot(moveX, moveZ) || 1;
      const nx = moveX / len;
      const nz = moveZ / len;

      if (Math.abs(nx) > 0.1) facingRef.current = nx < 0 ? -1 : 1;

      const resolved = resolveFloorMovement(
        playerPosRef.current.x + nx * WALK_SPEED * dt,
        playerPosRef.current.z + nz * WALK_SPEED * dt,
        PLAYER_RADIUS,
        ATTIC_BOX_LAYOUT,
      );
      playerPosRef.current.x = resolved.x;
      playerPosRef.current.z = resolved.z;

      bobPhaseRef.current += dt * 14;
      stepCooldownRef.current -= dt;
      if (stepCooldownRef.current <= 0 && playerPosRef.current.y <= 0.01) {
        playSfx('step');
        stepCooldownRef.current = 0.28;
      }
    } else {
      bobPhaseRef.current = 0;
    }

    // Simple Mario-like gravity & jump
    velocityYRef.current += GRAVITY * dt;
    playerPosRef.current.y += velocityYRef.current * dt;
    if (playerPosRef.current.y < 0) {
      playerPosRef.current.y = 0;
      velocityYRef.current = 0;
    }

    const walkBob = isMoving && playerPosRef.current.y === 0 ? Math.abs(Math.sin(bobPhaseRef.current)) * 0.1 : 0;
    groupRef.current.position.set(
      playerPosRef.current.x,
      playerPosRef.current.y + 0.72 + walkBob,
      playerPosRef.current.z,
    );

    // Paper Mario 180-degree Y-flip transition
    const targetRotY = facingRef.current === 1 ? 0 : Math.PI;
    flipGroupRef.current.rotation.y = THREE.MathUtils.lerp(
      flipGroupRef.current.rotation.y,
      targetRotY,
      dt * 16,
    );

    const nearby = findNearestInteractableBox(playerPosRef.current.x, playerPosRef.current.z);
    if (nearby !== state.nearbyBox) {
      state.setNearbyBox(nearby);
    }
  });

  return (
    <group ref={groupRef} position={[0, 0.72, 0.5]}>
      <Billboard lockX lockZ>
        <group ref={flipGroupRef}>
          <mesh castShadow receiveShadow customDepthMaterial={depthMaterial}>
            <planeGeometry args={[1.25, 1.25]} />
            <meshStandardMaterial
              map={texture}
              transparent
              alphaTest={0.5}
              side={THREE.DoubleSide}
              roughness={0.85}
            />
          </mesh>
        </group>
      </Billboard>
    </group>
  );
}
