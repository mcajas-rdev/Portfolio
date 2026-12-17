export type Locale = 'es' | 'en';

export type LocalizedText = Record<Locale, string>;

export type PortfolioMode = 'game' | 'classic';

/** `unsupported`: no WebGL on this device · `crashed`: the 3D scene failed at runtime. */
export type ClassicFallbackReason = 'unsupported' | 'crashed';

export type BoxId = 'education' | 'experience' | 'projects' | 'hobbies';

/**
 * First-person attic intro: `dark` (entry screen) → `entering` (climb the stairs) →
 * `pulling` (tug the bulb cord) → `transition` (glide to the 3rd-person diorama) → `ready`.
 */
export type IntroPhase = 'dark' | 'entering' | 'pulling' | 'transition' | 'ready';

export interface ProfileLinks {
  github: string;
  /** Source code of this very portfolio (tech inspector). */
  repo: string;
  linkedin: string;
  email: string;
  cv: Record<Locale, string>;
}

export interface ProfileData {
  name: string;
  shortName: string;
  role: LocalizedText;
  tagline: LocalizedText;
  location: LocalizedText;
  avatarUrl: string;
  links: ProfileLinks;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: LocalizedText;
  period: LocalizedText;
  location: string;
  highlights: Record<Locale, string[]>;
}

export interface ExperienceItem {
  id: string;
  company: string;
  role: LocalizedText;
  period: LocalizedText;
  location: LocalizedText;
  summary: LocalizedText;
  achievements: Record<Locale, string[]>;
  stack: string[];
}

/** Pixel-art hologram drawn for a project inside the Box 3 CRT. */
export type ProjectEmblem = 'fitness';

/**
 * Real artwork projected by the Box 3 CRT:
 * - `pixel-framed`: opaque pixel art, shown in a bevelled phosphor-tinted frame with scanlines.
 * - `alpha-mask`: dark artwork on transparency, its silhouette relit as a bright phosphor hologram.
 */
export interface ProjectHologram {
  src: string;
  mode: 'pixel-framed' | 'alpha-mask';
}

export interface ProjectItem {
  id: string;
  name: string;
  tagline: LocalizedText;
  description: LocalizedText;
  stack: string[];
  accentColor: string;
  repoUrl?: string;
  liveUrl?: string;
  iconLabel: string;
  /** Real artwork projected in the CRT; takes precedence over `emblem`. */
  hologram?: ProjectHologram;
  /** Pixel-art hologram; the CRT falls back to `iconLabel` when neither artwork is set. */
  emblem?: ProjectEmblem;
  /** Short status badge (e.g. "In production · Private repo"), shown in the CRT and Classic Mode. */
  status?: LocalizedText;
  /** Real brand logo (dark artwork on transparency: always rendered on a light plate). */
  logoUrl?: string;
  /** 2–3 concise architecture / challenge highlights. */
  highlights?: Record<Locale, string[]>;
}

/** RPG item-sheet stats shown in Box 4 (optional: Classic Mode only reads title/subtitle/description). */
export interface HobbyAttributes {
  category: LocalizedText;
  ritual: LocalizedText;
  effect: LocalizedText;
}

export interface HobbyItem {
  id: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  accentColor: string;
  voxelModelId: HobbyModelId;
  attributes?: HobbyAttributes;
}

export type HobbyModelId = 'friends-frame' | 'dumbbell' | 'padel-racket' | 'retro-gamepad';
