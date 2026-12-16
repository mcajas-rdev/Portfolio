import * as THREE from 'three';
import type { BoxId } from '@/types/portfolio';

/**
 * Procedural pixel-art textures for the voxel attic (~0 KB of external assets).
 *
 * Every texture is a tiny (≤ 32×32) canvas drawn pixel by pixel with a seeded PRNG,
 * so the art is deterministic across reloads. All of them use NearestFilter (no mipmaps)
 * and SRGBColorSpace, the Paper Mario / HD-2D pixel look described in docs/ARCHITECTURE.md.
 */

export interface AtticTextures {
  floor: THREE.CanvasTexture;
  wall: THREE.CanvasTexture;
  beam: THREE.CanvasTexture;
  crate: THREE.CanvasTexture;
  rug: THREE.CanvasTexture;
  cobweb: THREE.CanvasTexture;
  windowDay: THREE.CanvasTexture;
  windowNight: THREE.CanvasTexture;
  windowLight: THREE.CanvasTexture;
  lightCone: THREE.CanvasTexture;
  glow: THREE.CanvasTexture;
  star: THREE.CanvasTexture;
  emblems: Record<BoxId, THREE.CanvasTexture>;
}

/** UV rectangle (u0, v0, u1, v1) inside a texture, used to skin thin box faces with a flat colour. */
export type UvRect = readonly [number, number, number, number];

type Rng = () => number;
type Palette = Readonly<Record<string, string>>;
type Sprite = readonly string[];

interface PixelTextureOptions {
  width: number;
  height: number;
  seed?: number;
  tiling?: boolean;
}

// ---------------------------------------------------------------------------
// Low-level helpers
// ---------------------------------------------------------------------------

/** Mulberry32: tiny deterministic PRNG so procedural art never changes between reloads. */
function createRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng: Rng, max: number): number {
  return Math.floor(rng() * max);
}

/** Lightens (amount > 0) or darkens (amount < 0) a `#rrggbb` colour. */
function shade(hex: string, amount: number): string {
  const value = Number.parseInt(hex.slice(1), 16);
  const channel = (c: number) =>
    Math.round(amount >= 0 ? c + (255 - c) * amount : c * (1 + amount));
  const r = channel((value >> 16) & 0xff);
  const g = channel((value >> 8) & 0xff);
  const b = channel(value & 0xff);
  return `rgb(${r},${g},${b})`;
}

function px(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/** Horizontal run that wraps around the canvas edge, keeping tiling textures seamless. */
function wrappedRun(
  ctx: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  length: number,
  width: number,
) {
  const first = Math.min(length, width - x);
  px(ctx, color, x, y, first, 1);
  if (first < length) px(ctx, color, 0, y, length - first, 1);
}

function stampSprite(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite,
  palette: Palette,
  ox: number,
  oy: number,
) {
  sprite.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = palette[row[x]];
      if (color) px(ctx, color, ox + x, oy + y);
    }
  });
}

/** Bresenham line, for crisp 1px cobweb threads. */
function pixelLine(
  ctx: CanvasRenderingContext2D,
  color: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
) {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    px(ctx, color, x, y);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

/** Converts a pixel rectangle of a canvas into a UV rect (canvas textures are flipped in Y). */
function pixelRectToUv(
  width: number,
  height: number,
  x: number,
  y: number,
  w: number,
  h: number,
): UvRect {
  return [x / width, 1 - (y + h) / height, (x + w) / width, 1 - y / height];
}

function createPixelTexture(
  { width, height, seed = 1, tiling = false }: PixelTextureOptions,
  paint: (ctx: CanvasRenderingContext2D, rng: Rng) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable for pixel textures');
  ctx.imageSmoothingEnabled = false;
  paint(ctx, createRng(seed));

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  if (tiling) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
  }
  return texture;
}

// ---------------------------------------------------------------------------
// Wood
// ---------------------------------------------------------------------------

