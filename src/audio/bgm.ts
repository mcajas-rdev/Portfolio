import { getSharedAudioContext } from '@/audio/sfx';

/**
 * Original cozy "little retro town" waltz for the attic, synthesized live (0 KB of audio files).
 *
 * Graph (built on start, torn down after every fade-out):
 *   voices ─► tone (warm low-pass, closes at night) ─┬─► master ─► speakers
 *                                                    └─► echo (dotted-eighth delay, damped feedback) ─► master
 *
 * A lookahead scheduler (setInterval 25 ms, 400 ms ahead so a busy frame — e.g. opening a box —
 * never leaves a gap) places notes on an eighth-note grid: gentle 3/4 waltz at 108 BPM.
 * Every note stops its own oscillators and disconnects its nodes when it ends.
 * Composition: 16 bars in G major with an original, simple celesta tune; soft piano "oom-pah-pah"
 * (round bass on beat 1, chord on beats 2 and 3) and a very light pad underneath.
 */

const BPM = 108;
const EIGHTH = 60 / BPM / 2;
/** 3/4: three quarter notes = six eighths. */
const EIGHTHS_PER_BAR = 6;
const LOOKAHEAD = 0.4;
const TICK_MS = 25;

/**
 * Mix: medium level (measured peak ≈ 0.08): clearly audible, yet below the UI effects' transients
 * and well under the intro's wood sounds.
 */
const MASTER_LEVEL = 0.3;
const FADE_IN = 1.2;
const FADE_OUT = 0.8;
const TONE_DAY = 2800;
const TONE_NIGHT = 1100;

interface Chord {
  bass: number;
  /** Close voicing (MIDI) for the piano "pah" chords and the soft pad. */
  voicing: readonly number[];
}

const PROGRESSION: readonly Chord[] = [
  { bass: 43, voicing: [59, 62, 67] }, // G
  { bass: 40, voicing: [59, 62, 67] }, // Em7    (B D G over E)
  { bass: 48, voicing: [59, 64, 67] }, // Cmaj7  (B E G over C)
  { bass: 50, voicing: [60, 62, 67] }, // Dsus4  (C D G over D)
  { bass: 47, voicing: [59, 62, 67] }, // G/B
  { bass: 48, voicing: [62, 64, 67] }, // Cadd9  (D E G over C)
  { bass: 45, voicing: [60, 64, 67] }, // Am7    (C E G over A)
  { bass: 50, voicing: [57, 62, 66] }, // D      (A D F♯)
  { bass: 40, voicing: [59, 64, 67] }, // Em
  { bass: 48, voicing: [59, 64, 67] }, // Cmaj7
  { bass: 43, voicing: [59, 62, 67] }, // G
  { bass: 47, voicing: [57, 62, 66] }, // Bm7    (A D F♯ over B)
  { bass: 48, voicing: [59, 64, 67] }, // Cmaj7
  { bass: 45, voicing: [60, 64, 67] }, // Am7
  { bass: 50, voicing: [60, 62, 66] }, // D7     (C D F♯)
  { bass: 43, voicing: [59, 62, 67] }, // G
];

/** Original celesta tune: [bar, eighth (0–5), MIDI note, length in eighths]. */
const MELODY: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 74, 2], [0, 2, 71, 1], [0, 3, 74, 1], [0, 4, 79, 2],
  [1, 0, 76, 2], [1, 2, 74, 1], [1, 3, 71, 1], [1, 4, 67, 2],
  [2, 0, 69, 1], [2, 1, 71, 1], [2, 2, 72, 2], [2, 4, 76, 2],
  [3, 0, 74, 3], [3, 3, 76, 1], [3, 4, 78, 2],
  [4, 0, 79, 2], [4, 2, 78, 1], [4, 3, 76, 1], [4, 4, 74, 2],
  [5, 0, 76, 3], [5, 3, 74, 1], [5, 4, 72, 2],
  [6, 0, 71, 2], [6, 2, 72, 1], [6, 3, 69, 1], [6, 4, 76, 2],
  [7, 0, 74, 6],
  [8, 0, 71, 2], [8, 2, 76, 2], [8, 4, 79, 2],
  [9, 0, 76, 2], [9, 2, 79, 1], [9, 3, 76, 1], [9, 4, 71, 2],
  [10, 0, 74, 1], [10, 1, 76, 1], [10, 2, 74, 1], [10, 3, 71, 1], [10, 4, 67, 2],
  [11, 0, 78, 2], [11, 2, 74, 2], [11, 4, 71, 2],
  [12, 0, 72, 2], [12, 2, 76, 1], [12, 3, 79, 3],
  [13, 0, 81, 2], [13, 2, 79, 1], [13, 3, 76, 1], [13, 4, 72, 2],
  [14, 0, 74, 1], [14, 1, 76, 1], [14, 2, 78, 1], [14, 3, 81, 1], [14, 4, 78, 2],
  [15, 0, 79, 4],
];
/** Every third pass leaves the tune out (piano waltz only) so the loop breathes. */
const MELODY_REST_CYCLE = 3;

const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

