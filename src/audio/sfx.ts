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

function getAudioContext(): AudioContext | null {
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
  getAudioContext();
}

let noiseBuffer: AudioBuffer | null = null;

/** One shared second of white noise, reused by every noisy effect (no per-play allocation). */
function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (!noiseBuffer || noiseBuffer.sampleRate !== ctx.sampleRate) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

/** Wraps `node` in a gain envelope routed to the speakers: quick attack, exponential decay. */
function envelope(ctx: AudioContext, node: AudioNode, start: number, peak: number, attack: number, decay: number) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + decay);
  node.connect(gain);
  gain.connect(ctx.destination);
}

/** Old wooden hatch: short hinge squeak, then a muffled low-passed thud with a sinking sub-bass. */
function playTrapdoor(ctx: AudioContext): void {
  const now = ctx.currentTime;

  const hinge = ctx.createOscillator();
  const hingeFilter = ctx.createBiquadFilter();
  hinge.type = 'sawtooth';
  hinge.frequency.setValueAtTime(210, now);
  hinge.frequency.linearRampToValueAtTime(160, now + 0.12);
  hingeFilter.type = 'bandpass';
  hingeFilter.Q.value = 9;
  hingeFilter.frequency.setValueAtTime(620, now);
  hingeFilter.frequency.linearRampToValueAtTime(430, now + 0.12);
  hinge.connect(hingeFilter);
  envelope(ctx, hingeFilter, now, 0.03, 0.02, 0.11);
  hinge.start(now);
  hinge.stop(now + 0.14);

  const hit = now + 0.08;
  const noise = ctx.createBufferSource();
  const lowpass = ctx.createBiquadFilter();
  noise.buffer = getNoiseBuffer(ctx);
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(900, hit);
  lowpass.frequency.exponentialRampToValueAtTime(120, hit + 0.25);
  noise.connect(lowpass);
  envelope(ctx, lowpass, hit, 0.32, 0.005, 0.3);
  noise.start(hit);
  noise.stop(hit + 0.32);

  const thump = ctx.createOscillator();
  thump.type = 'sine';
  thump.frequency.setValueAtTime(95, hit);
  thump.frequency.exponentialRampToValueAtTime(38, hit + 0.25);
  envelope(ctx, thump, hit, 0.22, 0.005, 0.27);
  thump.start(hit);
  thump.stop(hit + 0.3);
}

/**
 * Creaky old stair tread: a low sawtooth through a resonant band-pass that sweeps up and settles,
 * plus a soft woody tick. `variation` (≈ -1…1) shifts the pitch so consecutive treads differ.
 */
function playStairCreak(ctx: AudioContext, variation: number): void {
  const now = ctx.currentTime;
  const pitch = 1 + variation * 0.12;

  const creak = ctx.createOscillator();
  const resonance = ctx.createBiquadFilter();
  creak.type = 'sawtooth';
  creak.frequency.setValueAtTime(92 * pitch, now);
  creak.frequency.linearRampToValueAtTime(118 * pitch, now + 0.1);
  creak.frequency.linearRampToValueAtTime(104 * pitch, now + 0.2);
  resonance.type = 'bandpass';
  resonance.Q.value = 7;
  resonance.frequency.setValueAtTime(680 * pitch, now);
  resonance.frequency.exponentialRampToValueAtTime(1250 * pitch, now + 0.09);
  resonance.frequency.exponentialRampToValueAtTime(860 * pitch, now + 0.2);
  creak.connect(resonance);
  envelope(ctx, resonance, now, 0.05, 0.03, 0.19);
  creak.start(now);
  creak.stop(now + 0.24);

  const tick = ctx.createBufferSource();
  const tickFilter = ctx.createBiquadFilter();
  tick.buffer = getNoiseBuffer(ctx);
  tickFilter.type = 'lowpass';
  tickFilter.frequency.value = 420;
  tick.connect(tickFilter);
  envelope(ctx, tickFilter, now, 0.12, 0.003, 0.07);
  tick.start(now, Math.random() * 0.5);
  tick.stop(now + 0.08);
}

/**
 * Zero-dependency Web Audio API chiptune synthesizer.
 * Always respects the global soundEnabled flag (muted by default).
 * `variation` (≈ -1…1) only affects `stairCreak`, giving each tread its own pitch.
 */
export function playSfx(name: SfxName, variation = 0): void {
  if (!usePortfolioStore.getState().soundEnabled) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  if (name === 'trapdoor') {
    playTrapdoor(ctx);
    return;
  }
  if (name === 'stairCreak') {
    playStairCreak(ctx, variation);
    return;
  }

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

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