interface PlankStyle {
  size: number;
  plankHeight: number;
  tones: readonly string[];
  seam: string;
  highlight: string;
  grainDark: string;
  grainLight: string;
  nail?: string;
}

function paintPlanks(ctx: CanvasRenderingContext2D, rng: Rng, style: PlankStyle) {
  const { size, plankHeight, tones, seam, highlight, grainDark, grainLight, nail } = style;
  const rows = size / plankHeight;

  for (let r = 0; r < rows; r++) {
    const y0 = r * plankHeight;
    px(ctx, tones[r % tones.length], 0, y0, size, plankHeight);
    px(ctx, highlight, 0, y0, size, 1);
    px(ctx, seam, 0, y0 + plankHeight - 1, size, 1);

    // Grain streaks running along the plank
    for (let i = 0; i < size * 0.6; i++) {
      const gy = y0 + 1 + randInt(rng, plankHeight - 2);
      wrappedRun(ctx, rng() < 0.55 ? grainDark : grainLight, randInt(rng, size), gy, 2 + randInt(rng, 4), size);
    }

    // Occasional knot
    if (rng() < 0.6) {
      const kx = randInt(rng, size - 2);
      const ky = y0 + 2 + randInt(rng, Math.max(1, plankHeight - 4));
      px(ctx, grainDark, kx, ky, 2, 1);
      px(ctx, seam, kx + 1, ky);
    }

    // Staggered end joint; pixel nails on every other plank keep the floor from reading as bricks
    const jointX = (r * 13 + 5) % size;
    px(ctx, seam, jointX, y0 + 1, 1, plankHeight - 2);
    if (nail && r % 2 === 0) {
      for (const nx of [(jointX + 2) % size, (jointX - 2 + size) % size]) {
        px(ctx, nail, nx, y0 + 2);
        px(ctx, nail, nx, y0 + plankHeight - 3);
      }
    }
  }
}

function createFloorTexture() {
  return createPixelTexture({ width: 32, height: 32, seed: 11, tiling: true }, (ctx, rng) =>
    paintPlanks(ctx, rng, {
      size: 32,
      plankHeight: 8,
      // Deeper, slightly cooler oak than the crates so the 4 boxes pop against the floor
      tones: ['#6f4a2c', '#654227', '#77512f', '#6a452a'],
      seam: '#2e1b0e',
      highlight: '#86603a',
      grainDark: '#553620',
      grainLight: '#7f5935',
      nail: '#a08058',
    }),
  );
}

function createWallTexture() {
  return createPixelTexture({ width: 32, height: 32, seed: 23, tiling: true }, (ctx, rng) =>
    paintPlanks(ctx, rng, {
      size: 32,
      plankHeight: 8,
      tones: ['#5a3a22', '#523420', '#613f26', '#4d311d'],
      seam: '#24150b',
      highlight: '#6e4a2e',
      grainDark: '#432a18',
      grainLight: '#684429',
    }),
  );
}

function createBeamTexture() {
  return createPixelTexture({ width: 16, height: 16, seed: 37, tiling: true }, (ctx, rng) => {
    const tones = ['#4a2e1a', '#45291a', '#52331d'];
    for (let y = 0; y < 16; y++) px(ctx, tones[randInt(rng, tones.length)], 0, y, 16, 1);
    for (let i = 0; i < 14; i++) {
      wrappedRun(ctx, rng() < 0.6 ? '#33200f' : '#5e3b22', randInt(rng, 16), randInt(rng, 16), 3 + randInt(rng, 6), 16);
    }
    px(ctx, '#2a190c', 4 + randInt(rng, 8), 4 + randInt(rng, 8), 2, 1);
  });
}

