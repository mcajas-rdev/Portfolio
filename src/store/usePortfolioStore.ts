import { create } from 'zustand';
import type { BoxId, ClassicFallbackReason, IntroPhase, Locale, PortfolioMode } from '@/types/portfolio';
import { isWebGLAvailable } from '@/utils/webgl';

export interface PortfolioState {
  mode: PortfolioMode;
  /** Why the 3D attic was replaced by Classic Mode automatically (drives a dismissible notice). */
  classicFallback: ClassicFallbackReason | null;
  locale: Locale;
  introPhase: IntroPhase;
  lightOn: boolean;
  soundEnabled: boolean;
  /** Background music switch (the attic radio), independent of SFX; only audible with `soundEnabled`. */
  musicEnabled: boolean;
  /** Increments on every press of the attic radio so AtticRadio can play its mechanical hop. */
  radioClickCount: number;
  /** Increments on every bulb cord tug (intro or click) so AtticBulb can play its spring jerk. */
  bulbPullCount: number;
  activeBox: BoxId | null;
  /** Box whose short opening choreography is playing (lid opens, camera zooms) before `activeBox`. */
  openingBox: BoxId | null;
  hoveredBox: BoxId | null;
  nearbyBox: BoxId | null;
  walkTargetBox: BoxId | null;
  /** Tap-to-walk destination on the attic floor, world `[x, z]` (exclusive with `walkTargetBox`). */
  walkTargetPoint: [number, number] | null;
  /** Increments on every "replay intro" (trapdoor click) so the hatch and the player can reset. */
  introReplayCount: number;
  /** Increments on every tap / click on the character (its speech bubble picks the next line). */
  playerPokeCount: number;
  /** Boxes opened at least once this visit (no duplicates, in discovery order). */
  visitedBoxes: BoxId[];
  /** Set once, when the 4th discovered box is closed back into the attic (never under an open modal). */
  celebrationTriggered: boolean;
  /** The "you explored everything" contact card was closed (× / Escape). */
  celebrationDismissed: boolean;
  /** "Under the hood" technical inspector panel (works in 3D and Classic Mode). */
  techInspectorOpen: boolean;

  /** Switching to 'game' is ignored (with a notice) when the device has no WebGL. */
  setMode: (mode: PortfolioMode) => void;
  toggleMode: () => void;
  /** Leaves the 3D attic for Classic Mode after a WebGL failure and records why. */
  activateClassicFallback: (reason: ClassicFallbackReason) => void;
  dismissClassicFallback: () => void;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  /** Entry screen → first-person climb (bulb still off). */
  startIntro: () => void;
  /** Moves to the next intro phase only if the intro is still in `from` (ignores stale calls after a skip). */
  advanceIntroPhase: (from: IntroPhase) => void;
  /** Ends the intro at once: lit attic, controls unlocked. Safe to call in any phase. */
  skipIntro: () => void;
  /** Tugs the bulb cord: toggles the light (or forces `lightOn`) and signals the cord animation. */
  pullBulbCord: (lightOn?: boolean) => void;
  toggleLight: () => void;
  toggleSound: () => void;
  /** Toggles the music; with all sound muted it turns sound and music on together instead. */
  toggleMusic: () => void;
  /** Click on the 3D radio: same as `toggleMusic`, plus the radio's hop. */
  pressRadio: () => void;
  /** Opens a box overlay immediately (HUD quick jump). */
  openBox: (box: BoxId) => void;
  /** Starts the in-world opening choreography for a box. */
  beginOpenBox: (box: BoxId) => void;
  /** Ends the choreography and shows the box overlay. */
  finishOpenBox: () => void;
  /** Closes the overlay and cancels any pending walk or opening choreography. */
  closeBox: () => void;
  setHoveredBox: (box: BoxId | null) => void;
  setNearbyBox: (box: BoxId | null) => void;
  requestWalkToBox: (box: BoxId | null) => void;
  /** Walks to a floor point (or cancels with null); cancels any pending walk to a box. */
  requestWalkToPoint: (point: [number, number] | null) => void;
  /** Trapdoor click: replays the first-person entry from the stairs (attic ready, no box open). */
  replayIntro: () => void;
  pokePlayer: () => void;
  dismissCelebration: () => void;
  toggleTechInspector: () => void;
  setTechInspectorOpen: (open: boolean) => void;
}

export const TOTAL_BOXES = 4;

const NEXT_INTRO_PHASE: Record<IntroPhase, IntroPhase> = {
  dark: 'entering',
  entering: 'pulling',
  pulling: 'transition',
  transition: 'ready',
  ready: 'ready',
};

function getInitialLocale(): Locale {
  if (typeof navigator === 'undefined') return 'es';
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en';
}

/** Explicit choices first, so Classic-only visits never even create a WebGL probe context. */
function getInitialMode(): Pick<PortfolioState, 'mode' | 'classicFallback'> {
  if (typeof window === 'undefined') return { mode: 'game', classicFallback: null };
  const params = new URLSearchParams(window.location.search);
  if (params.get('mode') === 'classic') return { mode: 'classic', classicFallback: null };
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return { mode: 'classic', classicFallback: null };
  if (!isWebGLAvailable()) return { mode: 'classic', classicFallback: 'unsupported' };
  return { mode: 'game', classicFallback: null };
}

/** Leaving the attic always cancels any open box, choreography or pending walk. */
const CLEAR_BOXES = { activeBox: null, openingBox: null, walkTargetBox: null, walkTargetPoint: null } as const;

