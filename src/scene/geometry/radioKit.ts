import * as THREE from 'three';
import { mergeVoxelBoxes, type VoxelBox } from '@/scene/geometry/voxelGeometry';

/*
 * 80s voxel boombox, ~0.52 wide × 0.30 tall × 0.22 deep. Local frame: origin on the bench top under
 * the centre, +Y up, +Z out of the front (speakers, cassette window), +X to the radio's right.
 */
const W = 0.52;
const D = 0.22;
const FEET = 0.02;
const BODY_H = 0.26;
const TOP = FEET + BODY_H;
const FRONT = D / 2;
const MID_Y = FEET + BODY_H / 2;

const CHASSIS = '#6b7581';
const TRIM = '#31363d';
const SILVER = '#c4c9cd';
const GRILLE = '#1d2024';
const KEY = '#ece3d0';
const KEY_RED = '#a3473c';
const DIAL = '#d69b45';

/** Cassette window centre (local): the reels spin in it. */
export const RADIO_WINDOW = { y: MID_Y + 0.025, z: FRONT + 0.013, reelX: 0.032 } as const;
/** Status LED position (local). */
export const RADIO_LED_POSITION: [number, number, number] = [0.055, MID_Y + 0.085, FRONT + 0.008];
/** Where the floating notes are born (local): just above the handle. */
export const RADIO_NOTES_ORIGIN = { y: TOP + 0.12, z: 0.02 } as const;

function speaker(side: -1 | 1): VoxelBox[] {
  const x = side * 0.165;
  return [
    { size: [0.165, 0.165, 0.01], position: [x, MID_Y, FRONT + 0.005], tint: SILVER },
    { size: [0.135, 0.135, 0.012], position: [x, MID_Y, FRONT + 0.008], tint: GRILLE },
    // Two grille slats and the cone cap: reads as a speaker from across the room
    { size: [0.135, 0.008, 0.014], position: [x, MID_Y + 0.035, FRONT + 0.009], tint: TRIM },
    { size: [0.135, 0.008, 0.014], position: [x, MID_Y - 0.035, FRONT + 0.009], tint: TRIM },
    { size: [0.045, 0.045, 0.018], position: [x, MID_Y, FRONT + 0.011], tint: SILVER },
  ];
}

const KEY_X = [-0.105, -0.035, 0.035, 0.105];

const BODY_BOXES: VoxelBox[] = [
  // Chassis on two feet
  { size: [W, BODY_H, D], position: [0, MID_Y, 0], tint: CHASSIS },
  { size: [0.07, FEET, 0.16], position: [-0.19, FEET / 2, 0], tint: TRIM },
  { size: [0.07, FEET, 0.16], position: [0.19, FEET / 2, 0], tint: TRIM },
  // Speakers
  ...speaker(-1),
  ...speaker(1),
  // Cassette deck: silver panel, dark window, tuner dial strip
  { size: [0.15, 0.2, 0.01], position: [0, MID_Y, FRONT + 0.005], tint: SILVER },
  { size: [0.118, 0.07, 0.012], position: [0, RADIO_WINDOW.y, FRONT + 0.007], tint: GRILLE },
  { size: [0.118, 0.022, 0.012], position: [0, MID_Y - 0.06, FRONT + 0.007], tint: DIAL },
  // Piano keys on the top bar (one red)
  { size: [0.3, 0.016, 0.09], position: [0, TOP + 0.008, 0.03], tint: TRIM },
  ...KEY_X.map(
    (x, i): VoxelBox => ({ size: [0.055, 0.022, 0.06], position: [x, TOP + 0.027, 0.04], tint: i === 1 ? KEY_RED : KEY }),
  ),
  // Carry handle
  { size: [0.03, 0.07, 0.03], position: [-0.21, TOP + 0.035, -0.045], tint: TRIM },
  { size: [0.03, 0.07, 0.03], position: [0.21, TOP + 0.035, -0.045], tint: TRIM },
  { size: [0.45, 0.026, 0.036], position: [0, TOP + 0.083, -0.045], tint: SILVER },
  // Thin telescopic antenna leaning back from the right shoulder
  { size: [0.026, 0.026, 0.026], position: [0.235, TOP + 0.013, -0.085], tint: SILVER },
  { size: [0.01, 0.34, 0.01], position: [0.27, TOP + 0.17, -0.115], rotation: [-0.18, 0, -0.22], tint: SILVER },
];

