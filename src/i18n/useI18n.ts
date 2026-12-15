import { usePortfolioStore } from '@/store/usePortfolioStore';
import { translations } from '@/i18n/translations';
import type { LocalizedText } from '@/types/portfolio';

export function useI18n() {
  const locale = usePortfolioStore((s) => s.locale);
  const toggleLocale = usePortfolioStore((s) => s.toggleLocale);
  const t = translations[locale];

  const pick = (text: LocalizedText): string => text[locale];

  return { locale, toggleLocale, t, pick };
}