function resolveMode(requested: PortfolioMode): Pick<PortfolioState, 'mode'> & Partial<PortfolioState> {
  if (requested === 'game' && !isWebGLAvailable()) {
    return { mode: 'classic', classicFallback: 'unsupported', ...CLEAR_BOXES };
  }
  return { mode: requested, ...CLEAR_BOXES };
}

function withVisited(visited: BoxId[], box: BoxId): BoxId[] {
  return visited.includes(box) ? visited : [...visited, box];
}

/**
 * Closing a box back into the lit 3D attic: if that completed the 4/4 tour, fire the celebration
 * exactly once. Deliberately evaluated on close only, never while the 4th overlay is still up.
 */
function closePatch(state: PortfolioState): Partial<PortfolioState> {
  const completes =
    state.mode === 'game' &&
    state.introPhase === 'ready' &&
    state.visitedBoxes.length === TOTAL_BOXES &&
    !state.celebrationTriggered;
  return completes ? { ...CLEAR_BOXES, celebrationTriggered: true } : CLEAR_BOXES;
}

/** Pressing play while everything is muted switches the radio on (sound + music) instead of toggling. */
function nextMusicState(state: PortfolioState): Pick<PortfolioState, 'soundEnabled' | 'musicEnabled'> {
  return state.soundEnabled
    ? { soundEnabled: true, musicEnabled: !state.musicEnabled }
    : { soundEnabled: true, musicEnabled: true };
}

export const usePortfolioStore = create<PortfolioState>((set) => ({
  ...getInitialMode(),
  locale: getInitialLocale(),
  introPhase: 'dark',
  lightOn: false,
  soundEnabled: false,
  musicEnabled: true,
  radioClickCount: 0,
  bulbPullCount: 0,
  activeBox: null,
  openingBox: null,
  hoveredBox: null,
  nearbyBox: null,
  walkTargetBox: null,
  walkTargetPoint: null,
  introReplayCount: 0,
  playerPokeCount: 0,
  visitedBoxes: [],
  celebrationTriggered: false,
  celebrationDismissed: false,
  techInspectorOpen: false,

  setMode: (mode) => set(resolveMode(mode)),
  toggleMode: () => set((state) => resolveMode(state.mode === 'game' ? 'classic' : 'game')),
  activateClassicFallback: (classicFallback) => set({ mode: 'classic', classicFallback, ...CLEAR_BOXES }),
  dismissClassicFallback: () => set({ classicFallback: null }),

  setLocale: (locale) => {
    if (typeof document !== 'undefined') document.documentElement.lang = locale;
    set({ locale });
  },
  toggleLocale: () =>
    set((state) => {
      const next: Locale = state.locale === 'es' ? 'en' : 'es';
      if (typeof document !== 'undefined') document.documentElement.lang = next;
      return { locale: next };
    }),

  startIntro: () =>
    set((state) => (state.introPhase === 'dark' ? { introPhase: 'entering', lightOn: false } : {})),
  advanceIntroPhase: (from) =>
    set((state) => {
      if (state.introPhase !== from) return {};
      const next = NEXT_INTRO_PHASE[from];
      return next === 'ready' ? { introPhase: next, lightOn: true } : { introPhase: next };
    }),
  skipIntro: () => set((state) => (state.introPhase === 'ready' ? {} : { introPhase: 'ready', lightOn: true })),
  pullBulbCord: (lightOn) =>
    set((state) => ({ lightOn: lightOn ?? !state.lightOn, bulbPullCount: state.bulbPullCount + 1 })),

  toggleLight: () => set((state) => ({ lightOn: !state.lightOn })),
  toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),
  toggleMusic: () => set(nextMusicState),
  pressRadio: () => set((state) => ({ ...nextMusicState(state), radioClickCount: state.radioClickCount + 1 })),

  openBox: (activeBox) =>
    set((state) => ({
      activeBox,
      openingBox: null,
      walkTargetBox: null,
      walkTargetPoint: null,
      visitedBoxes: withVisited(state.visitedBoxes, activeBox),
    })),
  beginOpenBox: (openingBox) => set({ openingBox, walkTargetBox: null, walkTargetPoint: null }),
  finishOpenBox: () =>
    set((state) =>
      state.openingBox
        ? { activeBox: state.openingBox, openingBox: null, visitedBoxes: withVisited(state.visitedBoxes, state.openingBox) }
        : {},
    ),
  closeBox: () => set(closePatch),
  setHoveredBox: (hoveredBox) => set({ hoveredBox }),
  setNearbyBox: (nearbyBox) => set({ nearbyBox }),
  requestWalkToBox: (walkTargetBox) => set({ walkTargetBox, walkTargetPoint: null }),
  requestWalkToPoint: (walkTargetPoint) => set({ walkTargetPoint, walkTargetBox: null }),
  replayIntro: () =>
    set((state) => {
      if (state.mode !== 'game' || state.introPhase !== 'ready' || state.activeBox || state.openingBox) return {};
      return {
        introPhase: 'entering',
        lightOn: false,
        walkTargetBox: null,
        walkTargetPoint: null,
        hoveredBox: null,
        nearbyBox: null,
        introReplayCount: state.introReplayCount + 1,
      };
    }),
  pokePlayer: () => set((state) => ({ playerPokeCount: state.playerPokeCount + 1 })),
  dismissCelebration: () => set({ celebrationDismissed: true }),
  toggleTechInspector: () => set((state) => ({ techInspectorOpen: !state.techInspectorOpen })),
  setTechInspectorOpen: (techInspectorOpen) => set({ techInspectorOpen }),
}));
