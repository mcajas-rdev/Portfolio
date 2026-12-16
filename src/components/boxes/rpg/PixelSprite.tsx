import type { PixelArt } from '@/components/boxes/rpg/pixelArt';

interface PixelSpriteProps {
  art: PixelArt;
  className?: string;
}

/** Decorative by default: callers provide the accessible name on the surrounding element. */
export function PixelSprite({ art, className }: PixelSpriteProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${art.width} ${art.height}`}
      shapeRendering="crispEdges"
      className={className}
    >
      {art.runs.map((run) => (
        <rect key={`${run.x}-${run.y}`} x={run.x} y={run.y} width={run.width} height={1} fill={run.fill} />
      ))}
    </svg>
  );
}
