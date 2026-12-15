import type { ProfileData } from '@/types/portfolio';

export const profile: ProfileData = {
  name: 'Mario Cajas Rodríguez',
  shortName: 'Mario Cajas',
  role: {
    es: 'Ingeniero de Software',
    en: 'Software Engineer',
  },
  tagline: {
    es: 'Construyo software rápido, limpio y memorable — bienvenido a mi desván de cajas.',
    en: 'I build fast, clean, memorable software — welcome to my attic of boxes.',
  },
  location: {
    es: 'España',
    en: 'Spain',
  },
  avatarUrl: '/brand/logo.jpeg',
  links: {
    // TODO: Replace with Mario's real URLs & CV PDF paths inside public/cv/
    github: 'https://github.com/mcajas',
    linkedin: 'https://linkedin.com/in/mario-cajas',
    email: 'mailto:hello@mariocajas.dev',
    cv: {
      es: '/cv/Mario_Cajas_CV_ES.pdf',
      en: '/cv/Mario_Cajas_CV_EN.pdf',
    },
  },
};
