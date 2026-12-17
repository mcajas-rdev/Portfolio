import { useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { REDUCED_MOTION_QUERY, useMediaQuery } from '@/hooks/useMediaQuery';
import { ATTIC_WINDOW } from '@/scene/geometry/atticShell';
import type { AtticTextures } from '@/scene/textures/pixelTextures';
import { createWindowSky } from '@/scene/textures/windowSky';
import { useDisposable } from '@/scene/utils/useDisposable';
import { usePortfolioStore } from '@/store/usePortfolioStore';

interface AtticWindowProps {
  textures: AtticTextures;
  lightLevel: RefObject<number>;
}

/** Retro repaint rate of the window landscape (texture uploads only on these ticks). */
const SKY_FRAME = 1 / 10;

/**
 * Living pixel landscape framed by the back-wall window (drifting clouds by day with the bulb on,
 * twinkling stars and shooting stars by night) plus the cool patch of window light on the floor.
 * The sky freezes under an open box overlay and for `prefers-reduced-motion`, repainting only
 * when day / night switches.
 */
export function AtticWindow({ textures, lightLevel }: AtticWindowProps) {
  const sky = useDisposable(createWindowSky);
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY);
  const patchMaterialRef = useRef<THREE.MeshBasicMaterial>(null);
  const clock = useRef<{ time: number; sinceTick: number; night: boolean | null }>({
    time: 0,
    sinceTick: 0,
    night: null,
  });
  const [cx, cy] = ATTIC_WINDOW.center;

  useFrame((_, delta) => {
    if (patchMaterialRef.current) {
      patchMaterialRef.current.opacity = THREE.MathUtils.lerp(0.5, 0.18, lightLevel.current);
    }

    const store = usePortfolioStore.getState();
    const night = !store.lightOn;
    const frozen = store.activeBox !== null || reducedMotion;
    const c = clock.current;
    if (!frozen) {
      c.time += Math.min(delta, 0.1);
      c.sinceTick += delta;
    }
    if (night !== c.night || (!frozen && c.sinceTick >= SKY_FRAME)) {
      c.sinceTick = 0;
      c.night = night;
      sky.paint(c.time, night);
    }
  });

  return (
    <>
      <mesh position={[cx, cy, ATTIC_WINDOW.paneZ]}>
        <planeGeometry args={ATTIC_WINDOW.paneSize} />
        <meshBasicMaterial map={sky.texture} toneMapped={false} fog={false} />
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