/** Retro wooden crate face inspired by the `DEV` crate in public/brand/logo.jpeg. */
function createCrateTexture() {
  return createPixelTexture({ width: 32, height: 32, seed: 41 }, (ctx, rng) => {
    // Inner planks
    const tones = ['#a8692f', '#9c5f2a', '#b07236', '#a1642c'];
    const plankRows: Array<[number, number]> = [
      [3, 6],
      [9, 7],
      [16, 6],
      [22, 7],
    ];
    plankRows.forEach(([y, h], i) => {
      px(ctx, tones[i], 3, y, 26, h);
      px(ctx, shade(tones[i], 0.18), 3, y, 26, 1);
      px(ctx, '#5b3416', 3, y + h - 1, 26, 1);
      for (let g = 0; g < 9; g++) {
        px(ctx, rng() < 0.6 ? '#83501f' : '#bf8240', 3 + randInt(rng, 23), y + 1 + randInt(rng, h - 2), 2 + randInt(rng, 3), 1);
      }
    });

    // Darker perimeter frame with bevel
    const frame = '#6b3e1b';
    px(ctx, frame, 0, 0, 32, 3);
    px(ctx, frame, 0, 29, 32, 3);
    px(ctx, frame, 0, 0, 3, 32);
    px(ctx, frame, 29, 0, 3, 32);
    px(ctx, '#7d4a22', 1, 1, 30, 1);
    px(ctx, '#7d4a22', 1, 1, 1, 30);
    px(ctx, '#3a200d', 0, 0, 32, 1);
    px(ctx, '#3a200d', 0, 31, 32, 1);
    px(ctx, '#3a200d', 0, 0, 1, 32);
    px(ctx, '#3a200d', 31, 0, 1, 32);
    px(ctx, '#4a2a12', 3, 3, 26, 1);
    px(ctx, '#4a2a12', 3, 28, 26, 1);

    // Pixel nails on the frame
    const nails: Array<[number, number]> = [
      [1, 1], [29, 1], [1, 29], [29, 29], [15, 1], [15, 29], [1, 15], [29, 15],
    ];
    for (const [x, y] of nails) {
      px(ctx, '#d6d3d1', x, y, 2, 2);
      px(ctx, '#78716c', x + 1, y + 1);
    }
  });
}

/** Flat frame-coloured strip of the crate texture (no nails) for thin lid edges. */
export const CRATE_FRAME_UV: UvRect = pixelRectToUv(32, 32, 4, 1, 8, 1);

// ---------------------------------------------------------------------------
// Box emblems
// ---------------------------------------------------------------------------

const GRAD_CAP: Sprite = [
  '.......KK.......',
  '.....KKCCKK.....',
  '...KKCCCCCCKK...',
  '.KKCCCCCCCCCCKK.',
  'KCCCCCCCCCCCCCCK',
  '.KKCCCCCCCCCCKKT',
  '...KKCCCCCCKK..T',
  '....KCKKKKCK...T',
  '....KCCCCCCK..TT',
  '....KCCCCCCK..TT',
  '.....KKKKKK.....',
];

const BRIEFCASE: Sprite = [
  '......KKKK......',
  '.....K....K.....',
  '.KKKKKKKKKKKKKK.',
  'KBBBBBBBBBBBBBBK',
  'KBBBBBBBBBBBBBBK',
  'KBBBBBBGGBBBBBBK',
  'KKKKKKKGGKKKKKKK',
  'KBBBBBBBBBBBBBBK',
  'KBBBBBBBBBBBBBBK',
  'KBBBBBBBBBBBBBBK',
  '.KKKKKKKKKKKKKK.',
];

const CRT_MONITOR: Sprite = [
  '.KKKKKKKKKKKKKK.',
  'KGGGGGGGGGGGGGGK',
  'KGSSSSSSSSSSSSGK',
  'KGSLSSSSSSSSSSGK',
  'KGSSLSSSSSSSSSGK',
  'KGSLSSLLLSSSSSGK',
  'KGSSSSSSSSSSSSGK',
  'KGGGGGGGGGGGGGGK',
  '.KKKKKKGGKKKKKK.',
  '......KGGK......',
  '....KKKKKKKK....',
];