interface Graph {
  ctx: AudioContext;
  input: GainNode;
  tone: BiquadFilterNode;
  echo: DelayNode;
  echoDamp: BiquadFilterNode;
  echoFeedback: GainNode;
  echoReturn: GainNode;
  master: GainNode;
}

let graph: Graph | null = null;
let schedulerId: number | null = null;
let teardownId: number | null = null;
let night = false;
/** Song position (global eighth index), kept across pauses so the music resumes where it stopped. */
let step = 0;
let nextNoteTime = 0;

function buildGraph(ctx: AudioContext): Graph {
  const input = ctx.createGain();
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.Q.value = 0.5;
  tone.frequency.value = night ? TONE_NIGHT : TONE_DAY;

  const echo = ctx.createDelay(1);
  echo.delayTime.value = EIGHTH * 1.5;
  const echoDamp = ctx.createBiquadFilter();
  echoDamp.type = 'lowpass';
  echoDamp.frequency.value = 1100;
  const echoFeedback = ctx.createGain();
  echoFeedback.gain.value = 0.3;
  const echoReturn = ctx.createGain();
  echoReturn.gain.value = 0.25;

  const master = ctx.createGain();
  master.gain.value = 0;

  input.connect(tone);
  tone.connect(master);
  tone.connect(echo);
  echo.connect(echoDamp);
  echoDamp.connect(echoFeedback);
  echoFeedback.connect(echo);
  echoDamp.connect(echoReturn);
  echoReturn.connect(master);
  master.connect(ctx.destination);
  return { ctx, input, tone, echo, echoDamp, echoFeedback, echoReturn, master };
}

function destroyGraph(target: Graph): void {
  for (const node of [target.input, target.tone, target.echo, target.echoDamp, target.echoFeedback, target.echoReturn, target.master]) {
    node.disconnect();
  }
}

/** Stops `sources` at `end` and disconnects the whole voice once the last one has finished. */
function finishVoice(sources: readonly OscillatorNode[], nodes: readonly AudioNode[], end: number): void {
  let pending = sources.length;
  for (const source of sources) {
    source.stop(end);
    source.onended = () => {
      source.disconnect();
      pending -= 1;
      if (pending === 0) for (const node of nodes) node.disconnect();
    };
  }
}

/** Very light pad under the waltz: two slightly detuned triangles with a slow swell. */
function playPad(g: Graph, midi: number, start: number, length: number): void {
  const { ctx } = g;
  const level = ctx.createGain();
  const release = 1.2;
  level.gain.setValueAtTime(0.0001, start);
  level.gain.linearRampToValueAtTime(0.018, start + 0.8);
  level.gain.setValueAtTime(0.018, start + length);
  level.gain.exponentialRampToValueAtTime(0.0001, start + length + release);
  level.connect(g.input);
  const oscillators = [-6, 6].map((cents) => {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = midiToHz(midi);
    osc.detune.value = cents;
    osc.connect(level);
    osc.start(start);
    return osc;
  });
  finishVoice(oscillators, [level], start + length + release + 0.05);
}

/** Soft piano: sine carrier with a 1:1 FM modulator whose brightness fades right after the hammer. */
function playPiano(g: Graph, midi: number, start: number, length: number, velocity: number): void {
  const { ctx } = g;
  const freq = midiToHz(midi);
  const carrier = ctx.createOscillator();
  const modulator = ctx.createOscillator();
  const index = ctx.createGain();
  const amp = ctx.createGain();
  carrier.frequency.value = freq;
  modulator.frequency.value = freq;
  index.gain.setValueAtTime(freq * 0.9, start);
  index.gain.exponentialRampToValueAtTime(freq * 0.05, start + 0.35);
  const tail = length + 0.5;
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(velocity, start + 0.008);
  amp.gain.exponentialRampToValueAtTime(velocity * 0.3, start + 0.3);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + tail);
  modulator.connect(index);
  index.connect(carrier.frequency);
  carrier.connect(amp);
  amp.connect(g.input);
  carrier.start(start);
  modulator.start(start);
  finishVoice([carrier, modulator], [index, amp], start + tail + 0.05);
}

/**
 * Filtered celesta / glockenspiel: a pure sine bar plus a short inharmonic FM shimmer (ratio 3.5)
 * that dies within ~0.12 s, so the attack sparkles but the sustain stays round and soft.
 */
function playCelesta(g: Graph, midi: number, start: number, length: number, velocity: number): void {
  const { ctx } = g;
  const freq = midiToHz(midi);
  const carrier = ctx.createOscillator();
  const modulator = ctx.createOscillator();
  const index = ctx.createGain();
  const amp = ctx.createGain();
  carrier.frequency.value = freq;
  modulator.frequency.value = freq * 3.5;
  index.gain.setValueAtTime(freq * 0.7, start);
  index.gain.exponentialRampToValueAtTime(freq * 0.01, start + 0.12);
  const tail = Math.min(1.6, length + 0.9);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(velocity, start + 0.004);
  amp.gain.exponentialRampToValueAtTime(velocity * 0.4, start + 0.18);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + tail);
  modulator.connect(index);
  index.connect(carrier.frequency);
  carrier.connect(amp);
  amp.connect(g.input);
  carrier.start(start);
  modulator.start(start);
  finishVoice([carrier, modulator], [index, amp], start + tail + 0.05);
}

