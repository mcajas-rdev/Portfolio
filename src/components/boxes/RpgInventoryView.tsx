import { useState } from 'react';
import { playSfx } from '@/audio/sfx';
import { hobbies } from '@/data';
import { useI18n } from '@/i18n/useI18n';

/**
 * Box 4: RPG Inventory inspection layout — item held/inspected on the left, story & context on the right.
 */
export function RpgInventoryView() {
  const { t, pick } = useI18n();
  const [selectedId, setSelectedId] = useState(hobbies[0]?.id ?? '');
  const selected = hobbies.find((h) => h.id === selectedId) ?? hobbies[0];

  return (
    <div className="space-y-4">
      <div className="border-b border-rose-500/30 pb-3">
        <p className="font-pixel text-xs text-rose-300">{t.hud.boxes.hobbies}</p>
        <p className="mt-1 text-sm text-stone-300">{t.boxes.hobbiesSubtitle}</p>
      </div>

      {/* RPG item slots */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {hobbies.map((hobby) => {
          const active = hobby.id === selected?.id;
          return (
            <button
              key={hobby.id}
              type="button"
              onClick={() => {
                playSfx('blip');
                setSelectedId(hobby.id);
              }}
              className={`cursor-pointer rounded-md border p-2.5 text-center transition ${
                active
                  ? 'border-amber-300 bg-amber-400/15 text-amber-200'
                  : 'border-stone-800 bg-stone-900/70 text-stone-300 hover:border-stone-600'
              }`}
            >
              <span
                className="mx-auto mb-1.5 block h-3 w-3 rounded-sm"
                style={{ backgroundColor: hobby.accentColor }}
              />
              <span className="font-pixel text-[10px] leading-tight">{pick(hobby.title)}</span>
            </button>
          );
        })}
      </div>

      {/* Left: 3D/Pixel inspection stage · Right: Story */}
      {selected && (
        <div className="grid gap-4 rounded-lg border border-stone-800 bg-stone-900/60 p-4 sm:grid-cols-2">
          <div className="flex min-h-44 flex-col items-center justify-center rounded-md border border-dashed border-stone-700 bg-stone-950/70 p-4 text-center">
            <span
              className="mb-3 block h-14 w-14 rounded-lg border-2 border-white/20 shadow-lg"
              style={{ backgroundColor: selected.accentColor }}
            />
            <p className="font-mono text-[11px] text-stone-400">
              Voxel Model Slot: {selected.voxelModelId}
            </p>
          </div>

          <div className="flex flex-col justify-center">
            <h3 className="font-pixel text-sm text-amber-300">{pick(selected.title)}</h3>
            <p className="mt-1 font-mono text-xs text-stone-400">{pick(selected.subtitle)}</p>
            <p className="mt-3 text-sm leading-relaxed text-stone-200">
              {pick(selected.description)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
