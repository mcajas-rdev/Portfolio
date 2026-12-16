import { useEffect, useState } from 'react';
import { playSfx } from '@/audio/sfx';
import { InspectionStage } from '@/components/boxes/rpg/InspectionStage';
import { InventorySlots } from '@/components/boxes/rpg/InventorySlots';
import { ItemSheet } from '@/components/boxes/rpg/ItemSheet';
import { RpgChest } from '@/components/boxes/rpg/RpgChest';
import { hobbies } from '@/data';
import { useI18n } from '@/i18n/useI18n';

function wrapIndex(index: number): number {
  return (index + hobbies.length) % hobbies.length;
}

function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
  );
}

/**
 * Box 4: RPG inventory. Left: Mario holds and inspects the selected item on a lit stage.
 * Right: the item's personal story and stats. Below: four inventory slots (← / → anywhere).
 */
export function RpgInventoryView() {
  const { t } = useI18n();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selected = hobbies[selectedIndex];

  const select = (index: number) => {
    playSfx('blip');
    setSelectedIndex(index);
  };
  const step = (direction: 1 | -1) => {
    playSfx('blip');
    setSelectedIndex((current) => wrapIndex(current + direction));
  };

  useEffect(() => {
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
  }, []);

  if (!selected) return null;

  return (
    <RpgChest title={t.hud.boxes.hobbies} subtitle={t.boxes.hobbiesSubtitle}>
      <div className="grid grid-cols-1 gap-3 p-3 sm:gap-4 sm:p-4 md:grid-cols-2">
        <InspectionStage hobby={selected} />
        {/* Tabs before their panel in reading order; on wide screens the slots sit under both halves */}
        <div className="md:col-span-2 md:row-start-2">
          <InventorySlots hobbies={hobbies} selectedIndex={selectedIndex} onSelect={select} onStep={step} />
        </div>
        <div className="md:col-start-2 md:row-start-1">
          <ItemSheet hobby={selected} />
        </div>
      </div>
    </RpgChest>
  );
}
