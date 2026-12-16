import type { BoxId, Locale } from '@/types/portfolio';

export interface UiDictionary {
  hud: {
    classicMode: string;
    gameMode: string;
    soundOn: string;
    soundOff: string;
    lightToggle: string;
    downloadCv: string;
    boxes: Record<BoxId, string>;
  };
  intro: {
    pullCord: string;
    skipToClassic: string;
    controlsHint: string;
  };
  boxes: {
    close: string;
    interactPrompt: string;
    educationSubtitle: string;
    experienceSubtitle: string;
    projectsSubtitle: string;
    projectsPowerOn: string;
    hobbiesSubtitle: string;
    viewRepo: string;
    viewDemo: string;
  };
  classic: {
    backToAttic: string;
    sections: Record<BoxId, string>;
  };
  scene: {
    pullCord: string;
  };
}

export const translations: Record<Locale, UiDictionary> = {
  es: {
    hud: {
      classicMode: '¿Con prisa? Modo clásico',
      gameMode: 'Volver al desván 3D',
      soundOn: 'Sonido ON',
      soundOff: 'Sonido OFF',
      lightToggle: 'Luz del desván',
      downloadCv: 'CV (PDF)',
      boxes: {
        education: '1. Estudios',
        experience: '2. Experiencia',
        projects: '3. Proyectos',
        hobbies: '4. Personal',
      },
    },
    intro: {
      pullCord: 'Tira de la cuerda para encender el desván',
      skipToClassic: 'Ir directo al Modo Clásico',
      controlsHint: 'WASD / Flechas para moverte · Espacio para saltar · Clic en una caja para abrirla',
    },
    boxes: {
      close: 'Cerrar caja',
      interactPrompt: '[E] Abrir',
      educationSubtitle: 'Formación académica y certificaciones',
      experienceSubtitle: 'Trayectoria profesional en ingeniería de software',
      projectsSubtitle: 'Terminal CRT Retro-Futurista · Selecciona un holograma',
      projectsPowerOn: 'Encender CRT',
      hobbiesSubtitle: 'Inventario personal · Selecciona un objeto para inspeccionarlo',
      viewRepo: 'Código',
      viewDemo: 'Demo',
    },
    classic: {
      backToAttic: 'Explorar el Desván 3D',
      sections: {
        education: 'Estudios',
        experience: 'Experiencia Laboral',
        projects: 'Proyectos',
        hobbies: 'Hobbies y Lado Personal',
      },
    },
    scene: {
      pullCord: 'Tirar de la cuerda',
    },
  },
  en: {
    hud: {
      classicMode: 'In a rush? Classic mode',
      gameMode: 'Back to 3D Attic',
      soundOn: 'Sound ON',
      soundOff: 'Sound OFF',
      lightToggle: 'Attic light',
      downloadCv: 'Resume (PDF)',
      boxes: {
        education: '1. Education',
        experience: '2. Experience',
        projects: '3. Projects',
        hobbies: '4. Personal',
      },
    },
    intro: {
      pullCord: 'Pull the cord to light up the attic',
      skipToClassic: 'Skip to Classic Mode',
      controlsHint: 'WASD / Arrows to move · Space to jump · Click any box to open it',
    },
    boxes: {
      close: 'Close box',
      interactPrompt: '[E] Open',
      educationSubtitle: 'Academic background & certifications',
      experienceSubtitle: 'Software engineering career timeline',
      projectsSubtitle: 'Retro-Futuristic CRT Terminal · Pick a hologram',
      projectsPowerOn: 'Power on CRT',
      hobbiesSubtitle: 'Personal inventory · Select an item to inspect',
      viewRepo: 'Code',
      viewDemo: 'Live Demo',
    },
    classic: {
      backToAttic: 'Explore the 3D Attic',
      sections: {
        education: 'Education',
        experience: 'Work Experience',
        projects: 'Projects',
        hobbies: 'Hobbies & Personal Side',
      },
    },
    scene: {
      pullCord: 'Pull the cord',
    },
  },
};
