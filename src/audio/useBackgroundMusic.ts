import { useEffect, useRef, useSyncExternalStore } from 'react';
import { setBgmActive, setBgmNight } from '@/audio/bgm';
import { usePortfolioStore } from '@/store/usePortfolioStore';

function subscribeVisibility(onChange: () => void): () => void {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
}
const isPageVisible = () => document.visibilityState === 'visible';

/**
 * Drives the ambient music from app state (mounted by the 3D attic only):
 * plays while sound is on, the 3D mode is active, the bulb has been lit (intro `transition` or
 * `ready`, so the stairs and the hatch stay clear) and the tab is visible. Lights off → night tone.
 * Unmounting (Classic Mode, WebGL fallback) fades the music out and tears the audio graph down.
 *
 * Once the attic is ready, music switched by hand (radio / HUD) gets cassette-deck timing: a short
 * breath before the waltz fades in, so the key click rings alone, and a quick fade on stop.
 */
const MANUAL_START_DELAY = 0.18;
const MANUAL_FADE_OUT = 0.18;

export function useBackgroundMusic(): void {
  const soundEnabled = usePortfolioStore((s) => s.soundEnabled);
  const musicEnabled = usePortfolioStore((s) => s.musicEnabled);
  const introReady = usePortfolioStore((s) => s.introPhase === 'ready');
  const isGame = usePortfolioStore((s) => s.mode === 'game');
  const atticLit = usePortfolioStore((s) => s.introPhase === 'transition' || s.introPhase === 'ready');
  const night = usePortfolioStore((s) => s.introPhase === 'ready' && !s.lightOn);
  const visible = useSyncExternalStore(subscribeVisibility, isPageVisible, () => true);
  const active = soundEnabled && musicEnabled && isGame && atticLit && visible;
  // Inside the ready attic with sound on, a change of `active` can only come from the music switch
  const manualSwitch = introReady && soundEnabled && visible && isGame;
  const appliedActive = useRef<boolean | null>(null);

  // Declared before the activity effect so a fresh graph starts with the right tone
  useEffect(() => setBgmNight(night), [night]);
  useEffect(() => {
    // Only real on/off changes: `manualSwitch` flipping alone (e.g. the intro ending) must not re-fade
    if (appliedActive.current === active) return;
    appliedActive.current = active;
    if (!manualSwitch) {
      setBgmActive(active);
      return;
    }
    setBgmActive(active, active ? { startDelay: MANUAL_START_DELAY } : { fadeOut: MANUAL_FADE_OUT });
  }, [active, manualSwitch]);
  useEffect(() => () => setBgmActive(false), []);
}
