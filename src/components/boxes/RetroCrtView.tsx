import { useEffect, useState } from 'react';
import { playSfx } from '@/audio/sfx';
import { CrtChassis, type CrtPower } from '@/components/boxes/crt/CrtChassis';
import { CRT_PANEL_ID } from '@/components/boxes/crt/crtIds';
import { HoloProjector } from '@/components/boxes/crt/HoloProjector';
import { ProjectInspector } from '@/components/boxes/crt/ProjectInspector';
import { projects } from '@/data';
import { useI18n } from '@/i18n/useI18n';

/** Matches the `crt-power-on` keyframes in styles/index.css. */
const BOOT_DURATION_MS = 380;

function wrapIndex(index: number): number {
  return (index + projects.length) % projects.length;
}

function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
  );
}

/**
 * Box 3: an 80s putty-plastic terminal. Opening the box (or pressing POWER) warms the tube up,
 * then a hologram emitter projects one emblem per project; ← / → or a tap switches the readout.
 */
export function RetroCrtView() {
  const { t } = useI18n();
  const [power, setPower] = useState<CrtPower>('booting');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selected = projects[selectedIndex];

  // Tube warm-up: every transition into 'booting' (box opened or POWER pressed) settles into 'on'.
  useEffect(() => {
    if (power !== 'booting') return;
    playSfx('crtPower');
    const timer = window.setTimeout(() => setPower('on'), BOOT_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [power]);

  const select = (index: number) => {
    playSfx('blip');
    setSelectedIndex(index);
  };
  const step = (direction: 1 | -1) => {
    playSfx('blip');
    setSelectedIndex((current) => wrapIndex(current + direction));
  };

  useEffect(() => {
    if (power !== 'on') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || isTypingTarget(event.target)) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      playSfx('blip');
      const direction = event.key === 'ArrowRight' ? 1 : -1;
      setSelectedIndex((current) => wrapIndex(current + direction));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [power]);

  const togglePower = () => {
    if (power === 'off') {
      setPower('booting');
    } else {
      playSfx('crtPower');
      setPower('off');
    }
  };

  return (
    <CrtChassis power={power} onTogglePower={togglePower}>
      {power === 'off' ? (
        <div className="crt-standby grid min-h-[22rem] place-items-center px-6 text-center">
          <div>
            <span aria-hidden="true" className="crt-afterglow mx-auto block h-1.5 w-1.5 rounded-full" />
            <h2 className="mt-6 font-crt text-2xl text-stone-400">{t.crt.standby}</h2>
            <p className="mt-1 font-crt text-lg text-stone-500">{t.crt.standbyHint}</p>
          </div>
        </div>
      ) : (
        <div className={power === 'booting' ? 'crt-boot' : undefined}>
          <div className="flex items-baseline justify-between gap-3 border-b border-phosphor/15 py-2.5 pr-20 pl-4 font-crt sm:pr-24 sm:pl-7">
            <h2 className="text-2xl leading-none text-phosphor">{t.classic.sections.projects}</h2>
            <p role="status" className="crt-status whitespace-nowrap text-lg leading-none text-phosphor/70 max-sm:sr-only">
              {power === 'booting' ? t.crt.statusBooting : t.crt.statusOnline}
            </p>
          </div>

          {selected && (
            <>
              <HoloProjector
                projects={projects}
                selectedIndex={selectedIndex}
                panelId={CRT_PANEL_ID}
                onSelect={select}
                onStep={step}
              />
              <ProjectInspector project={selected} panelId={CRT_PANEL_ID} />
            </>
          )}
        </div>
      )}
    </CrtChassis>
  );
}
