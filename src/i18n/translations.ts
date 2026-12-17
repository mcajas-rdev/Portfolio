import type { BoxId, Locale } from '@/types/portfolio';

export interface UiDictionary {
  hud: {
    classicMode: string;
    gameMode: string;
    /** Narrow screens (< 640 px): the same switches, short enough to share the brand row. */
    classicModeShort: string;
    gameModeShort: string;
    soundOn: string;
    soundOff: string;
    lightToggle: string;
    lightLocked: string;
    /** Music button label: what a press does (play / pause the radio's waltz). */
    musicPlay: string;
    musicPause: string;
    downloadCv: string;
    boxes: Record<BoxId, string>;
    /** Uses `{count}` and `{total}` placeholders. */
    progress: string;
    techInspector: string;
  };
  /** One-click copy of the contact email (HUD, Classic Mode, closing card). */
  contact: {
    copy: string;
    copyEmail: string;
    copied: string;
    /** Uses the `{email}` placeholder. */
    copyAria: string;
    /** Screen-reader announcement; uses the `{email}` placeholder. */
    copiedAnnouncement: string;
  };
  /** Contact card after the 4/4 tour of the attic. */
  celebration: {
    title: string;
    body: string;
    linkedin: string;
    cv: string;
    close: string;
  };
  /** "Under the hood" technical inspector. */
  inspector: {
    title: string;
    subtitle3d: string;
    subtitleClassic: string;
    live: string;
    resting: string;
    restingHint: string;
    loading: string;
    drawCalls: string;
    triangles: string;
    gpuMemory: string;
    fps: string;
    facts3d: readonly (readonly [string, string])[];
    threeLoaded: string;
    audioLoaded: string;
    /** Shown next to a non-zero size when the visitor opened the 3D attic before Classic Mode. */
    sinceVisit: string;
    bilingualData: string;
    bilingualValue: string;
    measuredNote: string;
    repo: string;
    close: string;
  };
  radio: {
    stateOn: string;
    stateOff: string;
    hintPause: string;
    hintPlay: string;
  };
  intro: {
    enterAttic: string;
    retroSound: string;
    soundHint: string;
    soundStateOn: string;
    soundStateOff: string;
    skipIntro: string;
    skipToClassic: string;
    /** Keyboard + mouse hint (fine pointer). */
    controlsHint: string;
    /** Touch screens: no keys, only taps. */
    touchControlsHint: string;
  };
  trapdoor: {
    replayIntro: string;
  };
  /** The player's one-line RPG speech bubble. */
  player: {
    name: string;
    greeting: string;
    /** Rotating lines when the character is tapped / clicked. */
    pokes: readonly string[];
    lightOn: string;
    lightOff: string;
    musicOn: string;
    musicOff: string;
    /** After the 4th box is closed (4/4 explored). */
    explored: string;
  };
  boxes: {
    close: string;
    visited: string;
    interactPrompt: string;
    educationSubtitle: string;
    experienceSubtitle: string;
    hobbiesSubtitle: string;
    viewRepo: string;
    viewDemo: string;
  };
  classic: {
    backToAttic: string;
    sections: Record<BoxId, string>;
    indexLabel: string;
    contactLabel: string;
    contactTitle: string;
    footerNote: string;
  };
  papers: {
    stamp: string;
    downloadCv: string;
    cvHint: string;
  };
  fallback: {
    title: string;
    unsupported: string;
    crashed: string;
    dismiss: string;
  };
  scene: {
    pullCord: string;
  };
  rpg: {
    slotsLabel: string;
    stageLabel: string;
    /** Uses the `{item}` placeholder. */
    holdingCaption: string;
    inspect: string;
    previous: string;
    next: string;
    /** Uses `{current}` and `{total}` placeholders. */
    position: string;
    keyboardHint: string;
    attributesLabel: string;
    attributes: {
      category: string;
      ritual: string;
      effect: string;
    };
  };
  crt: {
    model: string;
    powerLabel: string;
    powerOn: string;
    powerOff: string;
    statusBooting: string;
    statusOnline: string;
    standby: string;
    standbyHint: string;
    hologramsLabel: string;
    keyboardHint: string;
    previous: string;
    next: string;
    /** Uses `{current}` and `{total}` placeholders. */
    position: string;
    stackLabel: string;
    statusLabel: string;
    highlightsLabel: string;
    /** Uses the `{name}` placeholder. */
    logoAlt: string;
    openRepo: string;
    openDemo: string;
  };
}

