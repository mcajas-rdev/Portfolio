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

  const isPaperTheme = activeBox === 'education' || activeBox === 'experience';
  // Box 3 brings its own CRT casing as the frame, so the host drops its border, fill and padding.
  const isCrt = activeBox === 'projects';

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
            className={`relative max-h-[82vh] w-full overflow-y-auto ${
              isCrt
                ? 'max-w-4xl rounded-[22px] text-stone-100 sm:rounded-[28px]'
                : `max-w-3xl rounded-xl border-2 p-5 shadow-2xl sm:p-6 ${
                    isPaperTheme
                      ? 'border-amber-900/40 bg-[#faf4e8] text-stone-900'
                      : 'border-rose-500/50 bg-stone-950 text-stone-100'
                  }`
            }`}
          >
            <button
              type="button"
              onClick={closeBox}
              aria-label={t.boxes.close}
              className={`absolute z-10 inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-1 font-mono text-xs transition ${
                isCrt
                  ? 'right-5 top-5 border-black/40 bg-stone-950/85 text-stone-100 shadow-md hover:bg-stone-800 sm:right-8 sm:top-8'
                  : isPaperTheme
                    ? 'right-4 top-4 border-amber-900/30 text-stone-700 hover:bg-amber-900/10'
                    : 'right-4 top-4 border-stone-700 text-stone-300 hover:bg-stone-800'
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
