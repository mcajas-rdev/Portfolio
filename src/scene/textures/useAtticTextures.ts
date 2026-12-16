import { createAtticTextures, disposeAtticTextures, type AtticTextures } from '@/scene/textures/pixelTextures';
import { useDisposable } from '@/scene/utils/useDisposable';

/**
 * Single owner of every procedural attic texture: created once, disposed on unmount.
 * Consumers receive the textures through props and must never dispose them themselves.
 */
export function useAtticTextures(): AtticTextures {
  return useDisposable(() => {
    const textures = createAtticTextures();
    return { textures, dispose: () => disposeAtticTextures(textures) };
  }).textures;
}
