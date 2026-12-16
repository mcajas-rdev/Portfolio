import { X } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { PapersView } from '@/components/boxes/PapersView';
import { RetroCrtView } from '@/components/boxes/RetroCrtView';
import { RpgInventoryView } from '@/components/boxes/RpgInventoryView';
import { useI18n } from '@/i18n/useI18n';
import { usePortfolioStore } from '@/store/usePortfolioStore';

export function BoxOverlayHost() {
  const { t } = useI18n();
  const activeBox = usePortfolioStore((s) => s.activeBox);
  const closeBox = usePortfolioStore((s) => s.closeBox);

  // Every box brings its own frame (paper dossier, CRT casing, RPG chest): the host only sizes it.
  const isCrt = activeBox === 'projects';
  const isRpg = activeBox === 'hobbies';

  return (
    <AnimatePresence>
      {activeBox && (
        <m.div
          key="box-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-40 flex items-center justify-center bg-stone-950/75 p-4 pt-16 backdrop-blur-sm"
          onClick={closeBox}
        >
          <m.section
            key={activeBox}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className={`relative max-h-[82vh] w-full overflow-y-auto text-stone-100 ${
              isCrt
                ? 'max-w-4xl rounded-[22px] sm:rounded-[28px]'
                : isRpg
                  ? 'max-w-4xl rounded-[18px] sm:rounded-[22px]'
                  : 'max-w-3xl'
            }`}
          >
            <button
              type="button"
              onClick={closeBox}
              aria-label={t.boxes.close}
              className={`absolute z-10 inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-1 font-mono text-xs transition ${
                isCrt
                  ? 'right-5 top-5 border-black/40 bg-stone-950/85 text-stone-100 shadow-md hover:bg-stone-800 sm:right-8 sm:top-8'
                  : isRpg
                    ? 'right-5 top-[18px] border-amber-300/80 bg-stone-950 text-amber-100 shadow-md hover:bg-stone-800 sm:right-7 sm:top-[22px]'
                    : 'right-4 top-[46px] border-stone-400 bg-white/70 text-stone-700 hover:bg-white sm:right-6 sm:top-[50px]'
              }`}
            >
              <X className="h-3.5 w-3.5" />
              ESC
            </button>

            {activeBox === 'education' && <PapersView kind="education" />}
            {activeBox === 'experience' && <PapersView kind="experience" />}
            {activeBox === 'projects' && <RetroCrtView />}
            {activeBox === 'hobbies' && <RpgInventoryView />}
          </m.section>
        </m.div>
      )}
    </AnimatePresence>
  );
}
