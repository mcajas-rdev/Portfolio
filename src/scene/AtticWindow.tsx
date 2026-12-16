import { useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ATTIC_WINDOW } from '@/scene/geometry/atticShell';
import type { AtticTextures } from '@/scene/textures/pixelTextures';
import { usePortfolioStore } from '@/store/usePortfolioStore';

interface AtticWindowProps {
  textures: AtticTextures;
  lightLevel: RefObject<number>;
}

/**
 * Pixel landscape framed by the back-wall window (day with the bulb on, starry night with it off)
 * plus the cool patch of window light it casts on the floor.
 */
export function AtticWindow({ textures, lightLevel }: AtticWindowProps) {
  const lightOn = usePortfolioStore((s) => s.lightOn);
  const patchMaterialRef = useRef<THREE.MeshBasicMaterial>(null);
  const [cx, cy] = ATTIC_WINDOW.center;

  useFrame(() => {
    if (patchMaterialRef.current) {
      patchMaterialRef.current.opacity = THREE.MathUtils.lerp(0.5, 0.18, lightLevel.current);
    }
  });

  return (
    <>
      <mesh position={[cx, cy, ATTIC_WINDOW.paneZ]}>
        <planeGeometry args={ATTIC_WINDOW.paneSize} />
        <meshBasicMaterial
          map={lightOn ? textures.windowDay : textures.windowNight}
          toneMapped={false}
          fog={false}
        />
      </mesh>

      {/* Light patch lands in the aisle between Experience and Projects, in front of the box row */}
      <mesh position={[cx, 0.013, -1.45]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.5, 1.3]} />
        <meshBasicMaterial
          ref={patchMaterialRef}
          map={textures.windowLight}
          color="#b8d0ff"
          transparent
          opacity={0.5}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
          fog={false}
        />
      </mesh>
    </>
  );
}
