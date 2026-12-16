import * as THREE from 'three';

/**
 * Paper Mario / HD-2D player spritesheet.
 *
 * Contract: a `PlayerSheet` is any texture laid out as `PLAYER_SHEET_LAYOUT` describes
 * (32×32 px frames, one animation per row, character facing RIGHT, transparent background).
 * Today it is drawn procedurally in memory; to switch to a hand-made PNG later, load
 * `public/sprites/mario-sheet.png` with the same layout, pass it through `configurePixelSprite`
 * and hand `{ texture, layout }` to PaperPlayer — no changes needed in the component.
 *
 * Design follows public/brand/logo.jpeg: messy dark hair, moustache + goatee, red hoodie with
 * white drawstrings over a dark grey tee, jeans and white sneakers.
 */

export type PlayerAnimation = 'idle' | 'walk' | 'jump' | 'openBox';

export interface PlayerAnimationClip {
  row: number;
  frames: number;
  /** Frames per second for looping clips; 0 = frame picked manually by gameplay state. */
  fps: number;
}

export interface PlayerSheetLayout {
  frameSize: number;
  columns: number;
  rows: number;
  animations: Record<PlayerAnimation, PlayerAnimationClip>;
}

export interface PlayerSheet {
  texture: THREE.Texture;
  layout: PlayerSheetLayout;
}

export const PLAYER_SHEET_LAYOUT: PlayerSheetLayout = {
  frameSize: 32,
  columns: 4,
  rows: 4,
  animations: {
    idle: { row: 0, frames: 2, fps: 2 },
    walk: { row: 1, frames: 4, fps: 10 },
    jump: { row: 2, frames: 2, fps: 0 },
    openBox: { row: 3, frames: 2, fps: 0 },
  },
};

/** Pixel-art sampling for any player sheet (procedural canvas or external PNG). */
export function configurePixelSprite(texture: THREE.Texture, layout: PlayerSheetLayout): void {
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.repeat.set(1 / layout.columns, 1 / layout.rows);
  texture.needsUpdate = true;
}

/**
 * Shows one frame by moving the texture's UV window (no new textures, no material rebuild).
 * Because the shadow `customDepthMaterial` samples the same texture, the shadow follows the frame.
 */
export function setSpriteFrame(sheet: PlayerSheet, animation: PlayerAnimation, frame: number): void {
  const { columns, rows, animations } = sheet.layout;
  const clip = animations[animation];
  const column = Math.min(frame, clip.frames - 1);
  sheet.texture.offset.set(column / columns, 1 - (clip.row + 1) / rows);
}

// ---------------------------------------------------------------------------
// Procedural pixel art
// ---------------------------------------------------------------------------

const C = {
  outline: '#1a1210',
  hair: '#1f1a17',
  hairLight: '#3b302a',
  skin: '#f1b98a',
  skinShade: '#d18f63',
  eye: '#1a1210',
  beard: '#2a1f1a',
  hoodie: '#c81e1e',
  hoodieShade: '#8f1414',
  laces: '#f5f5f4',
  tee: '#374151',
  jeans: '#2f4f8a',
  jeansShade: '#233b69',
  shoe: '#f5f5f4',
  sole: '#78716c',
} as const;

const HEAD_PALETTE: Readonly<Record<string, string>> = {
  O: C.outline,
  H: C.hair,
  h: C.hairLight,
  S: C.skin,
  s: C.skinShade,
  E: C.eye,
  M: C.beard,
};

/** Side/three-quarter head facing right: spiky messy hair, ear, eye, nose, moustache and goatee. */
const HEAD: readonly string[] = [
  '.....O.OO.O....',
  '...OOHOHHOHOO..',
  '..OHHHHHhHHHHO.',
  '.OHHhHHHHHHHHHO',
  '.OHHHHHHHHHHhHO',
  'OHHHHHHHSHHSHHO',
  'OHHHHHSSSSSSSHO',
  'OHHHsSSSSSSESSO',
  'OHHsSSSSSSSESSO',
  '.OHHsSSSSSSSSSSO',
  '.OHSSSSSSMMMMMO',
  '..OSSSSSMMSSMO.',
  '...OOSSSMMMMO..',
  '.....OOOOOO....',
];