/** Tape reel: light spool with a dark hub (spins in the cassette window, 2 instances). */
const REEL_BOXES: VoxelBox[] = [
  { size: [0.036, 0.036, 0.006], position: [0, 0, 0], tint: KEY },
  { size: [0.014, 0.014, 0.01], position: [0, 0, 0.001], tint: TRIM },
  { size: [0.04, 0.008, 0.008], position: [0, 0, 0], tint: KEY },
];

/** 16×16 pixel notes, `#` ink: ♪ in the left half of the atlas, ♫ in the right half. */
const NOTE_ART: readonly (readonly string[])[] = [
  [
    '................',
    '........##......',
    '........###.....',
    '........#.##....',
    '........#..##...',
    '........#...#...',
    '........#.......',
    '........#.......',
    '........#.......',
    '........#.......',
    '.....####.......',
    '....#####.......',
    '....#####.......',
    '.....###........',
    '................',
    '................',
  ],
  [
    '................',
    '.....#########..',
    '.....#########..',
    '.....#.......#..',
    '.....#.......#..',
    '.....#.......#..',
    '.....#.......#..',
    '.....#.......#..',
    '.....#.......#..',
    '..####....####..',
    '.#####...#####..',
    '.#####...#####..',
    '..###.....###...',
    '................',
    '................',
    '................',
  ],
];

function createNotesAtlas(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable for the radio notes');
  NOTE_ART.forEach((rows, glyph) => {
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] !== '#') continue;
        // Dark drop shadow first, then the ink: legible over lit and dark walls alike
        ctx.fillStyle = 'rgba(28, 20, 12, 0.85)';
        ctx.fillRect(glyph * 16 + x + 1, y + 1, 1, 1);
      }
    });
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] !== '#') continue;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(glyph * 16 + x, y, 1, 1);
      }
    });
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.repeat.set(0.5, 1);
  return texture;
}

/** Note tints, one per floating note (warm amber / phosphor green / soft cream). */
const NOTE_COLORS = ['#fbbf24', '#6ee7b7', '#fde7c0'] as const;
export const RADIO_NOTE_COUNT = NOTE_COLORS.length;

export interface RadioKit {
  body: THREE.BufferGeometry;
  bodyMaterial: THREE.MeshStandardMaterial;
  reel: THREE.BufferGeometry;
  reelMaterial: THREE.MeshStandardMaterial;
  led: THREE.BufferGeometry;
  ledMaterial: THREE.MeshStandardMaterial;
  noteMaterials: THREE.SpriteMaterial[];
  dispose: () => void;
}

/** Every GPU resource of the radio, created once and released together (see useDisposable). */
export function createRadioKit(): RadioKit {
  const body = mergeVoxelBoxes(BODY_BOXES, 1);
  const reel = mergeVoxelBoxes(REEL_BOXES, 1);
  const led = new THREE.BoxGeometry(0.022, 0.022, 0.012);
  // Faint self-light: keeps the boombox readable in the dim workbench corner (and with the bulb off)
  const bodyMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.6,
    metalness: 0.05,
    emissive: '#3a3328',
    emissiveIntensity: 0.3,
  });
  const reelMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  const ledMaterial = new THREE.MeshStandardMaterial({ color: '#0f2a20', emissive: '#34d399', emissiveIntensity: 0.15 });

  const quarterNote = createNotesAtlas();
  const beamedNotes = quarterNote.clone();
  beamedNotes.offset.set(0.5, 0);
  const atlases = [quarterNote, beamedNotes];
  const noteMaterials = NOTE_COLORS.map(
    (color, i) =>
      new THREE.SpriteMaterial({ map: atlases[i % 2], color, transparent: true, opacity: 0, depthWrite: false, fog: false }),
  );

  return {
    body,
    bodyMaterial,
    reel,
    reelMaterial,
    led,
    ledMaterial,
    noteMaterials,
    dispose: () => {
      for (const resource of [body, reel, led, bodyMaterial, reelMaterial, ledMaterial, ...noteMaterials, ...atlases]) {
        resource.dispose();
      }
    },
  };
}
