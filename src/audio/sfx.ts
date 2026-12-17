import { usePortfolioStore } from '@/store/usePortfolioStore';

export type SfxName =
  | 'lightSwitch'
  | 'step'
  | 'jump'
  | 'boxOpen'
  | 'crtPower'
  | 'blip'
  | 'hatchCreak'
  | 'trapdoor'
  | 'trapdoorBounce'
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

/** Disconnects every node of a one-shot voice once its longest-running source has finished. */
function releaseOnEnd(source: AudioScheduledSourceNode, nodes: readonly AudioNode[]): void {
  source.onended = () => {
    source.disconnect();
    for (const node of nodes) node.disconnect();
  };
}

/** Wraps `node` in a gain envelope routed to the speakers: quick attack, exponential decay. */
function envelope(ctx: AudioContext, node: AudioNode, start: number, peak: number, attack: number, decay: number): GainNode {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + decay);
  node.connect(gain);
  gain.connect(ctx.destination);
  return gain;
}

/** Short burst from the shared noise buffer (random offset so repeated hits never sound identical). */
function noiseBurst(ctx: AudioContext, start: number, duration: number): AudioBufferSourceNode {
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  noise.start(start, Math.random() * 0.6);
  noise.stop(start + duration);
  return noise;
}

/**
 * Dull wooden impact (foot on a tread, hatch on the floor): a sine "body" whose pitch sinks,
 * a low-passed noise scuff and a resonant band of noise for the hollow cavity under the boards.
 */
function woodenThud(
  ctx: AudioContext,
  start: number,
  { body, cavity, gain, length }: { body: number; cavity: number; gain: number; length: number },
): void {
  const sine = ctx.createOscillator();
  sine.type = 'sine';
  sine.frequency.setValueAtTime(body, start);
  sine.frequency.exponentialRampToValueAtTime(body * 0.42, start + length * 0.7);
  const sineGain = envelope(ctx, sine, start, gain, 0.004, length);
  sine.start(start);
  sine.stop(start + length + 0.02);
  releaseOnEnd(sine, [sineGain]);

  const noise = noiseBurst(ctx, start, length * 0.9);
  const scuff = ctx.createBiquadFilter();
  scuff.type = 'lowpass';
  scuff.frequency.setValueAtTime(cavity * 2.4, start);
  scuff.frequency.exponentialRampToValueAtTime(cavity * 0.8, start + length * 0.5);
  const hollow = ctx.createBiquadFilter();
  hollow.type = 'bandpass';
  hollow.frequency.value = cavity;
  hollow.Q.value = 6;
  noise.connect(scuff);
  noise.connect(hollow);
  const scuffGain = envelope(ctx, scuff, start, gain * 0.8, 0.003, length * 0.45);
  const hollowGain = envelope(ctx, hollow, start, gain * 1.6, 0.006, length * 1.15);
  releaseOnEnd(noise, [scuff, hollow, scuffGain, hollowGain]);
}

/**
 * Hinge squeal while the pushed hatch falls (lasts the whole `hatchFall`): a slow stick-slip
 * sawtooth whose resonance rises as the leaf accelerates.
 */
function playHatchCreak(ctx: AudioContext): void {
  const now = ctx.currentTime;
  const length = 0.36;
  const squeal = ctx.createOscillator();
  squeal.type = 'sawtooth';
  squeal.frequency.setValueAtTime(34, now);
  squeal.frequency.linearRampToValueAtTime(58, now + length);
  const resonance = ctx.createBiquadFilter();
  resonance.type = 'bandpass';
  resonance.Q.value = 12;
  resonance.frequency.setValueAtTime(520, now);
  resonance.frequency.exponentialRampToValueAtTime(980, now + length);
  squeal.connect(resonance);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.6, now + 0.08);
  gain.gain.linearRampToValueAtTime(0.8, now + length * 0.8);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
  resonance.connect(gain);
  gain.connect(ctx.destination);
  squeal.start(now);
  squeal.stop(now + length + 0.02);
  releaseOnEnd(squeal, [resonance, gain]);
}

