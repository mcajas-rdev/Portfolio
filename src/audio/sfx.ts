import { usePortfolioStore } from '@/store/usePortfolioStore';
import type { BoxId } from '@/types/portfolio';

export type SfxName =
  | 'lightSwitch'
  | 'step'
  | 'jump'
  | 'boxOpen'
  | 'crtPower'
  | 'blip'
  | 'trapdoor'
  | 'stairCreak'
  | 'cassette'
  | 'paperCrease'
  | 'fanfare';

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
// Real Foley micro-samples (public/audio/), loaded lazily per group
// ---------------------------------------------------------------------------

type SampleName = 'stairCreak' | 'trapdoor' | 'cassette' | 'chestOpen' | 'paperCrease';
type SampleGroup = 'intro' | 'attic';

interface SampleWindow {
  url: string;
  group: SampleGroup;
  /** Start inside the decoded file (s): the measured onset, so the sound lands on the exact frame. */
  offset: number;
  /** Played length in file time (s). */
  duration: number;
  fadeOut: number;
  gain: number;
}

/**
 * Windows measured on the files as Chromium decodes them (`decodeAudioData`):
 * - stair-creak.mp3 (1.44 s): the creak's main transient at 0.317 s, clean until ≈ 0.56 s.
 * - trapdoor-slam.mp3 (1.70 s): 242 ms of leading silence, impact at 0.247 s, tail gone by ≈ 1.17 s.
 * - cassette-click.mp3 (frame-cut to 0.58 s): key press at 0.085 s, transport clack at ≈ 0.375 s.
 * - chest-open.mp3 (frame-cut to 1.22 s): latch at 0.265 s, lid knock 0.455 s, hinge creak 0.67–0.83 s.
 * - paper-crease.mp3 (frame-cut to 1.25 s): sheets unfold from ≈ 0.29 s, crisp crinkles 0.53–0.59 s.
 * (The frame cuts drop the encoder-delay tag, hence onsets ≈ 25 ms later than in the source files.)
 */
const SAMPLES: Record<SampleName, SampleWindow> = {
  stairCreak: { url: '/audio/stair-creak.mp3', group: 'intro', offset: 0.31, duration: 0.25, fadeOut: 0.06, gain: 0.6 },
  trapdoor: { url: '/audio/trapdoor-slam.mp3', group: 'intro', offset: 0.24, duration: 0.93, fadeOut: 0.25, gain: 0.5 },
  cassette: { url: '/audio/cassette-click.mp3', group: 'attic', offset: 0.075, duration: 0.36, fadeOut: 0.05, gain: 0.55 },
  chestOpen: { url: '/audio/chest-open.mp3', group: 'attic', offset: 0.255, duration: 0.6, fadeOut: 0.18, gain: 0.5 },
  paperCrease: { url: '/audio/paper-crease.mp3', group: 'attic', offset: 0.28, duration: 0.6, fadeOut: 0.15, gain: 0.32 },
};
const FADE_IN = 0.004;
/** A sample still downloading may play late by at most this much (first click right after unmuting). */
const MAX_LATE_MS = 250;

const sampleBuffers = new Map<SampleName, AudioBuffer>();
const groupLoading = new Map<SampleGroup, Promise<void>>();

/** Downloads and decodes one group once (cached AudioBuffers). Failures stay silent; the next call retries. */
function loadGroup(group: SampleGroup): Promise<void> {
  const pending = groupLoading.get(group);
  if (pending) return pending;
  const ctx = getSharedAudioContext();
  if (!ctx) return Promise.resolve();
  const entries = (Object.entries(SAMPLES) as [SampleName, SampleWindow][]).filter(([, w]) => w.group === group);
  const loading = Promise.allSettled(
    entries.map(async ([name, { url }]) => {
      if (sampleBuffers.has(name)) return;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
      sampleBuffers.set(name, await ctx.decodeAudioData(await response.arrayBuffer()));
    }),
  ).then((results) => {
    if (results.some((result) => result.status === 'rejected')) groupLoading.delete(group);
  });
  groupLoading.set(group, loading);
  return loading;
}

/**
 * Intro wood samples (stairs + trapdoor). Only called when the visitor turns sound on before or at
 * "Enter": Classic Mode and muted visits never download a byte of public/audio/.
 */
export function preloadIntroAudio(): void {
  void loadGroup('intro');
}

/** Attic Foley (cassette, chest, paper). Same rule: only after an explicit sound-on gesture in 3D. */
export function preloadAtticAudio(): void {
  void loadGroup('attic');
}

