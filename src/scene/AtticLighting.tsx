import { useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ATTIC_WINDOW } from '@/scene/geometry/atticShell';

interface AtticLightingProps {
  lightLevel: RefObject<number>;
}

// Lit (warm bulb) vs. dark (blue moonlight penumbra) palettes, allocated once.
const BACKGROUND_LIT = new THREE.Color('#140e0a');
const BACKGROUND_DARK = new THREE.Color('#0a1022');
const SKY_LIT = new THREE.Color('#ffe2b8');
const SKY_DARK = new THREE.Color('#6d8ed6');
const GROUND_LIT = new THREE.Color('#3b2618');
const GROUND_DARK = new THREE.Color('#0b1020');
const WINDOW_LIT = new THREE.Color('#d6e6ff');
const WINDOW_DARK = new THREE.Color('#8fb0ff');

/**
 * Ambient attic lighting. Lights stay mounted and fade through `intensity`
 * (adding/removing lights would recompile every lit material).
 * With the bulb off the attic keeps a soft bluish moonlight coming from the back window.
 */
export function AtticLighting({ lightLevel }: AtticLightingProps) {
  const scene = useThree((state) => state.scene);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const windowLightRef = useRef<THREE.DirectionalLight>(null);

  useFrame(() => {
    const level = lightLevel.current;
    if (ambientRef.current) ambientRef.current.intensity = 0.3 * level;
    if (hemiRef.current) {
      hemiRef.current.intensity = THREE.MathUtils.lerp(0.6, 0.25, level);
      hemiRef.current.color.lerpColors(SKY_DARK, SKY_LIT, level);
      hemiRef.current.groundColor.lerpColors(GROUND_DARK, GROUND_LIT, level);
    }
    if (windowLightRef.current) {
      windowLightRef.current.intensity = THREE.MathUtils.lerp(1.1, 0.35, level);
      windowLightRef.current.color.lerpColors(WINDOW_DARK, WINDOW_LIT, level);
    }
    if (scene.background instanceof THREE.Color) {
      scene.background.lerpColors(BACKGROUND_DARK, BACKGROUND_LIT, level);
    }
    scene.fog?.color.lerpColors(BACKGROUND_DARK, BACKGROUND_LIT, level);
  });

  return (
    <>
      <ambientLight ref={ambientRef} color="#fde68a" intensity={0} />
      <hemisphereLight ref={hemiRef} intensity={0.6} />
      {/* Cool light entering through the back window (no shadow: keeps a single shadow caster) */}
      <directionalLight ref={windowLightRef} position={[ATTIC_WINDOW.center[0], 3.5, -7]} intensity={1.1} />
    </>
  );
}
