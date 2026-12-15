export type Locale = 'es' | 'en';

export type LocalizedText = Record<Locale, string>;

export type PortfolioMode = 'game' | 'classic';

export type BoxId = 'education' | 'experience' | 'projects' | 'hobbies';

export type IntroPhase = 'dark' | 'lighting' | 'ready';

export interface ProfileLinks {
  github: string;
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
}

export interface HobbyItem {
  id: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  accentColor: string;
  voxelModelId: 'friends-frame' | 'dumbbell' | 'padel-racket' | 'retro-gamepad';
}
