import type { EducationItem } from '@/types/portfolio';

// TODO: Replace with Mario's real academic background
export const education: EducationItem[] = [
  {
    id: 'software-engineering-degree',
    institution: 'Universidad (Ejemplo — Editar)',
    degree: {
      es: 'Grado en Ingeniería Informática / del Software',
      en: 'B.Sc. in Software Engineering / Computer Science',
    },
    period: {
      es: '2020 — 2024',
      en: '2020 — 2024',
    },
    location: 'España',
    highlights: {
      es: [
        'Especialización en ingeniería de software, arquitectura y sistemas distribuidos.',
        'Trabajo de Fin de Grado centrado en aplicaciones web modernas de alto rendimiento.',
      ],
      en: [
        'Focused on software engineering, architecture, and distributed systems.',
        'Capstone thesis focused on high-performance modern web applications.',
      ],
    },
  },
];
