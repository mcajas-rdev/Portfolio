import { profile } from '@/data';
import { CopyEmailButton } from '@/components/CopyEmailButton';
import { ClassicFallbackNotice } from '@/components/classic/ClassicFallbackNotice';
import { ClassicHero } from '@/components/classic/ClassicHero';
import { EducationSection, ExperienceSection, HobbiesSection, ProjectsSection } from '@/components/classic/ClassicSections';
import { CLASSIC_ORDER, sectionAnchor } from '@/components/classic/classicNav';
import { CONTACT_EMAIL } from '@/hooks/useCopyEmail';
import { useI18n } from '@/i18n/useI18n';

/**
 * Instant, zero-3D portfolio consuming the exact same single source of truth data.
 * Must never import three / @react-three (the 3D attic stays behind React.lazy).
 */
export function ClassicPortfolio() {
  const { locale, t } = useI18n();

  return (
    <main className="mx-auto max-w-4xl space-y-14 px-5 pt-28 pb-16 sm:pt-24 text-stone-100">
      <ClassicFallbackNotice />
      <ClassicHero />

      <nav aria-label={t.classic.indexLabel} className="-mt-6">
        <p className="mb-3 font-pixel text-[10px] tracking-widest text-stone-500 uppercase">{t.classic.indexLabel}</p>
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CLASSIC_ORDER.map((id) => (
            <li key={id}>
              <a
                href={`#${sectionAnchor(id)}`}
                className="flex h-full items-center gap-2.5 rounded-md border border-stone-800 bg-stone-900/40 px-3 py-2.5 text-sm text-stone-200 transition hover:border-amber-400/60 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
              >
                <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 bg-amber-400" />
                <span className="leading-snug">{t.classic.sections[id]}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <ExperienceSection />
      <EducationSection />
      <ProjectsSection />
      <HobbiesSection />

      <footer className="space-y-3 border-t border-stone-800 pt-8">
        <h2 className="text-lg font-semibold text-white">{t.classic.contactTitle}</h2>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-stone-400">
          <a href={profile.links.email} className="text-amber-200 underline underline-offset-4 hover:text-amber-100">
            {CONTACT_EMAIL}
          </a>
          <CopyEmailButton
            label={t.contact.copy}
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-stone-700 px-1.5 py-0.5 font-mono text-[11px] text-stone-300 transition hover:border-stone-500 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
            copiedClassName="border-emerald-500/60! text-emerald-300!"
          />
          <span aria-hidden="true">·</span>
          <a href={profile.links.cv[locale]} download className="text-amber-200 underline underline-offset-4 hover:text-amber-100">
            {t.papers.downloadCv}
          </a>
        </p>
        <p className="font-mono text-[11px] text-stone-500">{t.classic.footerNote}</p>
      </footer>
    </main>
  );
}
