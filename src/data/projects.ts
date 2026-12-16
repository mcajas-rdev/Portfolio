import type { ProjectItem } from '@/types/portfolio';

// TODO: Replace with Mario's real projects
export const projects: ProjectItem[] = [
  {
    id: 'attic-portfolio',
    name: 'El Desván de Cajas 3D',
    tagline: {
      es: 'Portfolio interactivo 3D estilo Paper Mario / HD-2D Voxel',
      en: 'Interactive 3D Paper Mario / HD-2D Voxel Portfolio',
    },
    description: {
      es: 'Experiencia web 3D construida con React Three Fiber, colisiones AABB sin motor WASM pesado, audio sintetizado con Web Audio API y Modo Clásico instantáneo.',
      en: '3D web experience built with React Three Fiber, lightweight AABB collisions without heavy WASM physics, Web Audio chiptune synth, and an instant Classic Mode.',
    },
    stack: ['React 19', 'TypeScript', 'Three.js', 'R3F', 'Tailwind CSS v4', 'Zustand'],
    accentColor: '#34d399',
    repoUrl: 'https://github.com/mcajas/portfolio',
    iconLabel: 'DEV',
    emblem: 'crate',
  },
  {
    id: 'project-slot-2',
    name: 'Proyecto Destacado #2 (Editar)',
    tagline: {
      es: 'Aplicación o herramienta técnica destacada',
      en: 'Featured technical application or tool',
    },
    description: {
      es: 'Sustituye este hueco por uno de tus proyectos reales con enlace al repositorio y demo en vivo.',
      en: 'Replace this slot with one of your real projects including repository and live demo links.',
    },
    stack: ['TypeScript', 'API', 'Testing'],
    accentColor: '#38bdf8',
    repoUrl: 'https://github.com/mcajas',
    iconLabel: 'APP',
    emblem: 'window',
  },
  {
    id: 'project-slot-3',
    name: 'Proyecto Destacado #3 (Editar)',
    tagline: {
      es: 'Experimento, librería o producto personal',
      en: 'Experiment, library, or personal product',
    },
    description: {
      es: 'Espacio listo para un tercer holograma dentro del ordenador CRT retro-futurista.',
      en: 'Ready for a third hologram inside the retro-futuristic CRT computer.',
    },
    stack: ['Systems', 'Cloud', 'CLI'],
    accentColor: '#f59e0b',
    repoUrl: 'https://github.com/mcajas',
    iconLabel: 'LAB',
    emblem: 'flask',
  },
];
