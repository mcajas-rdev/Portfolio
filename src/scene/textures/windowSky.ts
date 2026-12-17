import * as THREE from 'three';

/**
 * Living pixel landscape behind the back-wall window, repainted at a retro ~10 fps by AtticWindow.
 * Day (bulb on): blue sky, sun, 3 clouds drifting left → right with a clean wrap, green hills and a
 * tiny farmhouse. Night (bulb off): deep sky, crescent moon, twinkling stars with their own phases,
 * an occasional diagonal shooting star (every ~6.5–9.5 s) and the farmhouse window lit.
 *
 * One 48×40 canvas (pane aspect 1.3 × 1.1), NearestFilter, no mipmaps: repainting it is a few
 * hundred `fillRect`s and one tiny texture upload per tick, 0 extra draw calls.
 */
const W = 48;
const H = 40;

type Sprite = readonly string[];

const CLOUD_BIG: Sprite = [
  '....WWW.......',
  '..WWWWWWW.WW..',
  '.WWWWWWWWWWWW.',
  'WWWWWWWWWWWWWW',
  '.SSSSSSSSSSSS.',
];
const CLOUD_SMALL: Sprite = ['..WWW...', '.WWWWWW.', 'WWWWWWWW', '.SSSSSS.'];

/** Drift in canvas pixels per second; each cloud wraps once fully off the right edge. */
const CLOUDS: readonly { sprite: Sprite; x0: number; y: number; speed: number }[] = [
  { sprite: CLOUD_BIG, x0: 6, y: 6, speed: 1.1 },
  { sprite: CLOUD_SMALL, x0: 30, y: 13, speed: 1.7 },
  { sprite: CLOUD_SMALL, x0: 20, y: 2, speed: 0.7 },
];

const DAY_SKY = ['#4f9be0', '#5ca6e5', '#6fb3ea', '#86c2ef', '#a6d5f5'] as const;
const NIGHT_SKY = ['#0b1330', '#0f1a3f', '#14224f', '#1a2b5f', '#1f3168'] as const;

const SHOOTING_PERIOD = 8;
const SHOOTING_DURATION = 0.7;
const SHOOTING_TRAIL = ['#ffffff', '#f8fafc', '#e0e7ff', '#c7d2fe', '#a5b4fc', '#818cf8', '#6366f1'] as const;

/** Deterministic 0…1 hash (same sky on every visit, different shooting star every cycle). */
function hash(n: number, salt: number): number {
  let h = Math.imul(n ^ salt, 0x9e3779b1);
  h ^= h >>> 15;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

const BACK_HILL_TOP = Array.from({ length: W }, (_, x) => 26 + Math.round(4 * Math.cos((x - 33) / 6.5)));
const FRONT_HILL_TOP = Array.from({ length: W }, (_, x) => 32 + Math.round(3 * Math.cos((x - 10) / 6)));
const HOUSE_X = 31;

interface Star {
  x: number;
  y: number;
  phase: number;
  speed: number;
  /** "Plus" stars get a 4-pixel halo at their brightest. */
  big: boolean;
}

const STARS: readonly Star[] = Array.from({ length: 26 }, (_, i) => {
  let x = Math.floor(hash(i, 11) * W);
  const y = Math.floor(hash(i, 23) * 22);
  // Keep the moon clear
  if (x > 33 && x < 44 && y < 12) x = (x + 18) % W;
  return { x, y, phase: hash(i, 37) * Math.PI * 2, speed: 1.4 + hash(i, 41) * 2.4, big: i % 9 === 0 };
});

/** Crescent: a disc minus an offset disc, computed once. */
const MOON_PIXELS: readonly [number, number][] = (() => {
  const pixels: [number, number][] = [];
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const inside = (x - 3.5) ** 2 + (y - 3.5) ** 2 <= 3.8 ** 2;
      const bite = (x - 5.6) ** 2 + (y - 2.4) ** 2 <= 3.4 ** 2;
      if (inside && !bite) pixels.push([x, y]);
    }
  }
  return pixels;
})();

export interface WindowSky {
  texture: THREE.CanvasTexture;
  /** Repaints the landscape at `time` (seconds of animation) and flags the texture for upload. */
  paint: (time: number, night: boolean) => void;
  dispose: () => void;
}

