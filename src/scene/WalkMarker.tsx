import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useDisposable } from '@/scene/utils/useDisposable';
import { usePortfolioStore } from '@/store/usePortfolioStore';

const SIZE = 0.72;
const PULSE_SPEED = 7;
const PULSE_AMOUNT = 0.1;
/** Pop-in when a new destination is set, then expand + fade once it is reached or cancelled. */
const APPEAR_LAMBDA = 14;
const FADE_DURATION = 0.35;
const OPACITY = 0.85;

/** 16×16 pixel ring with 4 notches, warm amber with a darker rim (reads on planks and the rug). */
function createMarkerResources() {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable for the walk marker');
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      const notch = Math.abs(x - 7.5) < 1 || Math.abs(y - 7.5) < 1;
      if (d > 5.2 && d <= 7 && !notch) {
        ctx.fillStyle = d > 6.3 ? '#b45309' : '#fde68a';
        ctx.fillRect(x, y, 1, 1);
      } else if (d <= 1.2) {
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  const geometry = new THREE.PlaneGeometry(SIZE, SIZE);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  return {
    geometry,
    material,
    dispose: () => {
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}

/**
 * Tap-to-walk destination marker: one tiny mesh (1 draw call, only while visible) that pops in on
 * the tapped spot, pulses while the player walks there and expands / fades when the walk ends.
 */
export function WalkMarker() {
  const { geometry, material } = useDisposable(createMarkerResources);
  const meshRef = useRef<THREE.Mesh>(null);
  const shown = useRef<[number, number] | null>(null);
  const appear = useRef(0);
  const fade = useRef(0);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const { walkTargetPoint, activeBox } = usePortfolioStore.getState();
    if (activeBox) {
      mesh.visible = false;
      return;
    }
    const dt = Math.min(delta, 0.1);

    if (walkTargetPoint) {
      if (walkTargetPoint !== shown.current) {
        shown.current = walkTargetPoint;
        mesh.position.set(walkTargetPoint[0], 0.02, walkTargetPoint[1]);
        appear.current = 0;
        fade.current = 0;
      }
      appear.current = THREE.MathUtils.damp(appear.current, 1, APPEAR_LAMBDA, dt);
      const pulse = 1 + Math.sin(state.clock.elapsedTime * PULSE_SPEED) * PULSE_AMOUNT;
      mesh.scale.setScalar(Math.max(0.001, appear.current * pulse));
      material.opacity = OPACITY * appear.current;
      mesh.visible = true;
      return;
    }

    if (!mesh.visible) return;
    // Arrived / cancelled: a quick ripple out
    fade.current += dt / FADE_DURATION;
    shown.current = null;
    if (fade.current >= 1) {
      mesh.visible = false;
      return;
    }
    mesh.scale.setScalar(1 + fade.current * 0.6);
    material.opacity = OPACITY * (1 - fade.current);
  });

  return (
    <mesh ref={meshRef} geometry={geometry} material={material} visible={false} renderOrder={1} raycast={() => undefined} />
  );
}
