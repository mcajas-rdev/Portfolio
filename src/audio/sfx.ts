import { usePortfolioStore } from '@/store/usePortfolioStore';

export type SfxName =
  | 'lightSwitch'
  | 'step'
  | 'jump'
  | 'boxOpen'
  | 'crtPower'
  | 'blip'
  | 'trapdoor'
  | 'stairCreak';

let audioCtx: AudioContext | null = null;

/**
 * The single AudioContext shared by SFX and the background music (bgm.ts): created lazily and
 * resumed when suspended (autoplay policies only allow that after a user gesture).
 */
export function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

/**
 * Creates/resumes the AudioContext. Call it from a user gesture (e.g. the "Enter the attic" click
 * or the sound switch) so browsers with autoplay policies allow the very first intro sounds.
 */
export function unlockAudio(): void {
  getSharedAudioContext();
}

/** Disconnects every node of a one-shot voice once its source has finished. */
function releaseOnEnd(source: AudioScheduledSourceNode, nodes: readonly AudioNode[]): void {
  source.onended = () => {
    source.disconnect();
    for (const node of nodes) node.disconnect();
  };
}

// ---------------------------------------------------------------------------
// Intro wood samples (two CC0 micro-recordings in public/audio/, loaded lazily)
// ---------------------------------------------------------------------------

type IntroSample = 'stairCreak' | 'trapdoor';

interface SampleWindow {
  url: string;
  /** Start inside the decoded file (s): the measured onset, so the sound lands on the exact frame. */
  offset: number;
  /** Played length in file time (s). */
  duration: number;
  fadeOut: number;
  gain: number;
}

/**
 * Windows measured on the decoded files:
 * - stair-creak.mp3 (1.44 s): faint clicks, then the creak's main transient at 0.317 s and a clean
 *   creak until ≈ 0.56 s; the louder second "crack" (0.63 s +) is left out so treads never overlap.
 * - trapdoor-slam.mp3 (1.70 s): 242 ms of leading silence, impact at 0.247 s, tail gone by ≈ 1.17 s.
 */
const INTRO_SAMPLES: Record<IntroSample, SampleWindow> = {
  stairCreak: { url: '/audio/stair-creak.mp3', offset: 0.31, duration: 0.25, fadeOut: 0.06, gain: 0.6 },
  trapdoor: { url: '/audio/trapdoor-slam.mp3', offset: 0.24, duration: 0.93, fadeOut: 0.25, gain: 0.5 },
};
const FADE_IN = 0.004;

const sampleBuffers = new Map<IntroSample, AudioBuffer>();
let samplesLoading: Promise<void> | null = null;

/**
 * Downloads and decodes the intro wood samples once (cached AudioBuffers in the shared context).
 * Only called when the visitor turns sound on (entry switch, or "Enter" with sound already on):
 * Classic Mode and muted visits never download a byte of public/audio/. Failures stay silent and
 * the next call retries.
 */
export function preloadIntroAudio(): void {
  if (samplesLoading) return;
  const ctx = getSharedAudioContext();
  if (!ctx) return;
  const entries = Object.entries(INTRO_SAMPLES) as [IntroSample, SampleWindow][];
  samplesLoading = Promise.allSettled(
    entries.map(async ([name, { url }]) => {
      if (sampleBuffers.has(name)) return;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
      sampleBuffers.set(name, await ctx.decodeAudioData(await response.arrayBuffer()));
    }),
  ).then((results) => {
    if (results.some((result) => result.status === 'rejected')) samplesLoading = null;
  });
}

/** Plays a measured window of a cached sample; silently does nothing if it is not decoded yet. */
function playSample(ctx: AudioContext, name: IntroSample, rate = 1): void {
  const buffer = sampleBuffers.get(name);
  if (!buffer) return;
  const { offset, duration, fadeOut, gain: level } = INTRO_SAMPLES[name];
  const now = ctx.currentTime;
  const length = duration / rate;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  const gain = ctx.createGain();
  // Tiny fade-in: the window starts mid-waveform, this removes the click
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(level, now + FADE_IN);
  gain.gain.setValueAtTime(level, now + length - fadeOut);
  gain.gain.linearRampToValueAtTime(0, now + length);
  source.connect(gain);
  gain.connect(ctx.destination);
  source.start(now, offset, duration);
  releaseOnEnd(source, [gain]);
}

/**
 * Zero-dependency Web Audio API chiptune synthesizer.
 * Always respects the global soundEnabled flag (muted by default).
 * `variation` (≈ -1…1) only affects `stairCreak`: a slight playback-rate change per tread.
 */
export function playSfx(name: SfxName, variation = 0): void {
  if (!usePortfolioStore.getState().soundEnabled) return;

  const ctx = getSharedAudioContext();
  if (!ctx) return;

  if (name === 'trapdoor') {
    playSample(ctx, 'trapdoor');
    return;
  }
  if (name === 'stairCreak') {
    playSample(ctx, 'stairCreak', 1 + variation * 0.08);
    return;
  }

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  releaseOnEnd(osc, [gain]);

  switch (name) {
    case 'lightSwitch':
      osc.type = 'square';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.06);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
      break;
    case 'jump':
      osc.type = 'square';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(580, now + 0.14);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
      break;
    case 'boxOpen':
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(330, now);
      osc.frequency.setValueAtTime(440, now + 0.07);
      osc.frequency.setValueAtTime(660, now + 0.14);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.start(now);
      osc.stop(now + 0.26);
      break;
    case 'crtPower':
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(1240, now + 0.22);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.24);
      break;
    case 'step':
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.start(now);
      osc.stop(now + 0.04);
      break;
    case 'blip':
      osc.type = 'square';
      osc.frequency.setValueAtTime(640, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
      break;
  }
}
