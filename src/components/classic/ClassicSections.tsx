import { ExternalLink, Github } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { HoloEmblem } from '@/components/boxes/crt/HoloEmblem';
import { HobbyArtwork } from '@/components/boxes/rpg/HobbyArtwork';
import { education, experience, hobbies, projects } from '@/data';
import { useI18n } from '@/i18n/useI18n';
import { sectionAnchor } from '@/components/classic/classicNav';
import type { BoxId, HobbyAttributes, ProjectItem } from '@/types/portfolio';

function StackChips({ stack }: { stack: string[] }) {
  if (stack.length === 0) return null;
  return (
    <ul aria-label="Stack" className="flex flex-wrap gap-1.5">
      {stack.map((tech) => (
        <li
          key={tech}
          className="rounded border border-stone-700 bg-stone-950 px-2 py-0.5 font-mono text-[11px] text-stone-300"
        >
          {tech}
        </li>
      ))}
    </ul>
  );
}

function ClassicSection({ id, children }: { id: BoxId; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <section id={sectionAnchor(id)} aria-labelledby={`${sectionAnchor(id)}-title`} className="scroll-mt-24 space-y-5">
      <h2 id={`${sectionAnchor(id)}-title`} className="flex items-center gap-3 border-b border-stone-800 pb-3">
        <span aria-hidden="true" className="h-2 w-2 shrink-0 translate-y-[-2px] bg-amber-400" />
        <span className="text-xl font-semibold tracking-tight text-white">{t.classic.sections[id]}</span>
      </h2>
      {children}
    </section>
  );
}

