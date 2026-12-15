import { create } from 'zustand';
import type { BoxId, IntroPhase, Locale, PortfolioMode } from '@/types/portfolio';

export interface PortfolioState {
  mode: PortfolioMode;
  locale: Locale;
  introPhase: IntroPhase;
  lightOn: boolean;
  soundEnabled: boolean;
  activeBox: BoxId | null;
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
  openBox: (box: BoxId) => void;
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
  hoveredBox: null,
  nearbyBox: null,
  walkTargetBox: null,

  setMode: (mode) => set({ mode, activeBox: null }),
  toggleMode: () =>
    set((state) => ({
      mode: state.mode === 'game' ? 'classic' : 'game',
      activeBox: null,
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

  openBox: (activeBox) => set({ activeBox, walkTargetBox: null }),
  closeBox: () => set({ activeBox: null }),
  setHoveredBox: (hoveredBox) => set({ hoveredBox }),
  setNearbyBox: (nearbyBox) => set({ nearbyBox }),
  requestWalkToBox: (walkTargetBox) => set({ walkTargetBox }),
}));
