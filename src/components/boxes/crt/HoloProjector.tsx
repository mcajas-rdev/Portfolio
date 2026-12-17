import { useEffect, useRef, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { HoloEmblem } from '@/components/boxes/crt/HoloEmblem';
import { HoloLogo } from '@/components/boxes/crt/HoloLogo';
import { holoTabId } from '@/components/boxes/crt/crtIds';
import { useI18n } from '@/i18n/useI18n';
import type { ProjectItem } from '@/types/portfolio';

interface HoloProjectorProps {
  projects: ProjectItem[];
  selectedIndex: number;
  panelId: string;
  onSelect: (index: number) => void;
  onStep: (direction: 1 | -1) => void;
}

/**
 * Holographic emitter: a light cone rising from a lens on the CRT floor, with one floating
 * hologram per project (its real logo, or a pixel-art emblem). Emblems behave as an ARIA tablist (roving tabindex) whose
 * panel is the ProjectInspector below.
 */
export function HoloProjector({ projects, selectedIndex, panelId, onSelect, onStep }: HoloProjectorProps) {
  const { t, pick } = useI18n();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const listRef = useRef<HTMLDivElement>(null);

  // Arrow keys are handled globally by the CRT; keep keyboard focus on the selected hologram.
  useEffect(() => {
    if (listRef.current?.contains(document.activeElement)) tabRefs.current[selectedIndex]?.focus();
  }, [selectedIndex]);

  const position = t.crt.position
    .replace('{current}', String(selectedIndex + 1))
    .replace('{total}', String(projects.length));

  return (
    <div className="holo-rise relative px-2 pt-4 pb-3 sm:px-6">
      {/* Light cone: purely decorative, sits behind the emblems */}
      <div aria-hidden="true" className="holo-beam pointer-events-none absolute inset-x-0 top-2 bottom-7" />

      <div
        ref={listRef}
        role="tablist"
        aria-label={t.crt.hologramsLabel}
        className="relative flex items-end justify-center gap-3 sm:gap-8"
      >
        {projects.map((project, index) => {
          const active = index === selectedIndex;
          return (
            <button
              key={project.id}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              id={holoTabId(project.id)}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={panelId}
              aria-label={`${project.name} · ${pick(project.tagline)}`}
              tabIndex={active ? 0 : -1}
              onClick={() => onSelect(index)}
              data-active={active}
              style={{ '--holo': project.accentColor, animationDelay: `${index * -1.1}s` } as CSSProperties}
              className="holo-emblem group relative grid aspect-square w-16 cursor-pointer place-items-center rounded-md outline-none sm:w-20 data-[active=true]:w-24 sm:data-[active=true]:w-32"
            >
              <span className="block h-full w-full p-1.5">
                {project.hologram ? (
                  <HoloLogo hologram={project.hologram} color={project.accentColor} />
                ) : (
                  <HoloEmblem emblem={project.emblem} fallbackLabel={project.iconLabel} />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Emitter lens + paging controls for pointer and touch users */}
      <div className="relative mt-2 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => onStep(-1)}
          aria-label={t.crt.previous}
          className="crt-key grid h-8 w-8 cursor-pointer place-items-center rounded"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <div aria-hidden="true" className="holo-lens h-3 w-40 rounded-[50%] sm:w-56" />
        <button
          type="button"
          onClick={() => onStep(1)}
          aria-label={t.crt.next}
          className="crt-key grid h-8 w-8 cursor-pointer place-items-center rounded"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <p className="mt-2 flex justify-center gap-4 font-crt text-base text-phosphor/70">
        <span aria-live="polite">{position}</span>
        <span className="hidden sm:inline">{t.crt.keyboardHint}</span>
      </p>
    </div>
  );
}
