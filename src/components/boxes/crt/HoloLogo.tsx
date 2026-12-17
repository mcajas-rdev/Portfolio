import { useId, type CSSProperties } from 'react';
import type { ProjectHologram } from '@/types/portfolio';

/** Luminance → phosphor colour matrix (with a small gain so mid-tones glow instead of muddying). */
function phosphorMatrix(hex: string): string {
  const value = Number.parseInt(hex.slice(1), 16);
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((c) => (c / 255) * 1.35);
  const row = (c: number) => `${(0.2126 * c).toFixed(4)} ${(0.7152 * c).toFixed(4)} ${(0.0722 * c).toFixed(4)} 0 0.04`;
  return `${channels.map(row).join(' ')} 0 0 0 1 0`;
}

interface HoloLogoProps {
  hologram: ProjectHologram;
  /** Phosphor colour of the projection (the project's accent). */
  color: string;
}

/**
 * Real project artwork rendered as a phosphor hologram (pure CSS/SVG, no second WebGL canvas).
 * Decorative: the owning tab button carries the accessible name.
 */
export function HoloLogo({ hologram, color }: HoloLogoProps) {
  const filterId = `holo-tint-${useId().replace(/:/g, '')}`;

  return (
    <span aria-hidden="true" className="relative block h-full w-full">
      <span className="holo-halo" />
      {hologram.mode === 'pixel-framed' ? (
        <span className="holo-frame">
          {/* Monochrome phosphor tint: a filter on the image itself, independent of compositing */}
          <svg width="0" height="0" className="absolute">
            <filter id={filterId} colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values={phosphorMatrix(color)} />
            </filter>
          </svg>
          <span className="holo-frame-screen">
            <img
              src={hologram.src}
              alt=""
              draggable={false}
              className="holo-frame-image"
              style={{ filter: `url(#${filterId})` }}
            />
          </span>
        </span>
      ) : (
        // Dark artwork on transparency: only its alpha is kept, relit with a phosphor gradient
        <span className="holo-mask" style={{ '--holo-src': `url("${hologram.src}")` } as CSSProperties} />
      )}
    </span>
  );
}
