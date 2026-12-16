import type { ReactNode } from 'react';
import { useI18n } from '@/i18n/useI18n';
import type { EducationItem, ExperienceItem } from '@/types/portfolio';

/** Shared two-column record row: date column (mono) on wide sheets, stacked above on phones. */
function RecordRow({ period, children }: { period: string; children: ReactNode }) {
  return (
    <li className="grid gap-1 py-4 first:pt-0 last:pb-0 sm:grid-cols-[9.75rem_1fr] sm:gap-5">
      <p className="font-mono text-xs leading-6 text-amber-900">{period}</p>
      <div className="min-w-0">{children}</div>
    </li>
  );
}

export function ExperienceEntry({ item }: { item: ExperienceItem }) {
  const { locale, pick } = useI18n();
  return (
    <RecordRow period={pick(item.period)}>
      <h3 className="text-base font-semibold leading-snug text-stone-950">{pick(item.role)}</h3>
      <p className="text-sm font-medium text-stone-600">
        {item.company} · {pick(item.location)}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-stone-800">{pick(item.summary)}</p>
      <ul className="paper-bullets mt-2 space-y-1 text-sm leading-relaxed text-stone-800">
        {item.achievements[locale].map((bullet) => (
          <li key={bullet}>{bullet}</li>
        ))}
      </ul>
      {item.stack.length > 0 && (
        <ul aria-label="Stack" className="mt-3 flex flex-wrap gap-1.5">
          {item.stack.map((tech) => (
            <li key={tech} className="rounded-sm border border-stone-400/70 bg-white/60 px-1.5 py-0.5 font-mono text-[11px] text-stone-700">
              {tech}
            </li>
          ))}
        </ul>
      )}
    </RecordRow>
  );
}

export function EducationEntry({ item }: { item: EducationItem }) {
  const { locale, pick } = useI18n();
  return (
    <RecordRow period={pick(item.period)}>
      <h3 className="text-base font-semibold leading-snug text-stone-950">{pick(item.degree)}</h3>
      <p className="text-sm font-medium text-stone-600">
        {item.institution} · {item.location}
      </p>
      <ul className="paper-bullets mt-2 space-y-1 text-sm leading-relaxed text-stone-800">
        {item.highlights[locale].map((bullet) => (
          <li key={bullet}>{bullet}</li>
        ))}
      </ul>
    </RecordRow>
  );
}
