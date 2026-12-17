import type { ProjectItem } from '@/types/portfolio';

export const projects: ProjectItem[] = [
  {
    id: 'attic-portfolio',
    name: 'El Desván de Cajas 3D',
    tagline: {
      es: 'Portfolio interactivo 3D estilo Paper Mario / HD-2D Voxel',
      en: 'Interactive 3D Paper Mario / HD-2D Voxel portfolio',
    },
    description: {
      es: 'Este mismo portfolio: un desván voxel en React Three Fiber con 4 cajas interactivas, colisiones AABB propias, audio sintetizado y un Modo Clásico instantáneo con el mismo contenido bilingüe.',
      en: 'This very portfolio: a voxel attic in React Three Fiber with 4 interactive boxes, custom AABB collisions, synthesized audio and an instant Classic Mode sharing the same bilingual content.',
    },
    status: {
      es: 'Open Source · En vivo',
      en: 'Open Source · Live',
    },
    highlights: {
      es: [
        'Motor de diorama 3D estilo Paper Mario en R3F: ~51 draw calls y 0 KB de assets 3D externos (todo es geometría voxel procedural).',
        'Modo Clásico 100% aislado de Three.js con lazy-loading y fallback automático si no hay WebGL.',
        'Intro en primera persona y sintetizador chiptune con Web Audio API, silenciado por defecto.',
      ],
      en: [
        'Paper Mario-style 3D diorama engine in R3F: ~51 draw calls and 0 KB of external 3D assets (all procedural voxel geometry).',
        'Classic Mode fully isolated from Three.js via lazy loading, with an automatic fallback when WebGL is unavailable.',
        'First-person intro and a Web Audio API chiptune synth, muted by default.',
      ],
    },
    stack: ['React 19', 'TypeScript', 'Three.js', 'R3F', 'Tailwind CSS v4', 'Zustand'],
    accentColor: '#34d399',
    repoUrl: 'https://github.com/mcajas-rdev/Portfolio',
    liveUrl: 'https://mcajas-r.dev',
    iconLabel: 'DEV',
    hologram: { src: '/brand/logo.jpeg', mode: 'pixel-framed' },
  },
  {
    id: 'gestion-patrimonial-mc',
    name: 'Gestión Patrimonial MC',
    tagline: {
      es: 'Plataforma inmobiliaria B2C + suite privada de gestión y CRM en producción.',
      en: 'B2C real-estate platform + private management and CRM suite in production.',
    },
    description: {
      es: 'Desarrollo end-to-end en producción para una inmobiliaria en Madrid: portal público de propiedades, autenticación de usuarios, panel de administración RBAC, CRM de clientes y gestor documental interno.',
      en: 'End-to-end production build for a Madrid real-estate agency: public property portal, user authentication, RBAC admin panel, client CRM and internal document manager.',
    },
    status: {
      es: 'Producción · Código privado',
      en: 'In production · Private repo',
    },
    highlights: {
      es: [
        'Portal B2C con búsqueda Spotlight, filtros dinámicos, carruseles de foto/vídeo, favoritos y captación de leads (Resend + Zod).',
        'Panel admin RBAC con dashboard KPI (Recharts), galería drag-and-drop (@dnd-kit) + compresión en cliente y Cloudinary, mini-CRM con export CSV y gestor documental.',
        'Hardening de seguridad, SEO dinámico y suite automatizada con +368 tests unitarios (Vitest) y +25 E2E (Playwright).',
      ],
      en: [
        'B2C portal with Spotlight search, dynamic filters, photo/video carousels, favourites and lead capture (Resend + Zod).',
        'RBAC admin panel with a KPI dashboard (Recharts), drag-and-drop gallery (@dnd-kit) with client-side compression and Cloudinary, mini-CRM with CSV export and a document manager.',
        'Security hardening, dynamic SEO and an automated suite of 368+ unit tests (Vitest) and 25+ E2E tests (Playwright).',
      ],
    },
    stack: ['Next.js 16', 'React 19', 'TypeScript', 'Tailwind CSS v4', 'Supabase', 'PostgreSQL', 'Cloudinary', 'Vitest', 'Playwright'],
    accentColor: '#38bdf8',
    liveUrl: 'https://gestionpatrimonialmc.com',
    logoUrl: '/projects/gestion-patrimonial-mc.png',
    iconLabel: 'GPMC',
    hologram: { src: '/projects/gestion-patrimonial-mc.png', mode: 'alpha-mask' },
  },
  {
    id: 'fitzink',
    name: 'FitZink',
    tagline: {
      es: 'Ecosistema móvil fitness que unifica nutrición, entrenamiento y recuperación.',
      en: 'Mobile fitness ecosystem unifying nutrition, training and recovery.',
    },
    description: {
      es: 'Producto propio en fase de especificación (PRD) y diseño de arquitectura técnica para eliminar la fragmentación entre apps de macros, rutinas y sueño, ofreciendo análisis cruzado y recomendaciones explicables bajo control del usuario.',
      en: 'Own product in the specification (PRD) and technical architecture stage, designed to end the fragmentation between macro, workout and sleep apps with cross-analysis and explainable recommendations under the user’s control.',
    },
    status: {
      es: 'En arquitectura · Privado',
      en: 'In architecture · Private',
    },
    highlights: {
      es: [
        'Arquitectura local-first / offline-first (SQLite + cola de sincronización idempotente) para registrar entrenamientos y comidas sin conexión ni duplicados.',
        'Integración nativa planificada con Apple HealthKit y Android Health Connect para cruzar descanso y frecuencia cardíaca en reposo con el volumen de entrenamiento.',
        'Privacidad por defecto (PostgreSQL RLS, snapshots históricos inmutables y recomendaciones transparentes sin caja negra).',
      ],
      en: [
        'Local-first / offline-first architecture (SQLite + idempotent sync queue) to log workouts and meals offline without duplicates.',
        'Planned native integration with Apple HealthKit and Android Health Connect to correlate sleep and resting heart rate with training volume.',
        'Privacy by default (PostgreSQL RLS, immutable historical snapshots and transparent, non-black-box recommendations).',
      ],
    },
    stack: ['React Native', 'Expo', 'TypeScript', 'SQLite', 'Supabase', 'PostgreSQL RLS', 'HealthKit', 'Health Connect'],
    accentColor: '#f59e0b',
    iconLabel: 'FZ',
    emblem: 'fitness',
  },
];
