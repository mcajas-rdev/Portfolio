import { useEffect, useSyncExternalStore } from 'react';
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
 */
export function useBackgroundMusic(): void {
  const soundEnabled = usePortfolioStore((s) => s.soundEnabled);
  const isGame = usePortfolioStore((s) => s.mode === 'game');
  const atticLit = usePortfolioStore((s) => s.introPhase === 'transition' || s.introPhase === 'ready');
  const night = usePortfolioStore((s) => s.introPhase === 'ready' && !s.lightOn);
  const visible = useSyncExternalStore(subscribeVisibility, isPageVisible, () => true);
  const active = soundEnabled && isGame && atticLit && visible;

  // Declared before the activity effect so a fresh graph starts with the right tone
  useEffect(() => setBgmNight(night), [night]);
  useEffect(() => setBgmActive(active), [active]);
  useEffect(() => () => setBgmActive(false), []);
}
