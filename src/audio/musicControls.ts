import { playSfx, preloadAtticAudio, unlockAudio } from '@/audio/sfx';
import { usePortfolioStore } from '@/store/usePortfolioStore';

/**
 * Music switch shared by the 3D radio and the HUD button (always a user gesture):
 * unlocks audio, fetches the attic Foley, flips the music and plays the cassette key click
 * (+1 brighter "play", -1 drier "stop"). With all sound muted it switches sound and music on.
 */
export function switchMusic(source: 'radio' | 'hud'): void {
  unlockAudio();
  preloadAtticAudio();
  const store = usePortfolioStore.getState();
  if (source === 'radio') store.pressRadio();
  else store.toggleMusic();
  playSfx('cassette', usePortfolioStore.getState().musicEnabled ? 1 : -1);
}
