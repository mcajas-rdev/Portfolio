import { X } from 'lucide-react';
import { useI18n } from '@/i18n/useI18n';
import { usePortfolioStore } from '@/store/usePortfolioStore';

/** Dismissible, in-flow notice explaining why the Classic view was activated automatically. */
export function ClassicFallbackNotice() {
  const { t } = useI18n();
  const reason = usePortfolioStore((s) => s.classicFallback);
  const dismiss = usePortfolioStore((s) => s.dismissClassicFallback);
  if (!reason) return null;

  return (
    <div role="status" className="-mt-8">
      <div className="flex items-start gap-3 rounded-lg border border-amber-400/50 bg-amber-400/10 px-4 py-3 text-sm text-stone-200">
        <p className="leading-snug">
          <span className="font-semibold text-amber-200">{t.fallback.title}</span>{' '}
          {reason === 'unsupported' ? t.fallback.unsupported : t.fallback.crashed}
        </p>
        <button
          type="button"
          onClick={dismiss}
          aria-label={t.fallback.dismiss}
          className="-mr-1 shrink-0 cursor-pointer rounded p-1 text-stone-400 transition hover:bg-stone-800 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
