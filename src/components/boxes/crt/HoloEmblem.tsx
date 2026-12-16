import type { ProjectEmblem } from '@/types/portfolio';

/**
 * 16×16 pixel-art holograms. Legend: `#` bright edge, `+` white-hot highlight, `o` dim fill, `.` empty.
 * Rows are parsed once at module load into horizontal runs, so each emblem is a handful of <rect>s.
 */
const EMBLEM_ART: Record<ProjectEmblem, readonly string[]> = {
  crate: [
    '................',
    '.......##.......',
    '.....##++##.....',
    '...##++++++##...',
    '.##++++++++++##.',
    '.#o##++++++##o#.',
    '.#ooo##++##ooo#.',
    '.#ooooo##ooooo#.',
    '.#o#ooo##ooo#o#.',
    '.#ooooo##ooooo#.',
    '.#o#ooo##ooo#o#.',
    '.#ooooo##ooooo#.',
    '.##oooo##oooo##.',
    '...##oo##oo##...',
    '.....######.....',
    '................',
  ],
  window: [
    '................',
    '................',
    '.##############.',
    '.#+.+.+.......#.',
    '.##############.',
    '.#............#.',
    '.#.++++++.....#.',
    '.#.......####.#.',
    '.#.+++++......#.',
    '.#............#.',
    '.#.oooo.oooo..#.',
    '.#.oooo.oooo..#.',
    '.#.oooo.oooo..#.',
    '.##############.',
    '................',
    '................',
  ],
  flask: [
    '................',
    '.....######.....',
    '......#..#......',
    '......#+.#......',
    '......#..#......',
    '.....#....#.....',
    '....#......#....',
    '...#........#...',
    '..#..+....+..#..',
    '..#oooooooooo#..',
    '.#oooo+ooooooo#.',
    '.#oooooooo+ooo#.',
    '.#oooooooooooo#.',
    '..############..',
    '................',
    '................',
  ],
};

type Tone = '#' | '+' | 'o';

interface PixelRun {
  x: number;
  y: number;
  width: number;
  tone: Tone;
}

const TONE_STYLE: Record<Tone, { fill: string; opacity: number }> = {
  '#': { fill: 'var(--holo)', opacity: 1 },
  '+': { fill: '#f2fffb', opacity: 0.95 },
  o: { fill: 'var(--holo)', opacity: 0.38 },
};

function toRuns(rows: readonly string[]): PixelRun[] {
  const runs: PixelRun[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const tone = row[x];
      if (tone !== '#' && tone !== '+' && tone !== 'o') {
        x++;
        continue;
      }
      let end = x + 1;
      while (row[end] === tone) end++;
      runs.push({ x, y, width: end - x, tone });
      x = end;
    }
  });
  return runs;
}

const EMBLEM_RUNS = {
  crate: toRuns(EMBLEM_ART.crate),
  window: toRuns(EMBLEM_ART.window),
  flask: toRuns(EMBLEM_ART.flask),
} satisfies Record<ProjectEmblem, PixelRun[]>;

interface HoloEmblemProps {
  emblem?: ProjectEmblem;
  /** Shown as a phosphor glyph when the project has no pixel-art emblem. */
  fallbackLabel: string;
}

/** Decorative hologram artwork; the owning button carries the accessible name. */
export function HoloEmblem({ emblem, fallbackLabel }: HoloEmblemProps) {
  if (!emblem) {
    return (
      <span aria-hidden="true" className="holo-glyph font-crt text-3xl leading-none">
        {fallbackLabel}
      </span>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="holo-glyph h-full w-full"
    >
      {EMBLEM_RUNS[emblem].map((run) => (
        <rect
          key={`${run.x}-${run.y}`}
          x={run.x}
          y={run.y}
          width={run.width}
          height={1}
          // `var()` only resolves through CSS, not through SVG presentation attributes
          style={TONE_STYLE[run.tone]}
        />
      ))}
    </svg>
  );
}
