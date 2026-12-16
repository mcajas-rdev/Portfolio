import { useRef, useState, type PointerEvent } from 'react';
import { Sparkles } from 'lucide-react';
import { playSfx } from '@/audio/sfx';
import { HobbyArtwork } from '@/components/boxes/rpg/HobbyArtwork';
import { InspectorHero } from '@/components/boxes/rpg/InspectorHero';
import { useI18n } from '@/i18n/useI18n';
import type { HobbyItem } from '@/types/portfolio';

interface InspectionStageProps {
  hobby: HobbyItem;
}

/** Max tilt (degrees) while the pointer moves over the stage. */
const MAX_TILT = 14;

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Left half of Box 4: a spot-lit stage where Mario's cut-out raises the selected item to inspect it.
 * Pointer tilt is written straight into CSS variables (no React state per move); "Inspect" replays a
 * playful spin + glint (a glow pulse under reduced motion).
 */
export function InspectionStage({ hobby }: InspectionStageProps) {
  const { t, pick } = useI18n();
  const tiltRef = useRef<HTMLDivElement>(null);
  const [spinCount, setSpinCount] = useState(0);
  const title = pick(hobby.title);

  const setTilt = (x: number, y: number) => {
    tiltRef.current?.style.setProperty('--tilt-x', `${(x * MAX_TILT).toFixed(2)}deg`);
    tiltRef.current?.style.setProperty('--tilt-y', `${(-y * MAX_TILT).toFixed(2)}deg`);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setTilt((event.clientX - rect.left) / rect.width - 0.5, (event.clientY - rect.top) / rect.height - 0.5);
  };

  const inspect = () => {
    playSfx('blip');
    setSpinCount((count) => count + 1);
  };

  return (
    <figure className="m-0 flex min-w-0 flex-col gap-2">
      <div
        className="rpg-stage relative aspect-[16/9] overflow-hidden rounded-lg sm:aspect-[5/4]"
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setTilt(0, 0)}
      >
        <div aria-hidden="true" className="rpg-spotlight pointer-events-none absolute inset-0" />
        <div aria-hidden="true" className="rpg-floor pointer-events-none absolute inset-x-0 bottom-0 h-[18%]" />

        {/*
          Item layers: perspective › tilt (pointer, CSS vars) › bob (idle float) › pop / spin.
          Each transform lives on its own element so the infinite bob stays on the compositor.
        */}
        <div className="rpg-tilt absolute top-[5%] right-[5%] aspect-square h-[74%]">
          <div ref={tiltRef} className="rpg-tilt-face h-full w-full">
            <div className="rpg-bob h-full w-full">
              <div
                key={`${hobby.id}-${spinCount}`}
                className={`h-full w-full ${spinCount > 0 ? 'rpg-item-spin' : 'rpg-item-pop'}`}
              >
                <HobbyArtwork model={hobby.voxelModelId} className="rpg-item h-full w-full" />
              </div>
            </div>
          </div>
        </div>

        <InspectorHero className="absolute bottom-0 left-[4%] h-[86%]" />
      </div>

      <figcaption className="flex items-center justify-between gap-3">
        <span className="min-w-0 truncate font-mono text-[11px] text-rose-100/80">
          {t.rpg.holdingCaption.replace('{item}', title)}
        </span>
        <button type="button" onClick={inspect} className="rpg-btn inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded px-2.5 py-1.5 font-pixel text-[10px]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {t.rpg.inspect}
        </button>
      </figcaption>
    </figure>
  );
}