const PIXEL_STAR: Sprite = [
  '.......K.......',
  '......KYK......',
  '......KYK......',
  '.....KYYYK.....',
  'KKKKKKYYYKKKKKK',
  'KYYYYYYWYYYYYYK',
  '.KYYYYYYYYYYYK.',
  '..KYYYYYYYYYK..',
  '...KYYYYYYYK...',
  '..KYYYYKYYYYK..',
  '..KYYYK.KYYYK..',
  '.KYYK.....KYYK.',
  '.KKK.......KKK.',
];

interface EmblemStyle {
  plate: string;
  border: string;
  sprite: Sprite;
  palette: Palette;
}

const EMBLEM_STYLES: Record<BoxId, EmblemStyle> = {
  education: {
    plate: '#f2a516',
    border: '#78350f',
    sprite: GRAD_CAP,
    palette: { K: '#0f172a', C: '#334155', T: '#fde047' },
  },
  experience: {
    plate: '#c87533',
    border: '#5c2a0e',
    sprite: BRIEFCASE,
    palette: { K: '#1c1009', B: '#4a2c17', G: '#fbbf24' },
  },
  projects: {
    plate: '#0f766e',
    border: '#042f2e',
    sprite: CRT_MONITOR,
    palette: { K: '#0c0a09', G: '#d6d3d1', S: '#022c22', L: '#34d399' },
  },
  hobbies: {
    plate: '#f43f5e',
    border: '#881337',
    sprite: PIXEL_STAR,
    palette: { K: '#4c0519', Y: '#fde047', W: '#fffbeb' },
  },
};

function createEmblemTexture(style: EmblemStyle, seed: number) {
  return createPixelTexture({ width: 32, height: 24, seed }, (ctx) => {
    px(ctx, style.border, 0, 0, 32, 24);
    px(ctx, style.plate, 2, 2, 28, 20);
    px(ctx, shade(style.plate, 0.3), 2, 2, 28, 1);
    px(ctx, shade(style.plate, 0.3), 2, 2, 1, 20);
    px(ctx, shade(style.plate, -0.3), 2, 21, 28, 1);
    px(ctx, shade(style.plate, -0.3), 29, 2, 1, 20);
    for (const [x, y] of [[3, 3], [28, 3], [3, 20], [28, 20]] as const) {
      px(ctx, '#f5f5f4', x, y);
    }
    const spriteWidth = style.sprite[0].length;
    const ox = Math.floor((32 - spriteWidth) / 2);
    const oy = Math.floor((24 - style.sprite.length) / 2);
    stampSprite(ctx, style.sprite, style.palette, ox, oy);
  });
}

/** Solid border strip of an emblem plate, used for the plate's thin side faces. */
export const EMBLEM_BORDER_UV: UvRect = pixelRectToUv(32, 24, 4, 0, 8, 1);

function createStarStickerTexture() {
  return createPixelTexture({ width: 16, height: 16, seed: 5 }, (ctx) => {
    stampSprite(ctx, PIXEL_STAR, { K: '#4c0519', Y: '#fde047', W: '#fffbeb' }, 0, 1);
  });
}

// ---------------------------------------------------------------------------
// Window landscapes (day when the bulb is on, night when it is off)
// ---------------------------------------------------------------------------

const CLOUD: Sprite = ['...WW.....', '.WWWWWW.W.', 'WWWWWWWWWW', '.SSSSSSSS.'];
const MOON: Sprite = ['.MMM.', 'MMM..', 'MM...', 'MMM..', '.MMM.'];

function paintSkyBands(ctx: CanvasRenderingContext2D, bands: readonly string[]) {
  const bandHeight = Math.ceil(24 / bands.length);
  bands.forEach((color, i) => px(ctx, color, 0, i * bandHeight, 32, bandHeight));
}

