import { FileDown } from 'lucide-react';
import { EducationEntry, ExperienceEntry } from '@/components/boxes/papers/PaperEntries';
import { education, experience, profile } from '@/data';
import { useI18n } from '@/i18n/useI18n';

interface PapersViewProps {
  kind: 'education' | 'experience';
}

/** Folder tab numbering matches the crates in the attic. */
const FOLDER_NUMBER: Record<PapersViewProps['kind'], string> = { education: '01', experience: '02' };

/**
 * Boxes 1 & 2: a dossier sheet pulled out of the crate — a manila folder tab, two sheets peeking
 * underneath, and a sober, recruiter-first layout (dates in a mono column, content in Inter) with
 * a one-click CV download in the footer.
 */
export function PapersView({ kind }: PapersViewProps) {
  const { locale, t } = useI18n();
  const title = t.classic.sections[kind];
  const records = kind === 'education' ? education.length : experience.length;

  return (
    <div className="paper-stack relative pt-7 pb-3">
      <p className="paper-tab absolute top-0 left-4 rounded-t-md px-3 pt-1.5 pb-2 font-pixel text-[10px] text-amber-950 sm:left-6">
        {FOLDER_NUMBER[kind]} · {title}
      </p>

      <article className="paper-sheet relative rounded-md px-5 pt-6 pb-5 text-stone-900 sm:px-8 sm:pt-7 sm:pb-6">
        <header className="flex items-start justify-between gap-4 border-b border-dashed border-stone-400/70 pb-4 pr-16 sm:pr-20">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-stone-950">{title}</h2>
            <p className="mt-0.5 text-sm text-stone-600">
              {kind === 'education' ? t.boxes.educationSubtitle : t.boxes.experienceSubtitle}
            </p>
          </div>
        </header>

        <span aria-hidden="true" className="paper-stamp absolute top-14 right-5 font-pixel text-[9px] sm:right-8">
          {t.papers.stamp} {FOLDER_NUMBER[kind]}-{String(records).padStart(2, '0')}
        </span>

        <ol className="mt-5 divide-y divide-dashed divide-stone-300">
          {kind === 'education'
            ? education.map((item) => <EducationEntry key={item.id} item={item} />)
            : experience.map((item) => <ExperienceEntry key={item.id} item={item} />)}
        </ol>

        <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-stone-400/70 pt-4">
          <p className="text-xs text-stone-600">{t.papers.cvHint}</p>
          <a
            href={profile.links.cv[locale]}
            download
            className="paper-cta inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium"
          >
            <FileDown className="h-4 w-4" aria-hidden="true" />
            {t.papers.downloadCv}
          </a>
        </footer>
      </article>
    </div>
  );
}
