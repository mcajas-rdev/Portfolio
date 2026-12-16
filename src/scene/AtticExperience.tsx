import { useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { playSfx } from '@/audio/sfx';
import { useI18n } from '@/i18n/useI18n';
import { AtticRoom } from '@/scene/AtticRoom';
import { BASE_FOV, CAMERA_HOME_POSITION } from '@/scene/cameraFraming';
import { CameraRig } from '@/scene/CameraRig';
import { PaperPlayer } from '@/scene/PaperPlayer';
import { ATTIC_SPAWN_POINT } from '@/scene/physics/aabb';
import { usePortfolioStore } from '@/store/usePortfolioStore';

/**
 * Lazy-loaded 3D Attic Experience.
 * Classic Mode never downloads this chunk.
 */
export default function AtticExperience() {
  const playerPosRef = useRef(new THREE.Vector3(...ATTIC_SPAWN_POINT.position));
  const { t } = useI18n();
  const introPhase = usePortfolioStore((s) => s.introPhase);
  const activeBox = usePortfolioStore((s) => s.activeBox);
  const setIntroPhase = usePortfolioStore((s) => s.setIntroPhase);
  const setMode = usePortfolioStore((s) => s.setMode);

  const handlePullCord = () => {
    playSfx('lightSwitch');
    setIntroPhase('ready');
  };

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
        <AtticRoom />
        <PaperPlayer playerPosRef={playerPosRef} />
        <CameraRig playerPosRef={playerPosRef} />
      </Canvas>

      {/* Skippable 2-second attic lightbulb intro overlay */}
      {introPhase === 'dark' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-6 bg-stone-950/80 px-6 text-center backdrop-blur-[2px]">
          <img
            src="/brand/logo.jpeg"
            alt="Mario Cajas DEV Logo"
            className="pixelated h-28 w-28 rounded-xl border-2 border-amber-400/70 shadow-2xl"
          />
          <button
            type="button"
            onClick={handlePullCord}
            className="cursor-pointer rounded-lg border-2 border-amber-400 bg-amber-400/15 px-6 py-3 font-pixel text-sm text-amber-200 shadow-lg transition hover:scale-105 hover:bg-amber-400/25"
          >
            {t.intro.pullCord}
          </button>
          <button
            type="button"
            onClick={() => setMode('classic')}
            className="cursor-pointer text-xs text-stone-400 underline underline-offset-4 transition hover:text-stone-200"
          >
            {t.intro.skipToClassic}
          </button>
        </div>
      )}

      {/* Subtle bottom controls hint once lit */}
      {introPhase === 'ready' && !activeBox && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex justify-center px-4">
          <p className="rounded-full border border-stone-800 bg-stone-950/80 px-4 py-1.5 text-center font-mono text-[11px] text-stone-300 backdrop-blur-sm">
            {t.intro.controlsHint}
          </p>
        </div>
      )}
    </div>
  );
}