/** Two rolling retro hills (the "colinas" of the logo), outlined pixel by pixel. */
function paintHills(
  ctx: CanvasRenderingContext2D,
  back: { fill: string; outline: string },
  front: { fill: string; outline: string },
) {
  for (let x = 0; x < 32; x++) {
    const backTop = 15 + Math.round(3 * Math.cos((x - 22) / 4.5));
    px(ctx, back.fill, x, backTop, 1, 24 - backTop);
    px(ctx, back.outline, x, backTop);
  }
  for (let x = 0; x < 32; x++) {
    const frontTop = 19 + Math.round(2.5 * Math.cos((x - 7) / 4));
    px(ctx, front.fill, x, frontTop, 1, 24 - frontTop);
    px(ctx, front.outline, x, frontTop);
  }
}

function createWindowDayTexture() {
  return createPixelTexture({ width: 32, height: 24, seed: 61 }, (ctx) => {
    paintSkyBands(ctx, ['#4f9be0', '#65aee8', '#82c1ef', '#a6d5f5']);
    px(ctx, '#fde68a', 4, 3, 3, 3);
    px(ctx, '#fef9c3', 5, 4);
    stampSprite(ctx, CLOUD, { W: '#ffffff', S: '#d4e6f5' }, 15, 4);
    stampSprite(ctx, CLOUD, { W: '#ffffff', S: '#d4e6f5' }, 2, 10);
    paintHills(ctx, { fill: '#3fae55', outline: '#1f6f35' }, { fill: '#2f8f43', outline: '#164e27' });
  });
}

function createWindowNightTexture() {
  return createPixelTexture({ width: 32, height: 24, seed: 67 }, (ctx, rng) => {
    paintSkyBands(ctx, ['#0b1330', '#111c45', '#18275a', '#1f3168']);
    for (let i = 0; i < 16; i++) {
      px(ctx, rng() < 0.5 ? '#fef9c3' : '#c7d2fe', randInt(rng, 32), randInt(rng, 15));
    }
    // A couple of brighter twinkling "plus" stars
    for (const [x, y] of [[8, 4], [17, 8]] as const) {
      px(ctx, '#fffbeb', x, y);
      px(ctx, '#a5b4fc', x - 1, y);
      px(ctx, '#a5b4fc', x + 1, y);
      px(ctx, '#a5b4fc', x, y - 1);
      px(ctx, '#a5b4fc', x, y + 1);
    }
    stampSprite(ctx, MOON, { M: '#fef3c7' }, 24, 2);
    paintHills(ctx, { fill: '#10302d', outline: '#1f4a45' }, { fill: '#0a1f1c', outline: '#173a35' });
  });
}

/** 2×2 window panes projected on the floor (additive, black = no light). */
function createWindowLightTexture() {
  return createPixelTexture({ width: 16, height: 16, seed: 71 }, (ctx) => {
    px(ctx, '#000000', 0, 0, 16, 16);
    for (const [x, y] of [[1, 1], [9, 1], [1, 9], [9, 9]] as const) {
      px(ctx, '#6b6b6b', x, y, 6, 6);
      px(ctx, '#ffffff', x + 1, y + 1, 4, 4);
    }
  });
}

// ---------------------------------------------------------------------------
// Attic dressing
// ---------------------------------------------------------------------------

function createRugTexture() {
  return createPixelTexture({ width: 32, height: 24, seed: 83 }, (ctx) => {
    px(ctx, '#5b0f12', 0, 0, 32, 24);
    px(ctx, '#b3262a', 1, 1, 30, 22);
    px(ctx, '#e0a526', 2, 2, 28, 20);
    px(ctx, '#9f1d20', 3, 3, 26, 18);

    for (let y = 3; y < 21; y++) {
      for (let x = 3; x < 29; x++) {
        const d = Math.abs(x - 15.5) + Math.abs(y - 11.5);
        if (d >= 7 && d < 8) px(ctx, '#e0a526', x, y);
        else if (d >= 4 && d < 5) px(ctx, '#f2c14e', x, y);
        else if (d < 2) px(ctx, '#2b4a7a', x, y);
        else if (d > 9 && (x + y) % 6 === 0) px(ctx, '#c2453f', x, y);
      }
    }
    for (const [x, y] of [[4, 4], [26, 4], [4, 18], [26, 18]] as const) {
      px(ctx, '#e0a526', x, y, 2, 2);
    }
  });
}

