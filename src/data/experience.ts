import type { ExperienceItem } from '@/types/portfolio';

export const experience: ExperienceItem[] = [
  {
    id: 'gestion-patrimonial-mc',
    company: 'Freelance — Gestión Patrimonial Madrid Castilla S.L.',
    role: {
      es: 'Desarrollador Web Full Stack',
      en: 'Full-Stack Web Developer',
    },
    period: {
      es: 'Ago 2026 — Actualidad',
      en: 'Aug 2026 — Present',
    },
    location: {
      es: 'Madrid (Remoto / Híbrido)',
      en: 'Madrid (Remote / Hybrid)',
    },
    summary: {
      es: 'Diseño, desarrollo integral, puesta en producción y evolución continua de la plataforma web inmobiliaria, su panel privado de administración (RBAC), mini-CRM y gestor documental.',
      en: 'Design, end-to-end development, production launch and continuous evolution of the real-estate web platform, its private admin panel (RBAC), mini-CRM and document manager.',
    },
    achievements: {
      es: [
        'Plataforma B2C en producción (gestionpatrimonialmc.com) con búsqueda tipo Spotlight, filtros dinámicos, favoritos autenticados y captación de leads (Resend + Zod).',
        'Panel privado con autenticación y roles (RBAC + Sudo Mode OTP), dashboard KPI (Recharts), CRUD de inmuebles con galería ordenable (@dnd-kit), compresión de imágenes en cliente y Cloudinary.',
        'Hardening de seguridad, SEO dinámico y batería automatizada de pruebas (+368 unitarios en Vitest y +25 E2E en Playwright).',
      ],
      en: [
        'B2C platform in production (gestionpatrimonialmc.com) with Spotlight-style search, dynamic filters, authenticated favourites and lead capture (Resend + Zod).',
        'Private panel with authentication and roles (RBAC + Sudo Mode OTP), KPI dashboard (Recharts), property CRUD with a sortable gallery (@dnd-kit), client-side image compression and Cloudinary.',
        'Security hardening, dynamic SEO and an automated test suite (368+ unit tests in Vitest and 25+ E2E tests in Playwright).',
      ],
    },
    stack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'PostgreSQL', 'Supabase', 'Cloudinary', 'Vitest', 'Playwright', 'Vercel'],
  },
  {
    id: 'hm-hospitales',
    company: 'HM Hospitales',
    role: {
      es: 'Celador',
      en: 'Hospital Orderly',
    },
    period: {
      es: 'Jul 2025 — Ago 2025',
      en: 'Jul 2025 — Aug 2025',
    },
    location: {
      es: 'Madrid (Presencial)',
      en: 'Madrid (On-site)',
    },
    summary: {
      es: 'Atención y coordinación operativa en entorno hospitalario de alta exigencia.',
      en: 'Patient care and operational coordination in a demanding hospital environment.',
    },
    achievements: {
      es: [
        'Trabajo en equipo bajo presión.',
        'Comunicación empática con pacientes y familias.',
        'Alta responsabilidad en protocolos diarios.',
      ],
      en: [
        'Teamwork under pressure.',
        'Empathetic communication with patients and families.',
        'High responsibility in daily protocols.',
      ],
    },
    stack: [],
  },
];
