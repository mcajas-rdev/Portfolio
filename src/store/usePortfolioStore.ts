import { create } from 'zustand';
import type { BoxId, IntroPhase, Locale, PortfolioMode } from '@/types/portfolio';

export interface PortfolioState {
  mode: PortfolioMode;
  locale: Locale;
  introPhase: IntroPhase;
  lightOn: boolean;
  soundEnabled: boolean;
  activeBox: BoxId | null;
  /** Box whose short opening choreography is playing (lid opens, camera zooms) before `activeBox`. */
  openingBox: BoxId | null;
  hoveredBox: BoxId | null;
  nearbyBox: BoxId | null;
  walkTargetBox: BoxId | null;

  setMode: (mode: PortfolioMode) => void;
  toggleMode: () => void;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  setIntroPhase: (phase: IntroPhase) => void;
  toggleLight: () => void;
  toggleSound: () => void;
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
}

function getInitialLocale(): Locale {
  if (typeof navigator === 'undefined') return 'es';
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en';
}

function getInitialMode(): PortfolioMode {
  if (typeof window === 'undefined') return 'game';
  const params = new URLSearchParams(window.location.search);
  if (params.get('mode') === 'classic') return 'classic';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'classic';
  return 'game';
}

export const usePortfolioStore = create<PortfolioState>((set) => ({
  mode: getInitialMode(),
  locale: getInitialLocale(),
  introPhase: 'dark',
  lightOn: false,
  soundEnabled: false,
  activeBox: null,
  openingBox: null,
  hoveredBox: null,
  nearbyBox: null,
  walkTargetBox: null,

  setMode: (mode) => set({ mode, activeBox: null, openingBox: null, walkTargetBox: null }),
  toggleMode: () =>
    set((state) => ({
      mode: state.mode === 'game' ? 'classic' : 'game',
      activeBox: null,
      openingBox: null,
      walkTargetBox: null,
    })),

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

  setIntroPhase: (introPhase) =>
    set({
      introPhase,
      lightOn: introPhase === 'ready' ? true : introPhase === 'lighting',
    }),

  toggleLight: () => set((state) => ({ lightOn: !state.lightOn })),
  toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),

  openBox: (activeBox) => set({ activeBox, openingBox: null, walkTargetBox: null }),
  beginOpenBox: (openingBox) => set({ openingBox, walkTargetBox: null }),
  finishOpenBox: () =>
    set((state) => (state.openingBox ? { activeBox: state.openingBox, openingBox: null } : {})),
  closeBox: () => set({ activeBox: null, openingBox: null, walkTargetBox: null }),
  setHoveredBox: (hoveredBox) => set({ hoveredBox }),
  setNearbyBox: (nearbyBox) => set({ nearbyBox }),
  requestWalkToBox: (walkTargetBox) => set({ walkTargetBox }),
}));
