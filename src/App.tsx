import { lazy, Suspense } from 'react';
import { domAnimation, LazyMotion } from 'motion/react';
import { BoxOverlayHost } from '@/components/boxes/BoxOverlayHost';
import { ClassicPortfolio } from '@/components/classic/ClassicPortfolio';
import { RetroHud } from '@/components/hud/RetroHud';
import { TechInspector } from '@/components/hud/TechInspector';
import { WebGLErrorBoundary } from '@/components/WebGLErrorBoundary';
import { usePortfolioStore } from '@/store/usePortfolioStore';

const AtticExperience = lazy(() => import('@/scene/AtticExperience'));

export function App() {
  const mode = usePortfolioStore((s) => s.mode);
  const activateClassicFallback = usePortfolioStore((s) => s.activateClassicFallback);

  return (
    <LazyMotion features={domAnimation}>
      <div className="relative min-h-full bg-stone-950 text-stone-100">
        <RetroHud />
        <TechInspector />

        {mode === 'classic' ? (
          <ClassicPortfolio />
        ) : (
          <div className="h-screen w-screen pt-12">
            <WebGLErrorBoundary onError={() => activateClassicFallback('crashed')}>
              <Suspense
                fallback={
                  <div className="flex h-full w-full items-center justify-center bg-stone-950 font-pixel text-xs text-amber-300">
                    LOADING ATTIC 3D...
                  </div>
                }
              >
                <AtticExperience />
              </Suspense>
            </WebGLErrorBoundary>
            <BoxOverlayHost />
          </div>
        )}
      </div>
    </LazyMotion>
  );
}
