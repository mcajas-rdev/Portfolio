import type { HobbyItem } from '@/types/portfolio';

export const hobbies: HobbyItem[] = [
  {
    id: 'friends-family',
    title: {
      es: 'Amigos y Familia',
      en: 'Friends & Family',
    },
    subtitle: {
      es: 'Mi motor fuera de la pantalla',
      en: 'My anchor outside the screen',
    },
    description: {
      es: 'El mejor código sale cuando desconectas bien. Pasar tiempo con los míos es lo que me recarga las pilas cada semana.',
      en: 'The best code comes when you disconnect well. Spending time with friends and family recharges me every week.',
    },
    accentColor: '#f43f5e',
    voxelModelId: 'friends-frame',
    attributes: {
      category: { es: 'Objeto clave', en: 'Key item' },
      ritual: { es: 'Fines de semana y sobremesas largas', en: 'Weekends and long after-dinner chats' },
      effect: { es: '+100 de energía · Restaura la moral', en: '+100 energy · Restores morale' },
    },
  },
  {
    id: 'gym',
    title: {
      es: 'Gimnasio',
      en: 'Gym & Strength',
    },
    subtitle: {
      es: 'Constancia y disciplina diaria',
      en: 'Consistency & daily discipline',
    },
    description: {
      es: 'Entrenar fuerza me ayuda a despejar la cabeza después de horas de arquitectura y debugging. Progresión medible, igual que en ingeniería.',
      en: 'Strength training clears my head after hours of architecture and debugging. Measurable progression, just like engineering.',
    },
    accentColor: '#f59e0b',
    voxelModelId: 'dumbbell',
    attributes: {
      category: { es: 'Equipo de fuerza', en: 'Strength gear' },
      ritual: { es: '4–5 sesiones por semana', en: '4–5 sessions a week' },
      effect: { es: '+Constancia · Despeja la mente', en: '+Consistency · Clears the mind' },
    },
  },
  {
    id: 'padel',
    title: {
      es: 'Pádel',
      en: 'Padel',
    },
    subtitle: {
      es: 'Reflejos, estrategia y equipo',
      en: 'Reflexes, strategy & teamwork',
    },
    description: {
      es: 'Un partido de pádel con amigos combina competición sana, comunicación en pareja y táctica en cada punto.',
      en: 'A padel match with friends blends healthy competition, partner communication, and tactics on every point.',
    },
    accentColor: '#22c55e',
    voxelModelId: 'padel-racket',
    attributes: {
      category: { es: 'Arma de equipo', en: 'Team weapon' },
      ritual: { es: 'Partidos con amigos al caer la tarde', en: 'Matches with friends at sunset' },
      effect: { es: '+Reflejos · +Comunicación', en: '+Reflexes · +Communication' },
    },
  },
  {
    id: 'gaming-tech',
    title: {
      es: 'Informática y Videojuegos',
      en: 'Computing & Video Games',
    },
    subtitle: {
      es: 'Donde empezó todo',
      en: 'Where it all started',
    },
    description: {
      es: 'Los videojuegos clásicos (como Mario y compañía) despertaron mi curiosidad por entender cómo funcionaba el software por dentro — y por eso existe este desván.',
      en: 'Classic games (like Mario and friends) sparked my curiosity for how software works under the hood — which is why this attic exists.',
    },
    accentColor: '#38bdf8',
    voxelModelId: 'retro-gamepad',
    attributes: {
      category: { es: 'Reliquia de origen', en: 'Origin relic' },
      ritual: { es: 'Desde la infancia, sin pausa', en: 'Since childhood, never paused' },
      effect: { es: 'Desbloquea la curiosidad por el código', en: 'Unlocks curiosity for code' },
    },
  },
];
