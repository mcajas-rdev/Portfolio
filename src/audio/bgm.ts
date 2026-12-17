import { getSharedAudioContext } from '@/audio/sfx';

/**
 * Original cozy lo-fi ambience for the attic, synthesized live (0 KB of audio files).
 *
 * Graph (built on start, torn down after every fade-out):
 *   voices ─► tone (warm low-pass, closes at night) ─┬─► master ─► speakers
 *                                                    └─► echo (dotted-eighth delay, damped feedback) ─► master
 *
 * A lookahead scheduler (setInterval 25 ms, 150 ms ahead) places notes on an eighth-note grid at
 * 72 BPM. Every note stops its own oscillators and disconnects its nodes when it ends.
 * Composition: 8 bars in F major — Fmaj9 · Am9 · Dm9 · B♭maj9 · Gm9 · Am7 · B♭maj7 · Csus2 —
 * with a warm pad, a soft FM electric piano (chord stabs + a sparse melody) and a sine bass.
 */

const BPM = 72;
const EIGHTH = 60 / BPM / 2;
const EIGHTHS_PER_BAR = 8;
const LOOKAHEAD = 0.15;
const TICK_MS = 25;

/** Mix: measured peak ≈ 0.045, ~30 % of the average SFX peak, so every effect stays clearly on top. */
const MASTER_LEVEL = 0.1;
const FADE_IN = 1.2;
const FADE_OUT = 0.8;
const TONE_DAY = 1600;
const TONE_NIGHT = 700;

interface Chord {
  bass: number;
  /** Close voicing (MIDI) shared by the pad and the e-piano stabs. */
  voicing: readonly number[];
}

const PROGRESSION: readonly Chord[] = [
  { bass: 41, voicing: [57, 60, 64, 67] }, // Fmaj9  (A C E G over F)
  { bass: 45, voicing: [55, 60, 64, 71] }, // Am9    (G C E B over A)
  { bass: 38, voicing: [53, 57, 60, 64] }, // Dm9    (F A C E over D)
  { bass: 46, voicing: [57, 60, 62, 65] }, // B♭maj9 (A C D F over B♭)
  { bass: 43, voicing: [53, 57, 58, 62] }, // Gm9    (F A B♭ D over G)
  { bass: 45, voicing: [55, 60, 64, 69] }, // Am7    (G C E A over A)
  { bass: 46, voicing: [57, 62, 65, 69] }, // B♭maj7 (A D F A over B♭)
  { bass: 48, voicing: [55, 60, 62, 67] }, // Csus2  (G C D G over C) → back to F
];

/** Original sparse melody: [bar, eighth, MIDI note, length in eighths]. */
const MELODY: readonly (readonly [number, number, number, number])[] = [
  [0, 2, 72, 2], [0, 4, 69, 1], [0, 5, 67, 3],
  [1, 3, 76, 2], [1, 5, 72, 3],
  [2, 0, 74, 2], [2, 2, 77, 1], [2, 3, 76, 2], [2, 6, 72, 2],
  [3, 2, 74, 4], [3, 6, 72, 2],
  [4, 1, 70, 1], [4, 2, 69, 2], [4, 4, 65, 2], [4, 6, 67, 2],
  [5, 2, 72, 2], [5, 4, 76, 4],
  [6, 0, 74, 2], [6, 3, 72, 1], [6, 4, 69, 2], [6, 6, 65, 2],
  [7, 2, 67, 6],
];
/** Every third pass leaves the melody out so the loop breathes. */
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

