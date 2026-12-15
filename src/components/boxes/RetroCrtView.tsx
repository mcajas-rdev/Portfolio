import { useState } from 'react';
import { ExternalLink, Github, Power } from 'lucide-react';
import { playSfx } from '@/audio/sfx';
import { projects } from '@/data';
import { useI18n } from '@/i18n/useI18n';

/**
 * Box 3: Retro-futuristic 80s/90s CRT computer that projects glowing phosphor holograms of Mario's projects.
 */
export function RetroCrtView() {
  const { t, pick } = useI18n();
  const [poweredOn, setPoweredOn] = useState(true);
  const [selectedId, setSelectedId] = useState(projects[0]?.id ?? '');
  const selected = projects.find((p) => p.id === selectedId) ?? projects[0];

  const handleTogglePower = () => {
    playSfx('crtPower');
    setPoweredOn((prev) => !prev);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/30 pb-3">
        <div>
          <p className="font-pixel text-xs text-emerald-300">{t.hud.boxes.projects}</p>
          <p className="font-crt text-lg text-emerald-200/80">{t.boxes.projectsSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={handleTogglePower}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-emerald-400/50 bg-emerald-400/10 px-3 py-1.5 font-pixel text-[10px] text-emerald-300 transition hover:bg-emerald-400/20"
        >
          <Power className="h-3.5 w-3.5" />
          {t.boxes.projectsPowerOn}
        </button>
      </div>

      {!poweredOn ? (
        <div className="flex h-64 items-center justify-center rounded-lg border border-stone-800 bg-black/80 font-crt text-xl text-stone-500">
          CRT STANDBY...
        </div>
      ) : (
        <div className="crt-scanlines space-y-5 rounded-lg border border-emerald-500/40 bg-emerald-950/35 p-4">
          {/* Hologram logo selector */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {projects.map((project) => {
              const active = project.id === selected?.id;
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => {
                    playSfx('blip');
                    setSelectedId(project.id);
                  }}
                  className={`cursor-pointer rounded-md border p-3 text-left transition ${
                    active
                      ? 'border-emerald-300 bg-emerald-400/20 shadow-[0_0_20px_rgba(52,211,153,0.22)]'
                      : 'border-emerald-500/30 bg-stone-950/60 hover:border-emerald-400/60'
                  }`}
                >
                  <span
                    className="inline-block rounded px-2 py-0.5 font-pixel text-[10px] text-stone-950"
                    style={{ backgroundColor: project.accentColor }}
                  >
                    {project.iconLabel}
                  </span>
                  <p className="mt-2 font-pixel text-xs text-emerald-100">{project.name}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-emerald-200/75">
                    {pick(project.tagline)}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active hologram projection detail */}
          {selected && (
            <div className="rounded-md border border-emerald-400/35 bg-stone-950/80 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-pixel text-sm text-emerald-300">{selected.name}</h3>
                  <p className="mt-1 text-sm text-stone-200">{pick(selected.description)}</p>
                </div>
                <div className="flex gap-2">
                  {selected.repoUrl && (
                    <a
                      href={selected.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-emerald-400/50 px-2.5 py-1 font-mono text-xs text-emerald-300 transition hover:bg-emerald-400/15"
                    >
                      <Github className="h-3.5 w-3.5" />
                      {t.boxes.viewRepo}
                    </a>
                  )}
                  {selected.liveUrl && (
                    <a
                      href={selected.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-sky-400/50 px-2.5 py-1 font-mono text-xs text-sky-300 transition hover:bg-sky-400/15"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {t.boxes.viewDemo}
                    </a>
                  )}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {selected.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] text-emerald-200"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