/** Dark outer border of the rug, used for its thin side faces. */
export const RUG_BORDER_UV: UvRect = pixelRectToUv(32, 24, 4, 0, 8, 1);

/**
 * Corner cobweb: radial threads fan out from the top-left corner and sagging spiral threads
 * (pulled toward the corner between radials) connect them; everything else stays transparent.
 */
function createCobwebTexture() {
  return createPixelTexture({ width: 16, height: 16, seed: 89 }, (ctx) => {
    const thread = 'rgba(226,232,240,0.95)';
    const radials: Array<[number, number]> = [[15, 1], [14, 7], [10, 11], [5, 14], [1, 15]];
    for (const [x, y] of radials) pixelLine(ctx, thread, 0, 0, x, y);
    for (const f of [0.3, 0.6, 0.9]) {
      for (let i = 0; i < radials.length - 1; i++) {
        const [ax, ay] = radials[i];
        const [bx, by] = radials[i + 1];
        const sag = 0.82;
        const mx = Math.round(((ax + bx) / 2) * f * sag);
        const my = Math.round(((ay + by) / 2) * f * sag);
        pixelLine(ctx, thread, Math.round(ax * f), Math.round(ay * f), mx, my);
        pixelLine(ctx, thread, mx, my, Math.round(bx * f), Math.round(by * f));
      }
    }
  });
}

/** Vertical stepped gradient for the additive light cone (bright at the bulb, black at the floor). */
function createLightConeTexture() {
  return createPixelTexture({ width: 4, height: 16, seed: 97 }, (ctx) => {
    for (let y = 0; y < 16; y++) {
      const t = 1 - y / 15;
      const level = Math.round(t ** 1.6 * 6) / 6;
      px(ctx, `rgb(${Math.round(255 * level)},${Math.round(236 * level)},${Math.round(190 * level)})`, 0, y, 4, 1);
    }
  });
}

/** Stepped radial glow (white, tinted per box through the material colour). */
function createGlowTexture() {
  return createPixelTexture({ width: 16, height: 16, seed: 101 }, (ctx) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const d = Math.hypot(x - 7.5, y - 7.5) / 8;
        const level = Math.round(Math.max(0, 1 - d) ** 1.2 * 5) / 5;
        const c = Math.round(255 * level);
        px(ctx, `rgb(${c},${c},${c})`, x, y);
      }
    }
  });
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function createAtticTextures(): AtticTextures {
  return {
    floor: createFloorTexture(),
    wall: createWallTexture(),
    beam: createBeamTexture(),
    crate: createCrateTexture(),
    rug: createRugTexture(),
    cobweb: createCobwebTexture(),
    windowDay: createWindowDayTexture(),
    windowNight: createWindowNightTexture(),
    windowLight: createWindowLightTexture(),
    lightCone: createLightConeTexture(),
    glow: createGlowTexture(),
    star: createStarStickerTexture(),
    emblems: {
      education: createEmblemTexture(EMBLEM_STYLES.education, 103),
      experience: createEmblemTexture(EMBLEM_STYLES.experience, 107),
      projects: createEmblemTexture(EMBLEM_STYLES.projects, 109),
      hobbies: createEmblemTexture(EMBLEM_STYLES.hobbies, 113),
    },
  };
}

export function disposeAtticTextures(textures: AtticTextures): void {
  const { emblems, ...shared } = textures;
  for (const texture of Object.values(shared)) texture.dispose();
  for (const texture of Object.values(emblems)) texture.dispose();
}
