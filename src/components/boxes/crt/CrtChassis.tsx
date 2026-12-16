import type { ReactNode } from 'react';
import { Power } from 'lucide-react';
import { useI18n } from '@/i18n/useI18n';

export type CrtPower = 'booting' | 'on' | 'off';

interface CrtChassisProps {
  power: CrtPower;
  onTogglePower: () => void;
  children: ReactNode;
}

/**
 * Moulded putty-plastic terminal casing: recessed bezel around a curved phosphor tube,
 * a badge plate, vent slots and a chunky latching POWER key with its status LED.
 */
export function CrtChassis({ power, onTogglePower, children }: CrtChassisProps) {
  const { t } = useI18n();
  const isOn = power !== 'off';

  return (
    <div className="crt-chassis rounded-[22px] p-3 sm:rounded-[28px] sm:p-5">
      <div className="crt-bezel rounded-[18px] p-2.5 sm:rounded-[22px] sm:p-3.5">
        <div className="crt-tube relative overflow-hidden rounded-[14px_14px_14px_14px/22px_22px_22px_22px] sm:rounded-[18px_18px_18px_18px/34px_34px_34px_34px]">
          {children}
          {/* Glass: scanlines, phosphor vignette and a soft reflection, above everything */}
          <div aria-hidden="true" className="crt-glass pointer-events-none absolute inset-0" />
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3 px-1 sm:mt-4 sm:gap-5 sm:px-2">
        <p className="crt-badge shrink-0 rounded-sm px-2 py-1 font-pixel text-[9px] tracking-wide sm:text-[10px]">
          {t.crt.model}
        </p>
        <div aria-hidden="true" className="crt-vents h-5 min-w-0 flex-1" />
        <span aria-hidden="true" className="hidden font-pixel text-[9px] text-stone-600 sm:inline">
          {t.crt.powerLabel}
        </span>
        <span aria-hidden="true" data-power={power} className="crt-led h-2.5 w-2.5 shrink-0 rounded-full" />
        <button
          type="button"
          onClick={onTogglePower}
          aria-pressed={isOn}
          aria-label={isOn ? t.crt.powerOff : t.crt.powerOn}
          data-on={isOn}
          className="crt-power grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full sm:h-11 sm:w-11"
        >
          <Power className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