export const translations: Record<Locale, UiDictionary> = {
  es: {
    hud: {
      classicMode: '¿Con prisa? Modo clásico',
      gameMode: 'Volver al desván 3D',
      classicModeShort: 'Modo clásico',
      gameModeShort: 'Desván 3D',
      soundOn: 'Sonido ON',
      soundOff: 'Sonido OFF',
      lightToggle: 'Luz del desván',
      lightLocked: 'Luz del desván (disponible al terminar la intro)',
      musicPlay: 'Poner música (radiocassette)',
      musicPause: 'Pausar música (radiocassette)',
      downloadCv: 'CV (PDF)',
      boxes: {
        education: '1. Estudios',
        experience: '2. Experiencia',
        projects: '3. Proyectos',
        hobbies: '4. Personal',
      },
      progress: '{count}/{total} cajas exploradas',
      techInspector: 'Bajo el capó: inspector técnico (tecla I)',
    },
    contact: {
      copy: 'Copiar',
      copyEmail: 'Copiar email',
      copied: '¡Copiado!',
      copyAria: 'Copiar el email {email}',
      copiedAnnouncement: 'Email {email} copiado al portapapeles',
    },
    celebration: {
      title: '¡Has explorado todo el desván!',
      body: 'Si encajo en tu equipo, escríbeme: respondo rápido.',
      linkedin: 'LinkedIn',
      cv: 'CV (PDF)',
      close: 'Cerrar',
    },
    inspector: {
      title: 'Bajo el capó',
      subtitle3d: 'Métricas reales de este render',
      subtitleClassic: 'Lo que esta página no ha descargado',
      live: 'En vivo',
      resting: 'En reposo',
      restingHint: 'Con una caja abierta el desván deja de renderizar: 0 draw calls.',
      loading: 'Cargando la escena 3D…',
      drawCalls: 'Draw calls',
      triangles: 'Triángulos',
      gpuMemory: 'Geometrías / texturas GPU',
      fps: 'FPS',
      facts3d: [
        ['Assets 3D externos', '0 KB · voxel procedural'],
        ['Colisiones', 'AABB propio, sin motor de físicas'],
        ['Audio', 'Web Audio + Foley lazy (solo con sonido)'],
        ['Modo Clásico', '0 KB de Three.js'],
      ],
      threeLoaded: 'Three.js / WebGL cargados',
      audioLoaded: 'Audio descargado',
      sinceVisit: 'del desván visitado antes',
      bilingualData: 'Datos bilingües',
      bilingualValue: 'Fuente única ES/EN',
      measuredNote: 'Medido en vivo con Resource Timing durante esta visita.',
      repo: 'Ver el código en GitHub',
      close: 'Cerrar inspector',
    },
    radio: {
      stateOn: '♪ Radio · ON',
      stateOff: '♪ Radio · OFF',
      hintPause: 'Clic para pausar el vals',
      hintPlay: 'Clic para poner música',
    },
    intro: {
      enterAttic: 'Entrar al desván',
      retroSound: 'Sonido retro',
      soundHint: 'Trampilla, escaleras que crujen y música ambiente suave',
      soundStateOn: 'ON',
      soundStateOff: 'OFF',
      skipIntro: 'Saltar intro (ESC)',
      skipToClassic: 'Ir directo al Modo Clásico',
      controlsHint: 'WASD / Flechas o clic en el suelo para moverte · Espacio para saltar · Clic en una caja para abrirla',
      touchControlsHint: 'Toca una caja para abrirla · Toca el suelo para caminar · Toca al personaje',
    },
    trapdoor: {
      replayIntro: '↺ Repetir entrada',
    },
    player: {
      name: 'Mario',
      greeting: '¡Hola! Bienvenido a mi desván. Abre una caja.',
      pokes: [
        'Cada caja guarda un trozo de mi historia.',
        'Todo lo que ves aquí está dibujado con código.',
        'Código limpio y commits pequeños: mi religión.',
        '¿Buscas a alguien para tu equipo? Caja 2.',
      ],
      lightOn: '¡Luz! Así se ven mejor las cajas.',
      lightOff: 'Modo noche: ideal para depurar.',
      musicOn: '♪ Mi vals para programar.',
      musicOff: 'Silencio. Modo concentración.',
      explored: '¡Las 4 cajas abiertas! Gracias por pasarte.',
    },
    boxes: {
      close: 'Cerrar caja',
      visited: 'Visitada',
      interactPrompt: '[E] Abrir',
      educationSubtitle: 'Formación académica y certificaciones',
      experienceSubtitle: 'Trayectoria profesional en ingeniería de software',
      hobbiesSubtitle: 'Inventario personal · Selecciona un objeto para inspeccionarlo',
      viewRepo: 'Código',
      viewDemo: 'Ver web',
    },
    classic: {
      backToAttic: 'Explorar el Desván 3D',
      sections: {
        education: 'Estudios',
        experience: 'Experiencia Laboral',
        projects: 'Proyectos',
        hobbies: 'Hobbies y Lado Personal',
      },
      indexLabel: 'Índice',
      contactLabel: 'Contacto directo',
      contactTitle: 'Hablemos',
      footerNote: 'Mismo contenido que el Desván 3D, sin descargar ni un byte de 3D.',
    },
    papers: {
      stamp: 'Archivo',
      downloadCv: 'Descargar CV (PDF)',
      cvHint: 'La versión completa, lista para imprimir.',
    },
    fallback: {
      title: 'Vista clásica activada.',
      unsupported: 'Este dispositivo no tiene WebGL disponible, así que el desván 3D no puede mostrarse. Todo el contenido está aquí.',
      crashed: 'El desván 3D ha fallado al cargar en este navegador. Te mostramos la misma información en la vista clásica.',
      dismiss: 'Cerrar aviso',
    },
    scene: {
      pullCord: 'Tirar de la cuerda',
    },
    rpg: {
      slotsLabel: 'Ranuras del inventario',
      stageLabel: 'Escenario de inspección',
      holdingCaption: 'Mario inspecciona: {item}',
      inspect: 'Inspeccionar',
      previous: 'Objeto anterior',
      next: 'Objeto siguiente',
      position: 'Objeto {current} de {total}',
      keyboardHint: '← / → para cambiar',
      attributesLabel: 'Atributos del objeto',
      attributes: {
        category: 'Tipo',
        ritual: 'Ritual',
        effect: 'Efecto',
      },
    },
    crt: {
      model: 'MC-84 Holo-Term',
      powerLabel: 'Power',
      powerOn: 'Encender el terminal',
      powerOff: 'Apagar el terminal',
      statusBooting: 'Calentando el tubo…',
      statusOnline: 'Proyección activa',
      standby: 'Terminal en reposo',
      standbyHint: 'Pulsa Power para proyectar los proyectos',
      hologramsLabel: 'Proyectos en holograma',
      keyboardHint: 'Usa ← → para cambiar de proyecto',
      previous: 'Proyecto anterior',
      next: 'Proyecto siguiente',
      position: 'Proyecto {current} de {total}',
      stackLabel: 'Stack técnico',
      statusLabel: 'Estado del proyecto',
      highlightsLabel: 'Retos técnicos',
      logoAlt: 'Logotipo de {name}',
      openRepo: 'Código en GitHub',
      openDemo: 'Ver en vivo',
    },
  },
  en: {
    hud: {
      classicMode: 'In a rush? Classic mode',
      gameMode: 'Back to 3D Attic',
      classicModeShort: 'Classic mode',
      gameModeShort: '3D attic',
      soundOn: 'Sound ON',
      soundOff: 'Sound OFF',
      lightToggle: 'Attic light',
      lightLocked: 'Attic light (available after the intro)',
      musicPlay: 'Play music (boombox)',
      musicPause: 'Pause music (boombox)',
      downloadCv: 'Resume (PDF)',
      boxes: {
        education: '1. Education',
        experience: '2. Experience',
        projects: '3. Projects',
        hobbies: '4. Personal',
      },
      progress: '{count}/{total} boxes explored',
      techInspector: 'Under the hood: tech inspector (I key)',
    },
    contact: {
      copy: 'Copy',
      copyEmail: 'Copy email',
      copied: 'Copied!',
      copyAria: 'Copy the email {email}',
      copiedAnnouncement: 'Email {email} copied to the clipboard',
    },
    celebration: {
      title: 'You explored the whole attic!',
      body: "If I'd fit your team, drop me a line: I reply fast.",
      linkedin: 'LinkedIn',
      cv: 'CV (PDF)',
      close: 'Close',
    },
    inspector: {
      title: 'Under the hood',
      subtitle3d: 'Real metrics from this render',
      subtitleClassic: "What this page didn't download",
      live: 'Live',
      resting: 'At rest',
      restingHint: 'With a box open the attic stops rendering: 0 draw calls.',
      loading: 'Loading the 3D scene…',
      drawCalls: 'Draw calls',
      triangles: 'Triangles',
      gpuMemory: 'GPU geometries / textures',
      fps: 'FPS',
      facts3d: [
        ['External 3D assets', '0 KB · procedural voxels'],
        ['Collisions', 'Custom AABB, no physics engine'],
        ['Audio', 'Web Audio + lazy Foley (only with sound on)'],
        ['Classic Mode', '0 KB of Three.js'],
      ],
      threeLoaded: 'Three.js / WebGL loaded',
      audioLoaded: 'Audio downloaded',
      sinceVisit: 'from the attic visited earlier',
      bilingualData: 'Bilingual data',
      bilingualValue: 'Single ES/EN source',
      measuredNote: 'Measured live with Resource Timing during this visit.',
      repo: 'View the code on GitHub',
      close: 'Close inspector',
    },
    radio: {
      stateOn: '♪ Radio · ON',
      stateOff: '♪ Radio · OFF',
      hintPause: 'Click to pause the waltz',
      hintPlay: 'Click to play music',
    },
    intro: {
      enterAttic: 'Enter the attic',
      retroSound: 'Retro sound',
      soundHint: 'Trapdoor, creaky stairs and soft ambient music',
      soundStateOn: 'ON',
      soundStateOff: 'OFF',
      skipIntro: 'Skip intro (ESC)',
      skipToClassic: 'Skip to Classic Mode',
      controlsHint: 'WASD / Arrows or click the floor to move · Space to jump · Click any box to open it',
      touchControlsHint: 'Tap a box to open it · Tap the floor to walk · Tap the character',
    },
    trapdoor: {
      replayIntro: '↺ Replay intro',
    },
    player: {
      name: 'Mario',
      greeting: 'Hi! Welcome to my attic. Open a box.',
      pokes: [
        'Every box holds a piece of my story.',
        'Everything you see here is drawn with code.',
        'Clean code and small commits: my creed.',
        'Hiring for your team? Try box 2.',
      ],
      lightOn: 'Lights on! The boxes look better now.',
      lightOff: 'Night mode: perfect for debugging.',
      musicOn: '♪ My coding waltz is back.',
      musicOff: 'Quiet now. Focus mode.',
      explored: 'All 4 boxes opened! Thanks for visiting.',
    },
    boxes: {
      close: 'Close box',
      visited: 'Visited',
      interactPrompt: '[E] Open',
      educationSubtitle: 'Academic background & certifications',
      experienceSubtitle: 'Software engineering career timeline',
      hobbiesSubtitle: 'Personal inventory · Select an item to inspect',
      viewRepo: 'Code',
      viewDemo: 'Visit site',
    },
    classic: {
      backToAttic: 'Explore the 3D Attic',
      sections: {
        education: 'Education',
        experience: 'Work Experience',
        projects: 'Projects',
        hobbies: 'Hobbies & Personal Side',
      },
      indexLabel: 'Index',
      contactLabel: 'Direct contact',
      contactTitle: "Let's talk",
      footerNote: 'Same content as the 3D Attic, without downloading a single byte of 3D.',
    },
    papers: {
      stamp: 'File',
      downloadCv: 'Download CV (PDF)',
      cvHint: 'The full version, ready to print.',
    },
    fallback: {
      title: 'Classic view enabled.',
      unsupported: "This device has no WebGL available, so the 3D attic can't be shown. All the content is right here.",
      crashed: 'The 3D attic failed to load in this browser. Here is the same information in the classic view.',
      dismiss: 'Dismiss notice',
    },
    scene: {
      pullCord: 'Pull the cord',
    },
    rpg: {
      slotsLabel: 'Inventory slots',
      stageLabel: 'Inspection stage',
      holdingCaption: 'Mario inspects: {item}',
      inspect: 'Inspect',
      previous: 'Previous item',
      next: 'Next item',
      position: 'Item {current} of {total}',
      keyboardHint: '← / → to switch',
      attributesLabel: 'Item attributes',
      attributes: {
        category: 'Type',
        ritual: 'Ritual',
        effect: 'Effect',
      },
    },
    crt: {
      model: 'MC-84 Holo-Term',
      powerLabel: 'Power',
      powerOn: 'Power on the terminal',
      powerOff: 'Power off the terminal',
      statusBooting: 'Warming up the tube…',
      statusOnline: 'Projection live',
      standby: 'Terminal on standby',
      standbyHint: 'Press Power to project the work',
      hologramsLabel: 'Project holograms',
      keyboardHint: 'Use ← → to switch project',
      previous: 'Previous project',
      next: 'Next project',
      position: 'Project {current} of {total}',
      stackLabel: 'Tech stack',
      statusLabel: 'Project status',
      highlightsLabel: 'Technical highlights',
      logoAlt: '{name} logo',
      openRepo: 'Code on GitHub',
      openDemo: 'Live site',
    },
  },
};
