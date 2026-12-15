import { education, experience } from '@/data';
import { useI18n } from '@/i18n/useI18n';

interface PapersViewProps {
  kind: 'education' | 'experience';
}

/**
 * Boxes 1 & 2: Clean, sober, recruiter-friendly layout styled like retro paper sheets pulled from the wooden crate.
 */
export function PapersView({ kind }: PapersViewProps) {
  const { locale, t, pick } = useI18n();

  return (
    <div className="space-y-6">
      <div className="border-b-2 border-dashed border-amber-900/30 pb-3">
        <p className="font-pixel text-xs uppercase tracking-wider text-amber-800">
          {t.hud.boxes[kind]}
        </p>
        <p className="mt-1 text-sm text-stone-600">
          {kind === 'education' ? t.boxes.educationSubtitle : t.boxes.experienceSubtitle}
        </p>
      </div>

      {kind === 'education' ? (
        <div className="space-y-4">
          {education.map((item) => (
            <article
              key={item.id}
              className="rounded-lg border border-amber-900/20 bg-amber-50/70 p-4 text-stone-900"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-semibold">{pick(item.degree)}</h3>
                <span className="font-mono text-xs text-amber-900/80">{pick(item.period)}</span>
              </div>
              <p className="text-sm font-medium text-stone-700">
                {item.institution} · {item.location}
              </p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-stone-700">
                {item.highlights[locale].map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {experience.map((item) => (
            <article
              key={item.id}
              className="rounded-lg border border-amber-900/20 bg-amber-50/70 p-4 text-stone-900"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-semibold">{pick(item.role)}</h3>
                <span className="font-mono text-xs text-amber-900/80">{pick(item.period)}</span>
              </div>
              <p className="text-sm font-medium text-stone-700">
                {item.company} · {pick(item.location)}
              </p>
              <p className="mt-2 text-sm text-stone-700">{pick(item.summary)}</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-stone-700">
                {item.achievements[locale].map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {item.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded bg-stone-900 px-2 py-0.5 font-mono text-[11px] text-amber-200"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
