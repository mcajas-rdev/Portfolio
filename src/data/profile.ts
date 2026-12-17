import type { ProfileData } from '@/types/portfolio';

export const profile: ProfileData = {
  name: 'Mario Cajas Rodríguez',
  shortName: 'Mario Cajas',
  role: {
    es: 'Ingeniero de Software',
    en: 'Software Engineer',
  },
  tagline: {
    es: 'Desarrollador Full Stack y estudiante de Ingeniería del Software (UPM). Construyo productos web rápidos, limpios y pensados para producción — desde plataformas reales para clientes hasta este desván 3D.',
    en: 'Full-Stack Web Developer & Software Engineering student (UPM). I build fast, clean, production-ready web products — from real client platforms to this 3D attic.',
  },
  location: {
    es: 'Madrid, España',
    en: 'Madrid, Spain',
  },
  avatarUrl: '/brand/logo.jpeg',
  links: {
    github: 'https://github.com/mcajas-rdev',
    repo: 'https://github.com/mcajas-rdev/Portfolio',
    linkedin: 'https://www.linkedin.com/in/mariocajasrodriguez/',
    email: 'mailto:mario@mcajas-r.dev',
    cv: {
      es: '/cv/Mario_Cajas_CV_ES.pdf',
      en: '/cv/Mario_Cajas_CV_EN.pdf',
    },
  },
};
