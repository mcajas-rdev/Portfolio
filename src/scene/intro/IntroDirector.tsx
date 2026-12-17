import type { RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { playSfx } from '@/audio/sfx';
import { INTRO_TIMING, STEP_CUES, type IntroClock } from '@/scene/intro/introTimeline';
import { usePortfolioStore } from '@/store/usePortfolioStore';

interface IntroDirectorProps {
  clock: RefObject<IntroClock>;
}

/** Each tread plays the creak at its own rate (×0.94 → ×1.06 → ×0.99), so no two sound alike. */
const CREAK_VARIATION = [-0.75, 0.75, -0.125] as const;

/** Runs before the camera / player callbacks so they read this frame's clock. */
const DIRECTOR_PRIORITY = -1;

/**
 * Owns the intro clock: advances the phase-local time, fires the audio/cord cues and moves the
 * store to the next phase only at phase boundaries (discrete events, never per-frame state).
 * A skip (store jumps to `ready`) is picked up on the next frame and stops the timeline.
 */
export function IntroDirector({ clock }: IntroDirectorProps) {
  useFrame((_, delta) => {
    const intro = clock.current;
    const store = usePortfolioStore.getState();
    if (store.introPhase !== intro.phase) {
      intro.phase = store.introPhase;
      intro.time = 0;
    }
    const phase = intro.phase;
    if (phase === 'dark' || phase === 'ready') return;

    const previous = intro.time;
    const now = previous + Math.min(delta, 0.05);
    const crossed = (cue: number) => previous < cue && cue <= now;

    if (phase === 'entering') {
      STEP_CUES.forEach((cue, i) => {
        if (crossed(cue)) playSfx('stairCreak', CREAK_VARIATION[i % CREAK_VARIATION.length]);
      });
    } else if (phase === 'pulling' && crossed(INTRO_TIMING.cordPullAt)) {
      store.pullBulbCord(true);
    }

    const duration = INTRO_TIMING[phase];
    if (now < duration) {
      intro.time = now;
      return;
    }
    store.advanceIntroPhase(phase);
    // Carry the overflow into the next phase so the camera never stalls on a boundary frame
    intro.phase = usePortfolioStore.getState().introPhase;
    intro.time = intro.phase === phase ? duration : now - duration;
  }, DIRECTOR_PRIORITY);

  return null;
}