/** Period column + content column, collapsing to a single column on phones. */
function TimelineRow({ period, children }: { period: string; children: ReactNode }) {
  return (
    <li className="grid gap-1 sm:grid-cols-[9rem_1fr] sm:gap-6">
      <p className="font-mono text-xs leading-6 text-stone-400">{period}</p>
      <div className="min-w-0 space-y-2">{children}</div>
    </li>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="classic-bullets space-y-1 text-sm leading-relaxed text-stone-400">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function ExperienceSection() {
  const { locale, pick } = useI18n();
  return (
    <ClassicSection id="experience">
      <ol className="space-y-8">
        {experience.map((item) => (
          <TimelineRow key={item.id} period={pick(item.period)}>
            <h3 className="text-base font-semibold text-white">{pick(item.role)}</h3>
            <p className="text-sm text-amber-200/90">
              {item.company} · {pick(item.location)}
            </p>
            <p className="text-sm leading-relaxed text-stone-300">{pick(item.summary)}</p>
            <Bullets items={item.achievements[locale]} />
            <StackChips stack={item.stack} />
          </TimelineRow>
        ))}
      </ol>
    </ClassicSection>
  );
}

export function EducationSection() {
  const { locale, pick } = useI18n();
  return (
    <ClassicSection id="education">
      <ol className="space-y-8">
        {education.map((item) => (
          <TimelineRow key={item.id} period={pick(item.period)}>
            <h3 className="text-base font-semibold text-white">{pick(item.degree)}</h3>
            <p className="text-sm text-amber-200/90">
              {item.institution} · {item.location}
            </p>
            <Bullets items={item.highlights[locale]} />
          </TimelineRow>
        ))}
      </ol>
    </ClassicSection>
  );
}

/** Dark tinted square shared by the pixel artwork marks: the accent shows as a hairline and a faint wash. */
const MARK_FRAME = 'grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-md border sm:h-14 sm:w-14';

function markFrameStyle(accent: string): CSSProperties {
  return {
    borderColor: `color-mix(in srgb, ${accent} 45%, transparent)`,
    backgroundColor: `color-mix(in srgb, ${accent} 8%, #0c0a09)`,
  };
}

/**
 * The same identity each project shows in the Box 3 CRT, as flat DOM (no three): the real logo on a
 * light plate, the attic's own pixel logo, or the SVG pixel-art emblem. Every mark is 48 / 56 px tall.
 */
function ProjectMark({ project }: { project: ProjectItem }) {
  const { t } = useI18n();
  const alt = t.crt.logoAlt.replace('{name}', project.name);

  if (project.logoUrl) {
    return (
      // Navy artwork on transparency: a light plate keeps it legible on the dark page
      <span className="flex h-12 shrink-0 items-center rounded-md bg-stone-100 px-2 sm:h-14">
        <img
          src={project.logoUrl}
          alt={alt}
          width={320}
          height={267}
          loading="lazy"
          className="block h-9 w-auto sm:h-11"
        />
      </span>
    );
  }

  if (project.hologram?.mode === 'pixel-framed') {
    return (
      <span className={MARK_FRAME} style={markFrameStyle(project.accentColor)}>
        <img
          src={project.hologram.src}
          alt={alt}
          width={56}
          height={56}
          loading="lazy"
          className="pixelated block h-full w-full object-cover"
        />
      </span>
    );
  }

  if (project.emblem) {
    return (
      <span
        role="img"
        aria-label={alt}
        className={`${MARK_FRAME} p-1.5`}
        style={{ ...markFrameStyle(project.accentColor), '--holo': project.accentColor } as CSSProperties}
      >
        <HoloEmblem emblem={project.emblem} fallbackLabel={project.iconLabel} />
      </span>
    );
  }

  return null;
}

export function ProjectsSection() {
  const { locale, t, pick } = useI18n();
  return (
    <ClassicSection id="projects">
      <ul className="space-y-4">
        {projects.map((project) => (
          <li
            key={project.id}
            className="space-y-3 rounded-lg border border-stone-800 border-l-4 bg-stone-900/50 p-5 sm:p-6"
            style={{ borderLeftColor: project.accentColor }}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 space-y-1.5">
                <h3 className="text-lg font-semibold text-white">{project.name}</h3>
                {project.status && (
                  <p className="inline-flex items-center gap-1.5 rounded-full border border-stone-700 bg-stone-950 px-2.5 py-0.5 text-xs text-stone-300">
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: project.accentColor }} />
                    <span className="sr-only">{t.crt.statusLabel}: </span>
                    {pick(project.status)}
                  </p>
                )}
              </div>
              <ProjectMark project={project} />
            </div>
            <p className="text-sm font-medium text-stone-200">{pick(project.tagline)}</p>
            <p className="max-w-[70ch] text-sm leading-relaxed text-stone-400">{pick(project.description)}</p>
            {project.highlights && (
              <div className="max-w-[75ch]">
                <Bullets items={project.highlights[locale]} />
              </div>
            )}
            <StackChips stack={project.stack} />
            {(project.repoUrl || project.liveUrl) && (
              <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
                {project.repoUrl && (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-xs text-emerald-300 hover:underline"
                  >
                    <Github aria-hidden="true" className="h-3.5 w-3.5" />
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
                    <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                    {t.boxes.viewDemo}
                  </a>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </ClassicSection>
  );
}

const ATTRIBUTE_KEYS: readonly (keyof HobbyAttributes)[] = ['category', 'ritual', 'effect'];

function HobbyAttributeList({ attributes }: { attributes: HobbyAttributes }) {
  const { t, pick } = useI18n();
  return (
    <dl aria-label={t.rpg.attributesLabel} className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 pt-1 text-xs">
      {ATTRIBUTE_KEYS.map((key) => (
        <div key={key} className="contents">
          <dt className="font-mono text-stone-500">{t.rpg.attributes[key]}</dt>
          <dd className="text-stone-300">{pick(attributes[key])}</dd>
        </div>
      ))}
    </dl>
  );
}

export function HobbiesSection() {
  const { pick } = useI18n();
  return (
    <ClassicSection id="hobbies">
      <ul className="grid gap-4 sm:grid-cols-2">
        {hobbies.map((hobby) => (
          <li key={hobby.id} className="flex gap-4 rounded-lg border border-stone-800 bg-stone-900/50 p-4">
            <div
              className="grid h-16 w-16 shrink-0 place-items-center rounded-md border border-stone-700 bg-stone-950"
              style={{ boxShadow: `inset 0 -3px 0 ${hobby.accentColor}` }}
            >
              <HobbyArtwork model={hobby.voxelModelId} className="h-12 w-12" />
            </div>
            <div className="min-w-0 space-y-1.5">
              <h3 className="text-sm font-semibold text-white">{pick(hobby.title)}</h3>
              <p className="font-mono text-[11px] text-stone-400">{pick(hobby.subtitle)}</p>
              <p className="text-sm leading-relaxed text-stone-300">{pick(hobby.description)}</p>
              {hobby.attributes && <HobbyAttributeList attributes={hobby.attributes} />}
            </div>
          </li>
        ))}
      </ul>
    </ClassicSection>
  );
}
