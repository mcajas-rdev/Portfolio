import { useEffect } from 'react';
import { playSfx, preloadAtticAudio, preloadIntroAudio, unlockAudio } from '@/audio/sfx';
import { useI18n } from '@/i18n/useI18n';
import { usePortfolioStore } from '@/store/usePortfolioStore';

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Entry screen over the moonlit attic: logo, "Enter the attic", the retro sound switch (off by
 * default, but one click away so the very first trapdoor thud can be heard) and the Classic Mode exit.
 */
export function IntroEntryScreen() {
  const { t } = useI18n();
  const soundEnabled = usePortfolioStore((s) => s.soundEnabled);
  const toggleSound = usePortfolioStore((s) => s.toggleSound);
  const startIntro = usePortfolioStore((s) => s.startIntro);
  const skipIntro = usePortfolioStore((s) => s.skipIntro);
  const setMode = usePortfolioStore((s) => s.setMode);

  const handleEnter = () => {
    // This click is the user gesture that lets Web Audio start
    unlockAudio();
    if (soundEnabled) preloadAtticAudio();
    if (prefersReducedMotion()) {
      playSfx('lightSwitch');
      skipIntro();
      return;
    }
    // Sound already on: make sure the wood samples are (being) decoded before the first tread
    if (soundEnabled) preloadIntroAudio();
    startIntro();
  };

  const handleSoundToggle = () => {
    if (!soundEnabled) {
      unlockAudio();
      // Muted / Classic visits never download public/audio/: fetch only once sound is switched on
      preloadIntroAudio();
      preloadAtticAudio();
    }
    toggleSound();
  };

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-5 bg-[radial-gradient(ellipse_at_center,rgba(12,10,9,0.35)_0%,rgba(12,10,9,0.72)_55%,rgba(12,10,9,0.92)_100%)] px-6 text-center">
      <img
        src="/brand/logo.jpeg"
        alt="Mario Cajas DEV Logo"
        className="pixelated h-24 w-24 rounded-xl border-2 border-amber-400/70 shadow-2xl sm:h-28 sm:w-28"
      />

      <button
        type="button"
        autoFocus
        onClick={handleEnter}
        className="cursor-pointer rounded-lg border-2 border-amber-400 bg-amber-400/20 px-7 py-3 font-pixel text-sm text-amber-100 shadow-lg transition hover:scale-105 hover:bg-amber-400/30 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
      >
        {t.intro.enterAttic}
      </button>

      <button
        type="button"
        role="switch"
        aria-checked={soundEnabled}
        onClick={handleSoundToggle}
        className="group flex cursor-pointer items-center gap-3 rounded-lg border border-stone-700/80 bg-stone-950/70 px-3 py-2 text-left transition hover:border-stone-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
      >
        <span
          aria-hidden="true"
          className={`relative h-5 w-9 shrink-0 rounded-sm border-2 transition-colors ${
            soundEnabled ? 'border-amber-300 bg-amber-400/40' : 'border-stone-500 bg-stone-800'
          }`}
        >
          <span
            className={`absolute top-0.5 h-3 w-3 rounded-[2px] transition-all ${
              soundEnabled ? 'left-[18px] bg-amber-200' : 'left-0.5 bg-stone-400'
            }`}
          />
        </span>
        <span className="leading-tight">
          <span className="block font-pixel text-[10px] text-stone-100">
            {t.intro.retroSound}{' '}
            <span className={soundEnabled ? 'text-amber-300' : 'text-stone-400'}>
              {soundEnabled ? t.intro.soundStateOn : t.intro.soundStateOff}
            </span>
          </span>
          <span className="block font-mono text-[11px] text-stone-400">{t.intro.soundHint}</span>
        </span>
      </button>

      <button
        type="button"
        onClick={() => setMode('classic')}
        className="cursor-pointer text-xs text-stone-300 underline underline-offset-4 transition hover:text-white"
      >
        {t.intro.skipToClassic}
      </button>
    </div>
  );
}

/** Discreet corner button (plus Escape / Space) that ends the cinematic at any point. */
export function SkipIntroButton() {
  const { t } = useI18n();
  const skipIntro = usePortfolioStore((s) => s.skipIntro);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Escape' && event.code !== 'Space') return;
      // Consumed here so the player does not also jump on the same Space press
      event.preventDefault();
      skipIntro();
    };
    // Capture phase: runs before the player's (bubble) key handler, which ignores prevented events
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [skipIntro]);

  return (
    <button
      type="button"
      onClick={skipIntro}
      className="absolute right-3 bottom-4 z-20 cursor-pointer rounded border border-stone-700/80 bg-stone-950/70 px-3 py-1.5 font-pixel text-[10px] text-stone-300 backdrop-blur-sm transition hover:border-stone-500 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-300 sm:right-5"
    >
      {t.intro.skipIntro}
    </button>
  );
}
