import { ExternalLink, Github } from 'lucide-react';
import { holoTabId } from '@/components/boxes/crt/crtIds';
import { useI18n } from '@/i18n/useI18n';
import type { ProjectItem } from '@/types/portfolio';

interface ProjectInspectorProps {
  project: ProjectItem;
  panelId: string;
}

/**
 * Recruiter-first readout of the selected hologram: big phosphor title, plain-language description,
 * stack chips and the two direct actions (code, live demo) without any extra click.
 */
export function ProjectInspector({ project, panelId }: ProjectInspectorProps) {
  const { t, pick } = useI18n();

  return (
    <div
      id={panelId}
      role="tabpanel"
      aria-labelledby={holoTabId(project.id)}
      className="relative border-t border-phosphor/15 px-4 pt-4 pb-5 sm:px-7 sm:pb-6"
    >
      {/* Re-keyed per project so the readout re-types itself when the selection changes */}
      <div key={project.id} className="crt-readout">
        <h3 className="font-crt text-[2rem] leading-none text-phosphor [text-shadow:0_0_12px_rgb(141_255_207/0.45)] sm:text-[2.4rem]">
          {project.name}
        </h3>
        <p className="mt-1.5 font-crt text-xl leading-snug text-holo/90">{pick(project.tagline)}</p>
        <p className="mt-3 max-w-[64ch] text-[15px] leading-relaxed text-[#d4efe4]">{pick(project.description)}</p>

        <ul aria-label={t.crt.stackLabel} className="mt-4 flex flex-wrap gap-1.5">
          {project.stack.map((tech) => (
            <li
              key={tech}
              className="rounded-sm border border-phosphor/25 bg-phosphor/[0.07] px-2 py-0.5 font-crt text-lg leading-tight text-phosphor/90"
            >
              {tech}
            </li>
          ))}
        </ul>

        {(project.repoUrl || project.liveUrl) && (
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            {project.repoUrl && (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="crt-cta crt-cta--primary inline-flex items-center justify-center gap-2 rounded px-4 py-2.5 font-crt text-xl leading-none"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                {t.crt.openRepo}
              </a>
            )}
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="crt-cta inline-flex items-center justify-center gap-2 rounded px-4 py-2.5 font-crt text-xl leading-none"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                {t.crt.openDemo}
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
