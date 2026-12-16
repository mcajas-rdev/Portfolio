/**
 * Tiny pixel-art pipeline for Box 4: rows of palette keys (`.` = transparent) are parsed once into
 * horizontal same-colour runs, rendered as crisp SVG <rect>s (0 KB of images, no WebGL).
 */
export interface PixelArt {
  width: number;
  height: number;
  runs: ReadonlyArray<{ x: number; y: number; width: number; fill: string }>;
}

export function parsePixelArt(rows: readonly string[], palette: Readonly<Record<string, string>>): PixelArt {
  const runs: Array<{ x: number; y: number; width: number; fill: string }> = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const key = row[x];
      const fill = palette[key];
      if (!fill) {
        x++;
        continue;
      }
      let end = x + 1;
      while (row[end] === key) end++;
      runs.push({ x, y, width: end - x, fill });
      x = end;
    }
  });
  return { width: Math.max(...rows.map((row) => row.length)), height: rows.length, runs };
}
