import { FileDown, Github, Globe, Lightbulb, Linkedin, Mail, Music, Music2, Volume2, VolumeX } from 'lucide-react';
import { switchMusic } from '@/audio/musicControls';
import { playBoxOpenSfx, playSfx, preloadAtticAudio, preloadIntroAudio, unlockAudio } from '@/audio/sfx';
import { profile } from '@/data';
import { useI18n } from '@/i18n/useI18n';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import type { BoxId } from '@/types/portfolio';
import { isWebGLAvailable } from '@/utils/webgl';

const BOX_ORDER: BoxId[] = ['education', 'experience', 'projects', 'hobbies'];
const HUD_PAPER_CREASE_DELAY_MS = 120;

export function RetroHud() {
  const { locale, toggleLocale, t } = useI18n();
  const mode = usePortfolioStore((s) => s.mode);
  const activeBox = usePortfolioStore((s) => s.activeBox);
  const soundEnabled = usePortfolioStore((s) => s.soundEnabled);
  const musicPlaying = usePortfolioStore((s) => s.soundEnabled && s.musicEnabled);
  const lightOn = usePortfolioStore((s) => s.lightOn);
  // The intro tugs the cord itself: the HUD switch stays locked until the attic is ready
  const introReady = usePortfolioStore((s) => s.introPhase === 'ready');
  const toggleMode = usePortfolioStore((s) => s.toggleMode);
  const toggleSound = usePortfolioStore((s) => s.toggleSound);
  const toggleLight = usePortfolioStore((s) => s.toggleLight);
  const openBox = usePortfolioStore((s) => s.openBox);
  const skipIntro = usePortfolioStore((s) => s.skipIntro);

  // Without WebGL the 3D attic can't run: no "back to the attic" button that would do nothing (cached probe)
  const canShowToggle = mode === 'game' || isWebGLAvailable();

  const handleBoxJump = (boxId: BoxId) => {
    // A quick jump always completes the intro cleanly (lit attic, controls unlocked)
    skipIntro();
    // No lid choreography here: the papers crease follows the chest creak a little sooner
    playBoxOpenSfx(boxId, HUD_PAPER_CREASE_DELAY_MS);
    openBox(boxId);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-stone-800/90 bg-stone-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-5">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <img
            src={profile.avatarUrl}
            alt={profile.name}
            className="pixelated h-8 w-8 rounded border border-amber-400/60"
          />
          <div className="leading-tight">
            <p className="font-pixel text-xs text-amber-300">{profile.shortName}</p>
            <p className="font-mono text-[10px] text-stone-400">{profile.role[locale]}</p>
          </div>
        </div>

        {/* Quick box navigation (visible in 3D game mode) */}
        {mode === 'game' && (
          <nav aria-label="Quick box navigation" className="hidden items-center gap-1 lg:flex">
            {BOX_ORDER.map((boxId) => (
              <button
                key={boxId}
                type="button"
                onClick={() => handleBoxJump(boxId)}
                className={`cursor-pointer rounded border px-2.5 py-1 font-pixel text-[10px] transition ${
                  activeBox === boxId
                    ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                    : 'border-stone-800 bg-stone-900/70 text-stone-300 hover:border-stone-600 hover:text-white'
                }`}
              >
                {t.hud.boxes[boxId]}
              </button>
            ))}
          </nav>
        )}

        {/* Direct contact + controls */}
        <div className="flex items-center gap-1.5">
          <a
            href={profile.links.github}
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
            className="rounded border border-stone-800 p-1.5 text-stone-300 transition hover:border-stone-600 hover:text-white"
          >
            <Github className="h-3.5 w-3.5" />
          </a>
          <a
            href={profile.links.linkedin}
            target="_blank"
            rel="noreferrer"
            aria-label="LinkedIn"
            className="rounded border border-stone-800 p-1.5 text-stone-300 transition hover:border-stone-600 hover:text-white"
          >
            <Linkedin className="h-3.5 w-3.5" />
          </a>
          <a
            href={profile.links.email}
            aria-label="Email"
            className="rounded border border-stone-800 p-1.5 text-stone-300 transition hover:border-stone-600 hover:text-white"
          >
            <Mail className="h-3.5 w-3.5" />
          </a>
          <a
            href={profile.links.cv[locale]}
            download
            className="hidden items-center gap-1 rounded border border-emerald-500/50 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-medium text-emerald-300 transition hover:bg-emerald-500/20 sm:inline-flex"
          >
            <FileDown className="h-3.5 w-3.5" />
            {t.hud.downloadCv}
          </a>

          <button
            type="button"
            onClick={toggleLocale}
            title="ES / EN"
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-stone-800 px-2 py-1 font-mono text-[11px] text-stone-300 transition hover:border-stone-600 hover:text-white"
          >
            <Globe className="h-3.5 w-3.5" />
            {locale.toUpperCase()}
          </button>

          {mode === 'game' && (
            <>
              <button
                type="button"
                onClick={() => {
                  toggleLight();
                  playSfx('lightSwitch');
                }}
                disabled={!introReady}
                title={introReady ? t.hud.lightToggle : t.hud.lightLocked}
                aria-label={introReady ? t.hud.lightToggle : t.hud.lightLocked}
                className={`rounded border p-1.5 transition enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
                  lightOn
                    ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                    : 'border-stone-800 text-stone-400 enabled:hover:text-white'
                }`}
              >
                <Lightbulb className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!soundEnabled) {
                    unlockAudio();
                    // 3D attic only (never in Classic): its Foley, plus the wood samples if the intro is ahead
                    const { mode, introPhase } = usePortfolioStore.getState();
                    if (mode === 'game') preloadAtticAudio();
                    if (mode === 'game' && introPhase !== 'ready') preloadIntroAudio();
                  }
                  toggleSound();
                }}
                title={soundEnabled ? t.hud.soundOn : t.hud.soundOff}
                aria-label={soundEnabled ? t.hud.soundOn : t.hud.soundOff}
                className="cursor-pointer rounded border border-stone-800 p-1.5 text-stone-300 transition hover:border-stone-600 hover:text-white"
              >
                {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => switchMusic('hud')}
                title={musicPlaying ? t.hud.musicPause : t.hud.musicPlay}
                aria-label={musicPlaying ? t.hud.musicPause : t.hud.musicPlay}
                className={`cursor-pointer rounded border p-1.5 transition ${
                  musicPlaying
                    ? 'border-emerald-400/60 bg-emerald-400/15 text-emerald-300'
                    : 'border-stone-800 text-stone-500 hover:border-stone-600 hover:text-white'
                }`}
              >
                {musicPlaying ? <Music2 className="h-3.5 w-3.5" /> : <Music className="h-3.5 w-3.5" />}
              </button>
            </>
          )}

          {canShowToggle && (
            <button
              type="button"
              onClick={toggleMode}
              className="cursor-pointer rounded border border-amber-400/60 bg-amber-400/15 px-2.5 py-1 font-pixel text-[10px] text-amber-200 transition hover:bg-amber-400/25"
            >
              {mode === 'game' ? t.hud.classicMode : t.hud.gameMode}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
