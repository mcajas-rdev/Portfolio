import { useEffect, useRef, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { HobbyArtwork } from '@/components/boxes/rpg/HobbyArtwork';
import { RPG_PANEL_ID, rpgSlotId } from '@/components/boxes/rpg/rpgIds';
import { useI18n } from '@/i18n/useI18n';
import type { HobbyItem } from '@/types/portfolio';

interface InventorySlotsProps {
  hobbies: HobbyItem[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  onStep: (direction: 1 | -1) => void;
}

/**
 * Inventory grid: four bevelled slots with item thumbnails, an ARIA tablist with roving tabindex
 * (← / → are handled globally by the view), plus large ‹ › keys for touch.
 */
export function InventorySlots({ hobbies, selectedIndex, onSelect, onStep }: InventorySlotsProps) {
  const { t, pick } = useI18n();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const listRef = useRef<HTMLDivElement>(null);

  // Keep keyboard focus on the selected slot when arrows change the selection
  useEffect(() => {
    if (listRef.current?.contains(document.activeElement)) tabRefs.current[selectedIndex]?.focus();
  }, [selectedIndex]);

  const position = t.rpg.position
    .replace('{current}', String(selectedIndex + 1))
    .replace('{total}', String(hobbies.length));

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-stretch gap-2">
        <button
          type="button"
          onClick={() => onStep(-1)}
          aria-label={t.rpg.previous}
          className="rpg-btn grid w-9 shrink-0 cursor-pointer place-items-center rounded"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <div
          ref={listRef}
          role="tablist"
          aria-label={t.rpg.slotsLabel}
          className="grid min-w-0 flex-1 grid-cols-4 gap-2"
        >
          {hobbies.map((hobby, index) => {
            const active = index === selectedIndex;
            return (
              <button
                key={hobby.id}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                id={rpgSlotId(hobby.id)}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={RPG_PANEL_ID}
                tabIndex={active ? 0 : -1}
                onClick={() => onSelect(index)}
                style={{ '--slot-accent': hobby.accentColor } as CSSProperties}
                className="rpg-slot flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-md px-1 pt-1.5 pb-1"
              >
                <HobbyArtwork model={hobby.voxelModelId} className="h-9 w-9 sm:h-11 sm:w-11" />
                <span className="w-full truncate text-center font-pixel text-[8px] leading-tight sm:text-[9px]">
                  {pick(hobby.title)}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onStep(1)}
          aria-label={t.rpg.next}
          className="rpg-btn grid w-9 shrink-0 cursor-pointer place-items-center rounded"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <p className="flex justify-center gap-4 font-mono text-[11px] text-rose-100/75 max-sm:sr-only">
        <span aria-live="polite">{position}</span>
        <span className="hidden sm:inline">{t.rpg.keyboardHint}</span>
      </p>
    </div>
  );
}
