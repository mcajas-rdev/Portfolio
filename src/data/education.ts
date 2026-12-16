import type { EducationItem } from '@/types/portfolio';

export const education: EducationItem[] = [
  {
    id: 'upm-software-engineering',
    institution: 'Universidad Politécnica de Madrid (UPM)',
    degree: {
      es: 'Grado en Ingeniería del Software',
      en: 'B.Sc. in Software Engineering',
    },
    period: {
      es: 'Sep 2026 — Jun 2030',
      en: 'Sep 2026 — Jun 2030',
    },
    location: 'Madrid',
    highlights: {
      es: [
        'Formación universitaria en ingeniería del software, arquitectura de sistemas, algoritmos y metodologías de desarrollo profesional (en curso).',
      ],
      en: [
        'University training in software engineering, systems architecture, algorithms and professional development methodologies (in progress).',
      ],
    },
  },
  {
    id: 'ies-tetuan-daw',
    institution: 'I.E.S. Tetuán de las Victorias',
    degree: {
      es: 'CFGS en Desarrollo de Aplicaciones Web (DAW)',
      en: 'Higher National Diploma in Web Application Development (DAW)',
    },
    period: {
      es: 'Sep 2024 — Jun 2026',
      en: 'Sep 2024 — Jun 2026',
    },
    location: 'Madrid',
    highlights: {
      es: [
        'Fundamentos sólidos en Java, JavaScript, TypeScript y PHP.',
        'Arquitectura web cliente-servidor, bases de datos, seguridad tecnológica y despliegue web.',
      ],
      en: [
        'Solid foundations in Java, JavaScript, TypeScript and PHP.',
        'Client-server web architecture, databases, technology security and web deployment.',
      ],
    },
  },
];