/** Round, light sine bass with a soft attack (kept low: it shares the register of the `step` SFX). */
function playBass(g: Graph, midi: number, start: number, length: number): void {
  const { ctx } = g;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = midiToHz(midi);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(0.11, start + 0.025);
  amp.gain.exponentialRampToValueAtTime(0.035, start + length * 0.8);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + length + 0.2);
  osc.connect(amp);
  amp.connect(g.input);
  osc.start(start);
  finishVoice([osc], [amp], start + length + 0.25);
}

function scheduleStep(g: Graph, globalStep: number, time: number): void {
  const eighth = globalStep % EIGHTHS_PER_BAR;
  const barIndex = Math.floor(globalStep / EIGHTHS_PER_BAR);
  const bar = barIndex % PROGRESSION.length;
  const cycle = Math.floor(barIndex / PROGRESSION.length);
  const chord = PROGRESSION[bar];

  // Waltz accompaniment: "oom" (bass) on beat 1, "pah-pah" (soft piano chord) on beats 2 and 3
  if (eighth === 0) {
    playBass(g, chord.bass, time, EIGHTH * 2);
    for (const note of chord.voicing) playPad(g, note, time, EIGHTH * EIGHTHS_PER_BAR);
  }
  if (eighth === 2 || eighth === 4) {
    for (const note of chord.voicing) playPiano(g, note, time, EIGHTH * 1.2, eighth === 2 ? 0.045 : 0.035);
  }
  // A playful pickup into every fourth bar
  if (eighth === 5 && bar % 4 === 3) playBass(g, chord.bass + 7, time, EIGHTH);

  if (cycle % MELODY_REST_CYCLE !== MELODY_REST_CYCLE - 1) {
    for (const [noteBar, noteEighth, midi, length] of MELODY) {
      if (noteBar === bar && noteEighth === eighth) playCelesta(g, midi, time, length * EIGHTH, 0.11);
    }
  }
}

function tick(): void {
  if (!graph) return;
  const now = graph.ctx.currentTime;
  // After a long stall (suspended context, throttled timer) skip ahead instead of bursting old notes
  if (nextNoteTime < now) nextNoteTime = now + 0.02;
  while (nextNoteTime < now + LOOKAHEAD) {
    scheduleStep(graph, step, nextNoteTime);
    nextNoteTime += EIGHTH;
    step += 1;
  }
}

function rampMaster(g: Graph, value: number, duration: number, delay = 0): void {
  const now = g.ctx.currentTime;
  const gain = g.master.gain;
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(gain.value, now);
  if (delay > 0) gain.setValueAtTime(gain.value, now + delay);
  gain.linearRampToValueAtTime(value, now + delay + duration);
}

export interface BgmTransition {
  /** Silence before the first note and the fade-in (s): lets the cassette key click ring alone. */
  startDelay?: number;
  /** Fade-out length (s); a manual stop uses a short one, in step with the cassette stop click. */
  fadeOut?: number;
}

/**
 * Starts (fade-in) or stops (fade-out, then full teardown) the music. Idempotent; a restart during
 * a fade-out reuses the graph. Never call it with `true` unless sound is enabled by the visitor.
 */
export function setBgmActive(active: boolean, { startDelay = 0, fadeOut = FADE_OUT }: BgmTransition = {}): void {
  if (active) {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    if (teardownId !== null) {
      window.clearTimeout(teardownId);
      teardownId = null;
    }
    graph ??= buildGraph(ctx);
    if (schedulerId === null) {
      nextNoteTime = ctx.currentTime + 0.1 + startDelay;
      schedulerId = window.setInterval(tick, TICK_MS);
      tick();
    }
    rampMaster(graph, MASTER_LEVEL, FADE_IN, startDelay);
    return;
  }

  if (!graph) return;
  if (schedulerId !== null) {
    window.clearInterval(schedulerId);
    schedulerId = null;
  }
  rampMaster(graph, 0, fadeOut);
  if (teardownId === null) {
    const fading = graph;
    teardownId = window.setTimeout(() => {
      teardownId = null;
      destroyGraph(fading);
      if (graph === fading) graph = null;
    }, (fadeOut + 0.1) * 1000);
  }
}

/**
 * Position inside the current 3/4 bar (0 = downbeat … 1), read from the audio clock so visuals
 * pulse on the notes actually heard. `null` while the music is not playing. Allocation-free.
 */
export function getBgmBarPhase(): number | null {
  if (!graph || schedulerId === null) return null;
  const playing = step - (nextNoteTime - graph.ctx.currentTime) / EIGHTH;
  if (playing < 0) return null;
  return (playing % EIGHTHS_PER_BAR) / EIGHTHS_PER_BAR;
}

/** Light off in the attic: close the low-pass for a more intimate, nocturnal tone. */
export function setBgmNight(isNight: boolean): void {
  night = isNight;
  if (graph) graph.tone.frequency.setTargetAtTime(isNight ? TONE_NIGHT : TONE_DAY, graph.ctx.currentTime, 0.6);
}
