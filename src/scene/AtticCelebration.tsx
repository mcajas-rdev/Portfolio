import { useEffect, useLayoutEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { playSfx } from '@/audio/sfx';
import { REDUCED_MOTION_QUERY } from '@/hooks/useMediaQuery';
import { BULB_LAYOUT } from '@/scene/geometry/bulbLayout';
import { useDisposable } from '@/scene/utils/useDisposable';
import { usePortfolioStore } from '@/store/usePortfolioStore';

const COUNT = 32;
const PALETTE = ['#fbbf24', '#34d399', '#38bdf8', '#fb7185'] as const;
const DURATION = 2.6;
/** The last stretch shrinks every piece away (no per-instance opacity on one material). */
const SHRINK_DURATION = 0.55;
const GRAVITY = 6.5;
const AIR_DRAG = 1.1;
const FLOOR_Y = 0.045;
const FLOOR_FRICTION = 9;
const FLUTTER = 0.35;
const PIECE_SIZE = 0.085;
/**
 * Bursts below the bulb, in front of the crate row: still inside the frame while the camera
 * eases back out of the closing box's zoom.
 */
const ORIGIN_Y = BULB_LAYOUT.rig[1] + BULB_LAYOUT.bulbY - 1.1;
const ORIGIN_Z = 0.6;

/** Reused for every instance matrix: zero allocations per frame. */
const dummy = new THREE.Object3D();

function createConfettiResources() {
  const geometry = new THREE.BoxGeometry(PIECE_SIZE, PIECE_SIZE * 0.35, PIECE_SIZE);
  // Unlit: reads the same in daylight and moonlight; colour comes from instanceColor
  const material = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false });
  return {
    geometry,
    material,
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}

interface Particles {
  position: Float32Array;
  velocity: Float32Array;
  rotation: Float32Array;
  spin: Float32Array;
  phase: Float32Array;
}

/**
 * One-shot voxel confetti + chiptune fanfare when the 4th explored box is closed (the store raises
 * `celebrationTriggered` only then, never under an open overlay). A single InstancedMesh hidden at
 * rest: 0 draw calls before and after, +1 during the ~2.6 s burst. Reduced motion keeps the fanfare
 * and the contact card but skips the particles; opening a box mid-burst ends it at once.
 */
export function AtticCelebration() {
  const { geometry, material } = useDisposable(createConfettiResources);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const elapsed = useRef(-1);
  const particles = useRef<Particles>({
    position: new Float32Array(COUNT * 3),
    velocity: new Float32Array(COUNT * 3),
    rotation: new Float32Array(COUNT * 3),
    spin: new Float32Array(COUNT * 3),
    phase: new Float32Array(COUNT),
  });

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const color = new THREE.Color();
    for (let i = 0; i < COUNT; i++) mesh.setColorAt(i, color.set(PALETTE[i % PALETTE.length]));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  useEffect(
    () =>
      usePortfolioStore.subscribe((state, previous) => {
        if (!state.celebrationTriggered || previous.celebrationTriggered) return;
        playSfx('fanfare');
        if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return;
        const p = particles.current;
        for (let i = 0; i < COUNT; i++) {
          const angle = (i / COUNT) * Math.PI * 2 + Math.random() * 0.4;
          const speed = 1.1 + Math.random() * 1.6;
          p.position.set([(Math.random() - 0.5) * 0.2, ORIGIN_Y, ORIGIN_Z + (Math.random() - 0.5) * 0.2], i * 3);
          p.velocity.set([Math.cos(angle) * speed, 1.4 + Math.random() * 2.2, Math.sin(angle) * speed], i * 3);
          p.rotation.set([Math.random() * 6, Math.random() * 6, Math.random() * 6], i * 3);
          p.spin.set([(Math.random() - 0.5) * 14, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 14], i * 3);
          p.phase[i] = Math.random() * Math.PI * 2;
        }
        elapsed.current = 0;
      }),
    [],
  );

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh || elapsed.current < 0) return;
    if (usePortfolioStore.getState().activeBox !== null || elapsed.current >= DURATION) {
      elapsed.current = -1;
      mesh.visible = false;
      return;
    }
    const dt = Math.min(delta, 0.05);
    elapsed.current += dt;
    const t = elapsed.current;
    const scale = Math.min(1, (DURATION - t) / SHRINK_DURATION, t / 0.08);
    const { position, velocity, rotation, spin, phase } = particles.current;
    const drag = Math.exp(-AIR_DRAG * dt);

    for (let i = 0; i < COUNT; i++) {
      const k = i * 3;
      const grounded = position[k + 1] <= FLOOR_Y;
      if (grounded) {
        const friction = Math.exp(-FLOOR_FRICTION * dt);
        velocity[k] *= friction;
        velocity[k + 2] *= friction;
        velocity[k + 1] = 0;
        position[k + 1] = FLOOR_Y;
      } else {
        velocity[k] *= drag;
        velocity[k + 2] *= drag;
        velocity[k + 1] -= GRAVITY * dt;
        // Paper-like flutter on the way down
        velocity[k] += Math.sin(t * 7 + phase[i]) * FLUTTER * dt;
        rotation[k] += spin[k] * dt;
        rotation[k + 1] += spin[k + 1] * dt;
        rotation[k + 2] += spin[k + 2] * dt;
      }
      position[k] += velocity[k] * dt;
      position[k + 1] = Math.max(FLOOR_Y, position[k + 1] + velocity[k + 1] * dt);
      position[k + 2] += velocity[k + 2] * dt;

      dummy.position.set(position[k], position[k + 1], position[k + 2]);
      // Landed pieces lie flat on the planks
      if (grounded) dummy.rotation.set(0, rotation[k + 1], 0);
      else dummy.rotation.set(rotation[k], rotation[k + 1], rotation[k + 2]);
      dummy.scale.setScalar(Math.max(scale, 0.001));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.visible = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, COUNT]}
      visible={false}
      frustumCulled={false}
      raycast={() => undefined}
    />
  );
}