/** The hatch slams on the floor (played on the exact impact frame: no scheduling offset). */
function playTrapdoor(ctx: AudioContext): void {
  const now = ctx.currentTime;
  woodenThud(ctx, now, { body: 92, cavity: 170, gain: 0.42, length: 0.34 });
  // Dry "clack" of the board edge on top of the boom
  const clack = noiseBurst(ctx, now, 0.05);
  const clackFilter = ctx.createBiquadFilter();
  clackFilter.type = 'bandpass';
  clackFilter.frequency.value = 1400;
  clackFilter.Q.value = 1.2;
  clack.connect(clackFilter);
  const clackGain = envelope(ctx, clackFilter, now, 0.22, 0.002, 0.045);
  releaseOnEnd(clack, [clackFilter, clackGain]);
}

/** Softer knock when the leaf comes back down after its first rebound. `intensity` ∈ 0…1. */
function playTrapdoorBounce(ctx: AudioContext, intensity: number): void {
  const level = 0.08 + 0.14 * Math.min(1, Math.max(0, intensity));
  woodenThud(ctx, ctx.currentTime, { body: 118, cavity: 240, gain: level, length: 0.16 });
}

/**
 * Old stair tread: the foot lands (hollow wooden thud), then ~35 ms later the board creaks as it
 * takes the weight — a stick-slip sawtooth with organic vibrato through two resonators that sweep
 * up, down and up again. `variation` (≈ -1…1) gives each of the 3 treads its own pitch.
 */
function playStairCreak(ctx: AudioContext, variation: number): void {
  const now = ctx.currentTime;
  const pitch = 1 + variation * 0.18;
  woodenThud(ctx, now, { body: 108 * pitch, cavity: 205 * pitch, gain: 0.3, length: 0.2 });

  // Shorter than the 0.38 s between treads, so the three steps never blur into each other
  const start = now + 0.035;
  const length = 0.3;
  const creak = ctx.createOscillator();
  creak.type = 'sawtooth';
  creak.frequency.setValueAtTime(56 * pitch, start);
  creak.frequency.linearRampToValueAtTime(74 * pitch, start + 0.1);
  creak.frequency.linearRampToValueAtTime(51 * pitch, start + 0.19);
  creak.frequency.linearRampToValueAtTime(66 * pitch, start + length);

  // Organic wobble: the wood never slips at a perfectly even rate
  const wobble = ctx.createOscillator();
  const wobbleDepth = ctx.createGain();
  wobble.frequency.value = 8.5 + variation * 1.5;
  wobbleDepth.gain.value = 4.5 * pitch;
  wobble.connect(wobbleDepth);
  wobbleDepth.connect(creak.frequency);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(0.5, start + 0.045);
  gain.gain.linearRampToValueAtTime(0.28, start + 0.14);
  gain.gain.linearRampToValueAtTime(0.42, start + 0.2);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  gain.connect(ctx.destination);

  // Two wood formants with a double sweep (up → down → up)
  const formants = [
    { ratio: 1, q: 11, level: 1 },
    { ratio: 1.85, q: 9, level: 0.55 },
  ].map(({ ratio, q, level }) => {
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = q;
    const base = 820 * pitch * ratio;
    filter.frequency.setValueAtTime(base, start);
    filter.frequency.exponentialRampToValueAtTime(base * 1.62, start + 0.09);
    filter.frequency.exponentialRampToValueAtTime(base * 1.1, start + 0.18);
    filter.frequency.exponentialRampToValueAtTime(base * 1.42, start + length);
    const branch = ctx.createGain();
    branch.gain.value = level;
    creak.connect(filter);
    filter.connect(branch);
    branch.connect(gain);
    return [filter, branch];
  });

  creak.start(start);
  wobble.start(start);
  creak.stop(start + length + 0.02);
  wobble.stop(start + length + 0.02);
  releaseOnEnd(wobble, [wobbleDepth]);
  releaseOnEnd(creak, [...formants.flat(), gain]);
}

/**
 * Zero-dependency Web Audio API chiptune synthesizer.
 * Always respects the global soundEnabled flag (muted by default).
 * `variation`: pitch of each `stairCreak` tread (≈ -1…1) or rebound intensity of `trapdoorBounce` (0…1).
 */
export function playSfx(name: SfxName, variation = 0): void {
  if (!usePortfolioStore.getState().soundEnabled) return;

  const ctx = getSharedAudioContext();
  if (!ctx) return;

  switch (name) {
    case 'hatchCreak':
      playHatchCreak(ctx);
      return;
    case 'trapdoor':
      playTrapdoor(ctx);
      return;
    case 'trapdoorBounce':
      playTrapdoorBounce(ctx, variation);
      return;
    case 'stairCreak':
      playStairCreak(ctx, variation);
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