export function createWindowSky(): WindowSky {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable for the attic window');

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;

  const px = (color: string, x: number, y: number, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  const stamp = (sprite: Sprite, colors: Readonly<Record<string, string>>, ox: number, oy: number) => {
    sprite.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = colors[row[x]];
        if (color) px(color, ox + x, oy + y);
      }
    });
  };

  const paintSky = (bands: readonly string[]) => {
    const band = Math.ceil(30 / bands.length);
    bands.forEach((color, i) => px(color, 0, i * band, W, band));
  };

  const paintLand = (night: boolean) => {
    const back = night ? { fill: '#10302d', edge: '#1f4a45' } : { fill: '#3fae55', edge: '#1f6f35' };
    const front = night ? { fill: '#0a1f1c', edge: '#173a35' } : { fill: '#2f8f43', edge: '#164e27' };
    for (let x = 0; x < W; x++) {
      px(back.fill, x, BACK_HILL_TOP[x], 1, H - BACK_HILL_TOP[x]);
      px(back.edge, x, BACK_HILL_TOP[x]);
    }
    // Farmhouse on the back hill: its window glows at night
    const base = BACK_HILL_TOP[HOUSE_X + 2];
    px(night ? '#1c1512' : '#b45309', HOUSE_X, base - 5, 5, 2);
    px(night ? '#14201e' : '#fef3c7', HOUSE_X, base - 3, 5, 3);
    px(night ? '#fbbf24' : '#60a5fa', HOUSE_X + 1, base - 2);
    px(night ? '#14201e' : '#7c2d12', HOUSE_X + 3, base - 2, 1, 2);
    for (let x = 0; x < W; x++) {
      px(front.fill, x, FRONT_HILL_TOP[x], 1, H - FRONT_HILL_TOP[x]);
      px(front.edge, x, FRONT_HILL_TOP[x]);
    }
  };

  const paintDay = (time: number) => {
    paintSky(DAY_SKY);
    // Sun with slow alternating rays
    const rays = Math.floor(time / 0.8) % 2 === 0;
    px('#fde68a', 6, 4, 5, 5);
    px('#fef9c3', 7, 5, 3, 3);
    if (rays) {
      px('#fde68a', 8, 2);
      px('#fde68a', 8, 10);
      px('#fde68a', 4, 6);
      px('#fde68a', 12, 6);
    } else {
      px('#fde68a', 5, 3);
      px('#fde68a', 11, 3);
      px('#fde68a', 5, 9);
      px('#fde68a', 11, 9);
    }
    for (const cloud of CLOUDS) {
      const width = cloud.sprite[0].length;
      const x = Math.floor(((cloud.x0 + cloud.speed * time) % (W + width)) - width);
      stamp(cloud.sprite, { W: '#ffffff', S: '#d4e6f5' }, x, cloud.y);
    }
    paintLand(false);
  };

  const paintNight = (time: number) => {
    paintSky(NIGHT_SKY);
    for (const star of STARS) {
      const b = 0.5 + 0.5 * Math.sin(time * star.speed + star.phase);
      if (b < 0.15) continue;
      px(b > 0.75 ? '#fffbeb' : b > 0.4 ? '#c7d2fe' : '#5b6aa8', star.x, star.y);
      if (star.big && b > 0.6) {
        px('#a5b4fc', star.x - 1, star.y);
        px('#a5b4fc', star.x + 1, star.y);
        px('#a5b4fc', star.x, star.y - 1);
        px('#a5b4fc', star.x, star.y + 1);
      }
    }
    for (const [x, y] of MOON_PIXELS) px('#fef3c7', 35 + x, 3 + y);

    // Occasional shooting star: one per cycle, random start and delay inside the cycle
    const cycle = Math.floor(time / SHOOTING_PERIOD);
    const local = time - cycle * SHOOTING_PERIOD - (0.5 + hash(cycle, 53) * 1.5);
    if (local >= 0 && local < SHOOTING_DURATION) {
      const p = local / SHOOTING_DURATION;
      const sx = 18 + hash(cycle, 59) * 18;
      const sy = 1 + hash(cycle, 61) * 5;
      // Bright head, long fading tail that shrinks as the meteor burns out
      const length = p > 0.7 ? Math.ceil(SHOOTING_TRAIL.length * (1 - p) / 0.3) : SHOOTING_TRAIL.length;
      for (let i = 0; i < length; i++) {
        px(SHOOTING_TRAIL[i], Math.round(sx - 24 * p + i * 1.8), Math.round(sy + 13 * p - i));
      }
    }
    paintLand(true);
  };

  return {
    texture,
    paint: (time, night) => {
      if (night) paintNight(time);
      else paintDay(time);
      texture.needsUpdate = true;
    },
    dispose: () => texture.dispose(),
  };
}