/** Warm pad note: two slightly detuned triangles with a slow swell and a long release. */
function playPad(g: Graph, midi: number, start: number, length: number): void {
  const { ctx } = g;
  const level = ctx.createGain();
  const release = 1.4;
  level.gain.setValueAtTime(0.0001, start);
  level.gain.linearRampToValueAtTime(0.045, start + 1.1);
  level.gain.setValueAtTime(0.045, start + length);
  level.gain.exponentialRampToValueAtTime(0.0001, start + length + release);
  level.connect(g.input);
  const oscillators = [-7, 7].map((cents) => {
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

/** Soft FM electric piano: sine carrier, 1:1 modulator whose index decays into a round tone. */
function playKeys(g: Graph, midi: number, start: number, length: number, velocity: number): void {
  const { ctx } = g;
  const freq = midiToHz(midi);
  const carrier = ctx.createOscillator();
  const modulator = ctx.createOscillator();
  const index = ctx.createGain();
  const amp = ctx.createGain();
  carrier.frequency.value = freq;
  modulator.frequency.value = freq;
  index.gain.setValueAtTime(freq * 1.1, start);
  index.gain.exponentialRampToValueAtTime(freq * 0.08, start + 0.7);
  const tail = Math.max(length, 0.6) + 0.9;
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(velocity, start + 0.012);
  amp.gain.exponentialRampToValueAtTime(velocity * 0.35, start + 0.5);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + tail);
  modulator.connect(index);
  index.connect(carrier.frequency);
  carrier.connect(amp);
  amp.connect(g.input);
  carrier.start(start);
  modulator.start(start);
  finishVoice([carrier, modulator], [index, amp], start + tail + 0.05);
}

/** Round sine bass with a gentle attack. */
function playBass(g: Graph, midi: number, start: number, length: number): void {
  const { ctx } = g;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = midiToHz(midi);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(0.16, start + 0.04);
  amp.gain.exponentialRampToValueAtTime(0.06, start + length * 0.7);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + length + 0.25);
  osc.connect(amp);
  amp.connect(g.input);
  osc.start(start);
  finishVoice([osc], [amp], start + length + 0.3);
}

function scheduleStep(g: Graph, globalStep: number, time: number): void {
  const eighth = globalStep % EIGHTHS_PER_BAR;
  const barIndex = Math.floor(globalStep / EIGHTHS_PER_BAR);
  const bar = barIndex % PROGRESSION.length;
  const cycle = Math.floor(barIndex / PROGRESSION.length);
  const chord = PROGRESSION[bar];

  if (eighth === 0) {
    for (const note of chord.voicing) playPad(g, note, time, EIGHTH * EIGHTHS_PER_BAR);
    for (const note of chord.voicing) playKeys(g, note, time, EIGHTH * 2, 0.028);
    playBass(g, chord.bass, time, EIGHTH * 4);
  }
  if (eighth === 5) {
    // Lazy off-beat stab: the upper half of the voicing
    for (const note of chord.voicing.slice(2)) playKeys(g, note, time, EIGHTH, 0.02);
  }
  if (eighth === 6) playBass(g, chord.bass + 12, time, EIGHTH * 1.5);

  if (cycle % MELODY_REST_CYCLE !== MELODY_REST_CYCLE - 1) {
    for (const [noteBar, noteEighth, midi, length] of MELODY) {
      if (noteBar === bar && noteEighth === eighth) playKeys(g, midi, time, length * EIGHTH, 0.075);
    }
  }
}

function tick(): void {
  if (!graph) return;
  const now = graph.ctx.currentTime;
  // After a stall (suspended context, throttled timer) skip ahead instead of bursting old notes
  if (nextNoteTime < now) nextNoteTime = now + 0.05;
  while (nextNoteTime < now + LOOKAHEAD) {
    scheduleStep(graph, step, nextNoteTime);
    nextNoteTime += EIGHTH;
    step += 1;
  }
}

function rampMaster(g: Graph, value: number, duration: number): void {
  const now = g.ctx.currentTime;
  const gain = g.master.gain;
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(gain.value, now);
  gain.linearRampToValueAtTime(value, now + duration);
}

/**
 * Starts (fade-in) or stops (fade-out, then full teardown) the music. Idempotent; a restart during
 * a fade-out reuses the graph. Never call it with `true` unless sound is enabled by the visitor.
 */
export function setBgmActive(active: boolean): void {
  if (active) {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    if (teardownId !== null) {
      window.clearTimeout(teardownId);
      teardownId = null;
    }
    graph ??= buildGraph(ctx);
    if (schedulerId === null) {
      nextNoteTime = ctx.currentTime + 0.1;
      schedulerId = window.setInterval(tick, TICK_MS);
      tick();
    }
    rampMaster(graph, MASTER_LEVEL, FADE_IN);
    return;
  }

  if (!graph) return;
  if (schedulerId !== null) {
    window.clearInterval(schedulerId);
    schedulerId = null;
  }
  rampMaster(graph, 0, FADE_OUT);
  if (teardownId === null) {
    const fading = graph;
    teardownId = window.setTimeout(() => {
      teardownId = null;
      destroyGraph(fading);
      if (graph === fading) graph = null;
    }, (FADE_OUT + 0.1) * 1000);
  }
}

/** Light off in the attic: close the low-pass for a more intimate, nocturnal tone. */
export function setBgmNight(isNight: boolean): void {
  night = isNight;
  if (graph) graph.tone.frequency.setTargetAtTime(isNight ? TONE_NIGHT : TONE_DAY, graph.ctx.currentTime, 0.6);
}