/** Plays a measured window of a cached sample. Returns false (silently) if it is not decoded yet. */
function playSample(ctx: AudioContext, name: SampleName, rate = 1): boolean {
  const buffer = sampleBuffers.get(name);
  if (!buffer) return false;
  const { offset, duration, fadeOut, gain: level } = SAMPLES[name];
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
  return true;
}

/** Like playSample, but if the group is still downloading it plays once ready (unless that is too late). */
function playSampleSoon(ctx: AudioContext, name: SampleName, rate = 1): void {
  if (playSample(ctx, name, rate)) return;
  const pending = groupLoading.get(SAMPLES[name].group);
  if (!pending) return;
  const requestedAt = performance.now();
  void pending.then(() => {
    if (performance.now() - requestedAt <= MAX_LATE_MS && usePortfolioStore.getState().soundEnabled) {
      playSample(ctx, name, rate);
    }
  });
}

// ---------------------------------------------------------------------------
// 4/4 fanfare: a short square-wave arpeggio (C5 E5 G5 → held C6) with a triangle bass under it
// ---------------------------------------------------------------------------

const FANFARE_NOTES: readonly { freq: number; at: number; length: number }[] = [
  { freq: 523.25, at: 0, length: 0.08 },
  { freq: 659.25, at: 0.075, length: 0.08 },
  { freq: 783.99, at: 0.15, length: 0.08 },
  { freq: 1046.5, at: 0.225, length: 0.225 },
];
/** Below the chest Foley and well under the waltz peak, so it never clips when they overlap. */
const FANFARE_GAIN = 0.045;

function playFanfare(ctx: AudioContext): void {
  const now = ctx.currentTime;
  for (const { freq, at, length } of FANFARE_NOTES) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, now + at);
    gain.gain.setValueAtTime(0, now + at);
    gain.gain.linearRampToValueAtTime(FANFARE_GAIN, now + at + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + at + length);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + at);
    osc.stop(now + at + length + 0.01);
    releaseOnEnd(osc, [gain]);
  }
  const bass = ctx.createOscillator();
  const bassGain = ctx.createGain();
  bass.type = 'triangle';
  bass.frequency.setValueAtTime(130.81, now);
  bass.frequency.setValueAtTime(196, now + 0.225);
  bassGain.gain.setValueAtTime(0.06, now);
  bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
  bass.connect(bassGain);
  bassGain.connect(ctx.destination);
  bass.start(now);
  bass.stop(now + 0.46);
  releaseOnEnd(bass, [bassGain]);
}

// ---------------------------------------------------------------------------
// Box opening choreography: chest at t = 0, paper unfolding a beat later (Education / Experience)
// ---------------------------------------------------------------------------

let paperTimer: number | null = null;
let unsubscribeBoxWatch: (() => void) | null = null;

function cancelPaperCrease(): void {
  if (paperTimer !== null) window.clearTimeout(paperTimer);
  paperTimer = null;
  unsubscribeBoxWatch?.();
  unsubscribeBoxWatch = null;
}

/**
 * Chest creak now, then (papers boxes only) the paper crease after `paperDelayMs`, timed to the
 * voxel sheets rising out of the crate. Closing the box or leaving the attic first cancels it.
 */
export function playBoxOpenSfx(box: BoxId, paperDelayMs: number): void {
  cancelPaperCrease();
  playSfx('boxOpen');
  if (box !== 'education' && box !== 'experience') return;
  paperTimer = window.setTimeout(() => {
    cancelPaperCrease();
    playSfx('paperCrease');
  }, paperDelayMs);
  unsubscribeBoxWatch = usePortfolioStore.subscribe((state) => {
    const stillOpening = state.mode === 'game' && (state.openingBox === box || state.activeBox === box);
    if (!stillOpening) cancelPaperCrease();
  });
}

/**
 * Single entry point for every SFX: retro chiptune voices synthesized live plus the Foley samples above.
 * Always respects the global soundEnabled flag (muted by default).
 * `variation` (≈ -1…1): playback-rate nuance for `stairCreak` (per tread) and `cassette`
 * (+1 = brighter "play" key, -1 = drier "stop" key).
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
  if (name === 'cassette') {
    playSampleSoon(ctx, 'cassette', 1 + variation * 0.06);
    return;
  }
  if (name === 'paperCrease') {
    playSample(ctx, 'paperCrease');
    return;
  }
  if (name === 'fanfare') {
    playFanfare(ctx);
    return;
  }
  // Real chest creak once decoded; until then the short chiptune arpeggio below
  if (name === 'boxOpen' && playSample(ctx, 'chestOpen')) return;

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
