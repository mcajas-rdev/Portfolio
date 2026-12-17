import { useEffect } from 'react';
import { FileDown, Linkedin, X } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { CopyEmailButton } from '@/components/CopyEmailButton';
import { profile } from '@/data';
import { useI18n } from '@/i18n/useI18n';
import { TOTAL_BOXES, usePortfolioStore } from '@/store/usePortfolioStore';

const CTA =
  'inline-flex cursor-pointer items-center gap-1.5 rounded-sm border px-2.5 py-1.5 font-mono text-[11px] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300';

/**
 * Discreet contact card after the 4/4 tour (shown once the 4th box is closed): copy email,
 * LinkedIn and CV. Sits just above the bottom controls hint, clear of the crate row; closes with
 * × or Escape and never comes back in this visit.
 */
export function ExplorationCompleteToast() {
  const { t, locale } = useI18n();
  const visible = usePortfolioStore(
    (s) => s.celebrationTriggered && !s.celebrationDismissed && s.activeBox === null && s.introPhase === 'ready',
  );
  const dismiss = usePortfolioStore((s) => s.dismissCelebration);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      dismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, dismiss]);

  return (
    <AnimatePresence>
      {visible && (
        <m.section
          key="exploration-complete"
          role="dialog"
          aria-modal="false"
          aria-labelledby="exploration-complete-title"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          className="absolute inset-x-3 bottom-[5.25rem] z-20 mx-auto max-w-md border-2 border-amber-400/80 bg-stone-950/95 p-3 pr-9 text-stone-100 shadow-[4px_4px_0_0_rgba(0,0,0,0.7)] backdrop-blur-sm sm:bottom-14"
        >
          <button
            type="button"
            onClick={dismiss}
            aria-label={t.celebration.close}
            className="absolute top-2 right-2 inline-flex cursor-pointer items-center justify-center rounded-sm p-1 text-stone-400 transition hover:bg-stone-800 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <X aria-hidden="true" className="h-3.5 w-3.5" />
          </button>

          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="mt-0.5 shrink-0 border-2 border-emerald-400 px-1 py-0.5 font-pixel text-[10px] text-emerald-300"
            >
              {TOTAL_BOXES}/{TOTAL_BOXES}
            </span>
            <div className="min-w-0">
              <h2 id="exploration-complete-title" className="font-pixel text-[11px] leading-snug text-amber-300">
                {t.celebration.title}
              </h2>
              <p className="mt-1 text-xs leading-snug text-stone-300">{t.celebration.body}</p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <CopyEmailButton
              label={t.contact.copyEmail}
              className={`${CTA} border-amber-400 bg-amber-400 font-semibold text-stone-950 hover:bg-amber-300`}
              copiedClassName="border-emerald-400! bg-emerald-400! text-stone-950!"
            />
            <a
              href={profile.links.linkedin}
              target="_blank"
              rel="noreferrer"
              className={`${CTA} border-stone-700 text-stone-200 hover:border-stone-500 hover:text-white`}
            >
              <Linkedin aria-hidden="true" className="h-3.5 w-3.5" />
              {t.celebration.linkedin}
            </a>
            <a
              href={profile.links.cv[locale]}
              download
              className={`${CTA} border-stone-700 text-stone-200 hover:border-stone-500 hover:text-white`}
            >
              <FileDown aria-hidden="true" className="h-3.5 w-3.5" />
              {t.celebration.cv}
            </a>
          </div>
        </m.section>
      )}
    </AnimatePresence>
  );
}
