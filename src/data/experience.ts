import type { ExperienceItem } from '@/types/portfolio';

// TODO: Replace with Mario's real work experience
export const experience: ExperienceItem[] = [
  {
    id: 'current-role',
    company: 'Empresa Ejemplo S.L. (Editar)',
    role: {
      es: 'Ingeniero de Software Full-Stack',
      en: 'Full-Stack Software Engineer',
    },
    period: {
      es: '2024 — Actualidad',
      en: '2024 — Present',
    },
    location: {
      es: 'Híbrido / Remoto',
      en: 'Hybrid / Remote',
    },
    summary: {
      es: 'Diseño y desarrollo de aplicaciones web escalables, APIs y mejora continua de rendimiento.',
      en: 'Designing and shipping scalable web applications, APIs, and continuous performance improvements.',
    },
    achievements: {
      es: [
        'Arquitectura frontend y backend con foco en mantenibilidad y tiempos de carga.',
        'Automatización de pipelines CI/CD y pruebas automatizadas.',
      ],
      en: [
        'End-to-end frontend and backend architecture focused on maintainability and speed.',
        'Automated CI/CD pipelines and test suites.',
      ],
    },
    stack: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Docker'],
  },
];