type ArmPose = 'down' | 'swingFront' | 'swingBack' | 'up' | 'half' | 'reach';

interface LegPose {
  /** Horizontal offset from the rest position. */
  dx: number;
  /** Pixels the foot is raised from the ground. */
  lift: number;
}

interface PlayerPose {
  /** Vertical offset of head + torso + arms (breathing, bobbing, crouching). */
  bodyY: number;
  headX: number;
  backArm: ArmPose;
  frontArm: ArmPose;
  backLeg: LegPose;
  frontLeg: LegPose;
}

const STAND: LegPose = { dx: 0, lift: 0 };

/** Poses per sheet row, in PLAYER_SHEET_LAYOUT order. */
const POSES: Record<PlayerAnimation, readonly PlayerPose[]> = {
  idle: [
    { bodyY: 0, headX: 0, backArm: 'down', frontArm: 'down', backLeg: STAND, frontLeg: STAND },
    { bodyY: 1, headX: 0, backArm: 'down', frontArm: 'down', backLeg: STAND, frontLeg: STAND },
  ],
  walk: [
    { bodyY: 0, headX: 0, backArm: 'swingFront', frontArm: 'swingBack', backLeg: { dx: -2, lift: 0 }, frontLeg: { dx: 2, lift: 0 } },
    { bodyY: -1, headX: 0, backArm: 'down', frontArm: 'down', backLeg: STAND, frontLeg: { dx: 0, lift: 1 } },
    { bodyY: 0, headX: 0, backArm: 'swingBack', frontArm: 'swingFront', backLeg: { dx: 2, lift: 0 }, frontLeg: { dx: -2, lift: 0 } },
    { bodyY: -1, headX: 0, backArm: 'down', frontArm: 'down', backLeg: { dx: 0, lift: 1 }, frontLeg: STAND },
  ],
  jump: [
    // Rising: fist up, legs tucked
    { bodyY: -1, headX: 0, backArm: 'swingBack', frontArm: 'up', backLeg: { dx: -1, lift: 2 }, frontLeg: { dx: 1, lift: 3 } },
    // Falling: arms half raised, legs reaching for the floor
    { bodyY: 0, headX: 0, backArm: 'half', frontArm: 'half', backLeg: { dx: -1, lift: 1 }, frontLeg: { dx: 2, lift: 0 } },
  ],
  openBox: [
    // Reaching into the crate
    { bodyY: 1, headX: 1, backArm: 'reach', frontArm: 'reach', backLeg: { dx: -1, lift: 0 }, frontLeg: { dx: 1, lift: 0 } },
    // Celebrating with a raised fist
    { bodyY: -1, headX: 0, backArm: 'half', frontArm: 'up', backLeg: { dx: -1, lift: 1 }, frontLeg: { dx: 1, lift: 1 } },
  ],
};

const HIP_Y = 21;
const SHOE_Y = 28;
const BACK_LEG_X = 11;
const FRONT_LEG_X = 16;
const BACK_ARM_X = 8;
const FRONT_ARM_X = 20;
const SHOULDER_Y = 15;

function px(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/** Filled rectangle with a 1px dark outline (classic sprite look). */
function outlinedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string) {
  px(ctx, C.outline, x, y, w, h);
  if (w > 2 && h > 2) px(ctx, fill, x + 1, y + 1, w - 2, h - 2);
}

function drawLeg(ctx: CanvasRenderingContext2D, x: number, bodyY: number, pose: LegPose, fill: string) {
  const legX = x + pose.dx;
  const shoeY = SHOE_Y - pose.lift;
  const hipY = HIP_Y + Math.max(0, bodyY);
  outlinedRect(ctx, legX, hipY, 5, shoeY - hipY + 1, fill);
  // White sneaker pointing forward (right) with a grey sole
  px(ctx, C.outline, legX, shoeY, 7, 3);
  px(ctx, C.shoe, legX + 1, shoeY + 1, 5, 1);
  px(ctx, C.sole, legX + 1, shoeY + 2, 5, 1);
}

