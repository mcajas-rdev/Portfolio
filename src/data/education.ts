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
        'Fundamentos de ingeniería y computación: programación, estructuras de datos, algorítmica y complejidad, lógica y matemática discreta, estructura de computadores y sistemas operativos.',
        'Núcleo de Ingeniería del Software: arquitectura y diseño de software, ingeniería de requisitos y modelado, POO y programación concurrente, bases de datos y seguridad de la información.',
        'Enfoque práctico en buenas prácticas de ingeniería, mantenibilidad y calidad del software (grado en curso en la ETSISI).',
      ],
      en: [
        'Engineering and computing foundations: programming, data structures, algorithms and complexity, logic and discrete mathematics, computer architecture and operating systems.',
        'Software Engineering core: software architecture and design, requirements engineering and modelling, OOP and concurrent programming, databases and information security.',
        'Hands-on focus on engineering best practices, maintainability and software quality (degree in progress at ETSISI).',
      ],
    },
  },
  {
    id: 'ies-tetuan-daw',
    institution: 'I.E.S. Tetuán de las Victorias',
    degree: {
      es: 'CFGS en Desarrollo de Aplicaciones Web (DAW, 2.000 h)',
      en: 'Higher National Diploma in Web Application Development (DAW, 2,000 h)',
    },
    period: {
      es: 'Sep 2024 — Jun 2026',
      en: 'Sep 2024 — Jun 2026',
    },
    location: 'Madrid',
    highlights: {
      es: [
        'Backend y persistencia (Programación, DWES y BBDD): Java (POO), PHP, APIs REST, autenticación y sesiones, y diseño relacional en SQL.',
        'Frontend e interfaces (DWEC y DIW): JavaScript/TypeScript moderno, asincronía, diseño responsive, usabilidad y accesibilidad web.',
        'Despliegue y entornos: servidores web (Apache/Nginx), contenedores Docker, control de versiones con Git, testing y puesta en producción.',
        'Formación en empresa (3 meses): primera toma de contacto en entorno corporativo con Java, Spring Boot y desarrollo frontend.',
      ],
      en: [
        'Backend and persistence (programming, server-side web and databases): Java (OOP), PHP, REST APIs, authentication and sessions, and relational SQL design.',
        'Frontend and interfaces (client-side web and interface design): modern JavaScript/TypeScript, async programming, responsive design, usability and web accessibility.',
        'Deployment and environments: web servers (Apache/Nginx), Docker containers, Git version control, testing and production releases.',
        'Company internship (3 months): first exposure in a corporate environment to Java, Spring Boot and frontend development.',
      ],
    },
  },
];
