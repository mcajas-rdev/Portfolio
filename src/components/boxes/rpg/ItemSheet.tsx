import { RPG_PANEL_ID, rpgSlotId } from '@/components/boxes/rpg/rpgIds';
import { useI18n } from '@/i18n/useI18n';
import type { HobbyAttributes, HobbyItem } from '@/types/portfolio';

interface ItemSheetProps {
  hobby: HobbyItem;
}

const ATTRIBUTE_ORDER: Array<keyof HobbyAttributes> = ['category', 'ritual', 'effect'];

/** Right half of Box 4: the item's RPG sheet — name, flavour line, personal story and stats. */
export function ItemSheet({ hobby }: ItemSheetProps) {
  const { t, pick } = useI18n();
  const { attributes } = hobby;

  return (
    <div
      id={RPG_PANEL_ID}
      role="tabpanel"
      aria-labelledby={rpgSlotId(hobby.id)}
      className="rpg-sheet flex flex-col gap-3 rounded-lg p-3.5 sm:p-5"
    >
      <div key={hobby.id} className="rpg-readout flex flex-col gap-2.5 sm:gap-3">
        <div>
          <h3 className="font-pixel text-sm leading-snug text-amber-200 sm:text-base">{pick(hobby.title)}</h3>
          <p className="mt-1 font-mono text-xs text-rose-200/90">{pick(hobby.subtitle)}</p>
        </div>

        <p className="text-sm leading-relaxed text-stone-50 sm:text-[15px]">{pick(hobby.description)}</p>

        {attributes && (
          <dl aria-label={t.rpg.attributesLabel} className="grid gap-1.5">
            {ATTRIBUTE_ORDER.map((key) => (
              <div key={key} className="rpg-stat grid grid-cols-[4.75rem_1fr] items-baseline gap-2 rounded px-2.5 py-1 sm:py-1.5">
                <dt className="font-pixel text-[9px] text-amber-300/90">{t.rpg.attributes[key]}</dt>
                <dd className="m-0 font-mono text-xs text-stone-100">{pick(attributes[key])}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  );
}
