import { useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { useBackgroundMusic } from '@/audio/useBackgroundMusic';
import { ExplorationCompleteToast } from '@/components/hud/ExplorationCompleteToast';
import { IntroEntryScreen, SkipIntroButton } from '@/components/intro/IntroOverlay';
import { COARSE_POINTER_QUERY, useMediaQuery } from '@/hooks/useMediaQuery';
import { useI18n } from '@/i18n/useI18n';
import { AtticRoom } from '@/scene/AtticRoom';
import { BASE_FOV, CAMERA_HOME_POSITION } from '@/scene/cameraFraming';
import { CameraRig } from '@/scene/CameraRig';
import { IntroDirector } from '@/scene/intro/IntroDirector';
import type { IntroClock } from '@/scene/intro/introTimeline';
import { PaperPlayer } from '@/scene/PaperPlayer';
import { SceneTelemetryBridge } from '@/scene/SceneTelemetryBridge';
import { ATTIC_SPAWN_POINT } from '@/scene/physics/aabb';
import { usePortfolioStore } from '@/store/usePortfolioStore';

/**
 * Lazy-loaded 3D Attic Experience.
 * Classic Mode never downloads this chunk.
 */
export default function AtticExperience() {
  const playerPosRef = useRef(new THREE.Vector3(...ATTIC_SPAWN_POINT.position));
  // Stable DOM target for every drei <Html> label (see AtticBox): created before the 3D tree renders
  const labelLayerRef = useRef<HTMLDivElement>(null);
  const introClock = useRef<IntroClock>({ phase: usePortfolioStore.getState().introPhase, time: 0 });
  const { t } = useI18n();
  const introPhase = usePortfolioStore((s) => s.introPhase);
  const activeBox = usePortfolioStore((s) => s.activeBox);
  const coarsePointer = useMediaQuery(COARSE_POINTER_QUERY);
  const cinematicPlaying = introPhase === 'entering' || introPhase === 'pulling' || introPhase === 'transition';
  useBackgroundMusic();

  return (
    <div className="relative h-full w-full overflow-hidden bg-stone-950">
      <Canvas
        shadows
        dpr={[1, 2]}
        frameloop={activeBox ? 'demand' : 'always'}
        camera={{ position: CAMERA_HOME_POSITION, fov: BASE_FOV, near: 0.1, far: 60 }}
      >
        <color attach="background" args={['#140e0a']} />
        <fog attach="fog" args={['#140e0a', 13, 24]} />
        <AtticRoom labelLayer={labelLayerRef} />
        <IntroDirector clock={introClock} />
        <PaperPlayer playerPosRef={playerPosRef} introClock={introClock} labelLayer={labelLayerRef} />
        <CameraRig playerPosRef={playerPosRef} introClock={introClock} />
        <SceneTelemetryBridge />
      </Canvas>
      <div ref={labelLayerRef} className="pointer-events-none absolute inset-0 overflow-hidden" />

      {/* ~3.9 s first-person intro: climb the stairwell, tug the bulb cord, glide to 3rd person */}
      {introPhase === 'dark' && <IntroEntryScreen />}
      {cinematicPlaying && <SkipIntroButton />}

      <ExplorationCompleteToast />

      {/* Subtle bottom controls hint once lit: keys + mouse on desktop, taps only on touch screens */}
      {introPhase === 'ready' && !activeBox && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex justify-center px-4">
          <p className="max-w-3xl rounded-2xl border border-stone-800 bg-stone-950/80 px-4 py-1.5 text-center font-mono text-[11px] leading-relaxed text-stone-300 backdrop-blur-sm">
            {coarsePointer ? t.intro.touchControlsHint : t.intro.controlsHint}
          </p>
        </div>
      )}
    </div>
  );
}
