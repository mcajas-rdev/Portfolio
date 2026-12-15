import { ExternalLink, FileDown, Github } from 'lucide-react';
import { education, experience, hobbies, profile, projects } from '@/data';
import { useI18n } from '@/i18n/useI18n';
import { usePortfolioStore } from '@/store/usePortfolioStore';

/**
 * Instant, zero-3D traditional portfolio consuming the exact same single source of truth data.
 */
export function ClassicPortfolio() {
  const { locale, t, pick } = useI18n();
  const setMode = usePortfolioStore((s) => s.setMode);

  return (
    <main className="mx-auto max-w-4xl space-y-14 px-5 pb-20 pt-24 text-stone-100">
      {/* Hero */}
      <section className="flex flex-col items-start gap-6 border-b border-stone-800 pb-10 sm:flex-row sm:items-center">
        <img
          src={profile.avatarUrl}
          alt={profile.name}
          className="pixelated h-24 w-24 rounded-xl border-2 border-amber-400/70 shadow-lg"
        />
        <div className="space-y-2">
          <h1 className="font-pixel text-xl text-amber-300 sm:text-2xl">{profile.name}</h1>
          <p className="font-mono text-sm text-stone-300">
            {pick(profile.role)} · {pick(profile.location)}
          </p>
          <p className="max-w-2xl text-sm leading-relaxed text-stone-400">
            {pick(profile.tagline)}
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <a
              href={profile.links.cv[locale]}
              download
              className="inline-flex items-center gap-1.5 rounded border border-emerald-500/50 bg-emerald-500/15 px-3 py-1.5 font-mono text-xs text-emerald-300 transition hover:bg-emerald-500/25"
            >
              <FileDown className="h-3.5 w-3.5" />
              {t.hud.downloadCv}
            </a>
            <button
              type="button"
              onClick={() => setMode('game')}
              className="cursor-pointer rounded border border-amber-400/50 bg-amber-400/10 px-3 py-1.5 font-pixel text-[10px] text-amber-200 transition hover:bg-amber-400/20"
            >
              {t.classic.backToAttic}
            </button>
          </div>
        </div>
      </section>

      {/* Experience */}
      <section className="space-y-4">
        <h2 className="font-pixel text-sm uppercase tracking-wider text-amber-300">
          {t.classic.sections.experience}
        </h2>
        <div className="space-y-4">
          {experience.map((item) => (
            <article key={item.id} className="rounded-lg border border-stone-800 bg-stone-900/50 p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-semibold text-white">{pick(item.role)}</h3>
                <span className="font-mono text-xs text-stone-400">{pick(item.period)}</span>
              </div>
              <p className="text-sm text-amber-300/90">
                {item.company} · {pick(item.location)}
              </p>
              <p className="mt-2 text-sm text-stone-300">{pick(item.summary)}</p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-stone-400">
                {item.achievements[locale].map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {item.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded border border-stone-700 bg-stone-950 px-2 py-0.5 font-mono text-[11px] text-stone-300"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Education */}
      <section className="space-y-4">
        <h2 className="font-pixel text-sm uppercase tracking-wider text-amber-300">
          {t.classic.sections.education}
        </h2>
        <div className="space-y-4">
          {education.map((item) => (
            <article key={item.id} className="rounded-lg border border-stone-800 bg-stone-900/50 p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-semibold text-white">{pick(item.degree)}</h3>
                <span className="font-mono text-xs text-stone-400">{pick(item.period)}</span>
              </div>
              <p className="text-sm text-stone-300">
                {item.institution} · {item.location}
              </p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-stone-400">
                {item.highlights[locale].map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* Projects */}
      <section className="space-y-4">
        <h2 className="font-pixel text-sm uppercase tracking-wider text-amber-300">
          {t.classic.sections.projects}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {projects.map((project) => (
            <article
              key={project.id}
              className="flex flex-col justify-between rounded-lg border border-stone-800 bg-stone-900/50 p-5"
            >
              <div>
                <h3 className="text-base font-semibold text-white">{project.name}</h3>
                <p className="mt-1 text-xs text-amber-300/90">{pick(project.tagline)}</p>
                <p className="mt-2 text-sm text-stone-400">{pick(project.description)}</p>
              </div>
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {project.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded border border-stone-700 bg-stone-950 px-2 py-0.5 font-mono text-[11px] text-stone-300"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
                <div className="flex gap-3">
                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs text-emerald-300 hover:underline"
                    >
                      <Github className="h-3.5 w-3.5" />
                      {t.boxes.viewRepo}
                    </a>
                  )}
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs text-sky-300 hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {t.boxes.viewDemo}
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Hobbies */}
      <section className="space-y-4">
        <h2 className="font-pixel text-sm uppercase tracking-wider text-amber-300">
          {t.classic.sections.hobbies}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {hobbies.map((hobby) => (
            <article key={hobby.id} className="rounded-lg border border-stone-800 bg-stone-900/50 p-4">
              <h3 className="font-pixel text-xs text-white">{pick(hobby.title)}</h3>
              <p className="mt-1 font-mono text-[11px] text-stone-400">{pick(hobby.subtitle)}</p>
              <p className="mt-2 text-sm text-stone-300">{pick(hobby.description)}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
