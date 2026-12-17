import { ArrowUpRight, FileDown, Github, Linkedin, Mail, MapPin } from 'lucide-react';
import type { ReactNode } from 'react';
import { CopyEmailButton } from '@/components/CopyEmailButton';
import { profile } from '@/data';
import { CONTACT_EMAIL } from '@/hooks/useCopyEmail';
import { useI18n } from '@/i18n/useI18n';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { isWebGLAvailable } from '@/utils/webgl';

const CONTACT_BASE =
  'inline-flex items-center gap-1.5 border px-3 py-2 font-mono text-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300';
const CONTACT_LINK = `${CONTACT_BASE} rounded-md border-stone-700 bg-stone-900/60 text-stone-200 hover:border-stone-500 hover:text-white`;

function ContactLink({ href, icon, children }: { href: string; icon: ReactNode; children: ReactNode }) {
  const external = href.startsWith('http');
  return (
    <a href={href} className={CONTACT_LINK} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
      {icon}
      {children}
    </a>
  );
}

/** Editorial opener: who, what, where, and every direct way to reach out (CV first). */
export function ClassicHero() {
  const { locale, t, pick } = useI18n();
  const setMode = usePortfolioStore((s) => s.setMode);

  return (
    <header className="grid gap-8 border-b border-stone-800 pb-10 sm:grid-cols-[auto_1fr] sm:items-center">
      <div className="classic-crate w-fit">
        <img
          src={profile.avatarUrl}
          alt=""
          width={112}
          height={112}
          className="pixelated block h-24 w-24 rounded-md sm:h-28 sm:w-28"
        />
      </div>

      <div className="min-w-0 space-y-4">
        <div className="space-y-2">
          <p className="font-pixel text-[10px] tracking-widest text-amber-300/90 uppercase">{pick(profile.role)}</p>
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">{profile.name}</h1>
          <p className="flex items-center gap-1.5 font-mono text-xs text-stone-400">
            <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
            {pick(profile.location)}
          </p>
        </div>
        <p className="max-w-2xl text-base leading-relaxed text-stone-300">{pick(profile.tagline)}</p>

        <nav aria-label={t.classic.contactLabel} className="flex flex-wrap gap-2">
          <a
            href={profile.links.cv[locale]}
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-amber-400 bg-amber-400 px-3 py-2 font-mono text-xs font-semibold text-stone-950 transition hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          >
            <FileDown aria-hidden="true" className="h-3.5 w-3.5" />
            {t.papers.downloadCv}
          </a>
          <ContactLink href={profile.links.github} icon={<Github aria-hidden="true" className="h-3.5 w-3.5" />}>
            GitHub
          </ContactLink>
          <ContactLink href={profile.links.linkedin} icon={<Linkedin aria-hidden="true" className="h-3.5 w-3.5" />}>
            LinkedIn
          </ContactLink>
          {/* mailto for desktop mail clients, plus a one-click copy right next to it */}
          <span className="inline-flex">
            <a
              href={profile.links.email}
              className={`${CONTACT_BASE} rounded-l-md border-stone-700 bg-stone-900/60 text-stone-200 hover:border-stone-500 hover:text-white`}
            >
              <Mail aria-hidden="true" className="h-3.5 w-3.5" />
              {CONTACT_EMAIL}
            </a>
            <CopyEmailButton
              label={t.contact.copy}
              className={`${CONTACT_BASE} -ml-px cursor-pointer rounded-r-md border-stone-700 bg-stone-900 text-amber-200 hover:border-stone-500 hover:text-amber-100`}
              copiedClassName="border-emerald-500/60! text-emerald-300!"
            />
          </span>
        </nav>

        {/* Hidden without WebGL: the 3D attic can't run on this device (cached probe) */}
        {isWebGLAvailable() && (
          <button
            type="button"
            onClick={() => setMode('game')}
            className="group inline-flex cursor-pointer items-center gap-1.5 font-pixel text-[10px] text-amber-200 underline decoration-amber-400/50 underline-offset-4 transition hover:text-amber-100 hover:decoration-amber-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
          >
            {t.classic.backToAttic}
            <ArrowUpRight
              aria-hidden="true"
              className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
            />
          </button>
        )}
      </div>
    </header>
  );
}