function drawArm(ctx: CanvasRenderingContext2D, x: number, shoulderY: number, pose: ArmPose, fill: string) {
  switch (pose) {
    case 'down':
      outlinedRect(ctx, x, shoulderY, 4, 8, fill);
      px(ctx, C.skin, x + 1, shoulderY + 6, 2, 1);
      break;
    case 'swingFront':
      outlinedRect(ctx, x + 1, shoulderY, 4, 7, fill);
      px(ctx, C.skin, x + 2, shoulderY + 5, 2, 1);
      break;
    case 'swingBack':
      outlinedRect(ctx, x - 1, shoulderY, 4, 7, fill);
      px(ctx, C.skin, x, shoulderY + 5, 2, 1);
      break;
    case 'up':
      outlinedRect(ctx, x + 1, shoulderY - 10, 4, 12, fill);
      px(ctx, C.skin, x + 2, shoulderY - 9, 2, 2);
      break;
    case 'half':
      // Raised diagonally out to the side, clear of the face
      outlinedRect(ctx, x + 2, shoulderY - 1, 4, 3, fill);
      outlinedRect(ctx, x + 4, shoulderY - 5, 4, 6, fill);
      px(ctx, C.skin, x + 5, shoulderY - 4, 2, 1);
      break;
    case 'reach':
      outlinedRect(ctx, x, shoulderY + 1, 9, 4, fill);
      px(ctx, C.skin, x + 6, shoulderY + 2, 2, 2);
      break;
  }
}

function drawTorso(ctx: CanvasRenderingContext2D, bodyY: number) {
  const y = 14 + bodyY;
  outlinedRect(ctx, 10, y, 12, 8, C.hoodie);
  px(ctx, C.hoodieShade, 11, y + 1, 1, 6);
  px(ctx, C.hoodieShade, 11, y + 6, 10, 1);
  // Open zip showing the dark tee, with the two white drawstrings
  px(ctx, C.tee, 17, y + 1, 2, 5);
  px(ctx, C.laces, 16, y + 1, 1, 3);
  px(ctx, C.laces, 19, y + 1, 1, 4);
}

function drawHead(ctx: CanvasRenderingContext2D, x: number, y: number) {
  HEAD.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      const color = HEAD_PALETTE[row[dx]];
      if (color) px(ctx, color, x + dx, y + dy);
    }
  });
}

function drawPose(ctx: CanvasRenderingContext2D, pose: PlayerPose) {
  const shoulderY = SHOULDER_Y + pose.bodyY;
  drawLeg(ctx, BACK_LEG_X, pose.bodyY, pose.backLeg, C.jeansShade);
  drawLeg(ctx, FRONT_LEG_X, pose.bodyY, pose.frontLeg, C.jeans);
  drawArm(ctx, BACK_ARM_X, shoulderY, pose.backArm, C.hoodieShade);
  drawTorso(ctx, pose.bodyY);
  drawHead(ctx, 8 + pose.headX, pose.bodyY);
  drawArm(ctx, FRONT_ARM_X, shoulderY, pose.frontArm, C.hoodie);
}

/** Draws the full sheet into a transparent canvas texture (≈ 64 KB of GPU memory). */
export function createProceduralPlayerSheet(layout: PlayerSheetLayout = PLAYER_SHEET_LAYOUT): PlayerSheet {
  const { frameSize, columns, rows, animations } = layout;
  const canvas = document.createElement('canvas');
  canvas.width = frameSize * columns;
  canvas.height = frameSize * rows;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable for the player spritesheet');
  ctx.imageSmoothingEnabled = false;

  for (const animation of Object.keys(animations) as PlayerAnimation[]) {
    const clip = animations[animation];
    POSES[animation].slice(0, clip.frames).forEach((pose, frame) => {
      ctx.save();
      ctx.translate(frame * frameSize, clip.row * frameSize);
      drawPose(ctx, pose);
      ctx.restore();
    });
  }

  const texture = new THREE.CanvasTexture(canvas);
  configurePixelSprite(texture, layout);
  return { texture, layout };
}
