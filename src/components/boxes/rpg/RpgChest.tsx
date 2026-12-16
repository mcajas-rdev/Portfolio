import type { ReactNode } from 'react';

interface RpgChestProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

const RIVET_POSITIONS = ['top-2 left-2', 'top-2 right-2', 'bottom-2 left-2', 'bottom-2 right-2'] as const;

/**
 * Box 4's own frame (the RPG counterpart of the CRT chassis): a dark walnut adventurer's chest with
 * bevelled edges and brass rivets, a quilted maroon leather lining and a crimson clasp ribbon.
 */
export function RpgChest({ title, subtitle, children }: RpgChestProps) {
  return (
    <div className="rpg-chest relative rounded-[18px] p-2.5 sm:rounded-[22px] sm:p-3.5">
      {RIVET_POSITIONS.map((position) => (
        <span key={position} aria-hidden="true" className={`rpg-rivet absolute h-2.5 w-2.5 ${position}`} />
      ))}
      <div className="rpg-leather relative overflow-hidden rounded-[12px] sm:rounded-[14px]">
        {/* Clasp ribbon: leaves room on the right for the host's ESC key */}
        <header className="rpg-ribbon flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-2.5 pr-20 pl-4 sm:pr-24 sm:pl-5">
          <h2 className="font-pixel text-sm text-amber-100 sm:text-base">{title}</h2>
          <p className="font-mono text-[11px] text-rose-100/85 max-sm:sr-only">{subtitle}</p>
        </header>
        {children}
      </div>
    </div>
  );
}
