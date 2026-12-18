import type { ProjectItem } from '@/types/portfolio';

export const projects: ProjectItem[] = [
  {
    id: 'attic-portfolio',
    name: 'El Desván de Cajas 3D',
    tagline: {
      es: 'Portfolio interactivo 3D estilo Paper Mario con Modo Clásico instantáneo.',
      en: 'Interactive 3D Paper Mario-style portfolio with an instant Classic Mode.',
    },
    description: {
      es: 'Este mismo portfolio: un desván 3D interactivo donde puedes caminar, encender o apagar la luz, poner música en el radiocassette y abrir 4 cajas para conocer mi perfil, o cambiar en un clic a un Modo Clásico rápido para leer sin distracciones.',
      en: 'This very portfolio: an interactive 3D attic where you can walk around, switch the light on or off, play music on the boombox and open 4 boxes to explore my profile — or switch in one click to a fast Classic Mode for distraction-free reading.',
    },
    status: {
      es: 'Open Source · En vivo',
      en: 'Open Source · Live',
    },
    highlights: {
      es: [
        'Escenario 3D hecho desde cero con React, TypeScript y Three.js (React Three Fiber), sin modelos pesados y pensado para ir fluido en ordenador y móvil.',
        'Experiencia completa: entrada en primera persona, movimiento con teclado o tocando el suelo, sonido ambiental y radiocassette opcional (siempre en silencio por defecto).',
        'Modo Clásico ligero y bilingüe (ES/EN) con exactamente el mismo contenido, accesible al instante si prefieres ir al grano o si tu dispositivo no soporta 3D.',
      ],
      en: [
        '3D diorama built from scratch with React, TypeScript and Three.js (React Three Fiber), with no heavy external 3D files and smooth performance on desktop and mobile.',
        'Full interactive experience: first-person entry, keyboard or tap-to-walk movement, ambient sound and an optional boombox (always muted by default).',
        'Lightweight bilingual (ES/EN) Classic Mode sharing the exact same content, ready right away when you prefer quick reading or when 3D is unavailable.',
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
      es: 'Web inmobiliaria en producción y panel privado de gestión para una agencia en Madrid.',
      en: 'Live real-estate website and private management suite for a Madrid agency.',
    },
    description: {
      es: 'Proyecto completo en producción para una inmobiliaria real: combina una web pública rápida para buscar viviendas con un panel privado donde el equipo gestiona propiedades, clientes y documentos del día a día.',
      en: 'End-to-end production project for a real-estate agency in Madrid: combines a fast public property portal with a private workspace where the team manages listings, clients and daily documents.',
    },
    status: {
      es: 'Producción · Código privado',
      en: 'In production · Private repo',
    },
    highlights: {
      es: [
        'Web pública con buscador rápido, filtros dinámicos, galerías de fotos y vídeo, favoritos y formulario de contacto conectado por correo.',
        'Panel privado con permisos por usuario, panel de estadísticas, gestión de galerías arrastrando fotos (Cloudinary), agenda de clientes con exportación a CSV y gestor documental.',
        'Construido con Next.js, React, TypeScript y Supabase (PostgreSQL), con foco en seguridad, posicionamiento SEO y más de 390 pruebas automáticas.',
      ],
      en: [
        'Public portal with fast search, dynamic filters, photo and video galleries, favourites and an email-connected contact form.',
        'Private workspace with user permissions, visual metrics, drag-and-drop photo management (Cloudinary), client directory with CSV export and a document manager.',
        'Built with Next.js, React, TypeScript and Supabase (PostgreSQL), focused on security, SEO and backed by 390+ automated tests.',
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
      es: 'App móvil de fitness que reúne nutrición, entrenamientos y descanso en un solo lugar.',
      en: 'Mobile fitness app bringing nutrition, workouts and recovery into one place.',
    },
    description: {
      es: 'Producto propio en fase de diseño y planificación pensado para no tener que saltar entre tres apps distintas para comidas, gimnasio y sueño, ofreciendo una visión unificada y clara de tu progreso.',
      en: 'Own product in the design and planning stage, built to replace juggling separate apps for meals, workouts and sleep with a single, clear view of your progress.',
    },
    status: {
      es: 'En arquitectura · Privado',
      en: 'In architecture · Private',
    },
    highlights: {
      es: [
        'Diseñada con React Native, Expo y TypeScript para registrar entrenamientos y comidas incluso sin conexión, sincronizando todo al recuperar cobertura.',
        'Integración prevista con Apple Health y Android Health Connect para relacionar descanso y recuperación con la carga de entrenamiento.',
        'Pensada con privacidad desde el inicio (Supabase y control de acceso por usuario) y recomendaciones claras y fáciles de entender.',
      ],
      en: [
        'Designed with React Native, Expo and TypeScript to log workouts and meals even offline, syncing automatically once back online.',
        'Planned integration with Apple Health and Android Health Connect to connect sleep and recovery data with training load.',
        'Privacy-first design (Supabase with per-user access control) paired with clear, easy-to-understand insights.',
      ],
    },
    stack: ['React Native', 'Expo', 'TypeScript', 'SQLite', 'Supabase', 'PostgreSQL RLS', 'HealthKit', 'Health Connect'],
    accentColor: '#f59e0b',
    iconLabel: 'FZ',
    emblem: 'fitness',
  },
];
