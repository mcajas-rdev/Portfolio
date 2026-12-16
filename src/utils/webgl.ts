let cached: boolean | null = null;

/**
 * Lightweight WebGL capability probe (no three.js): tries a WebGL2, then a WebGL1 context on a
 * detached canvas and releases it right away. Cached, because creating contexts is not free.
 */
export function isWebGLAvailable(): boolean {
  if (cached !== null) return cached;
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    cached = context !== null;
    context?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    cached = false;
  }
  return cached;
}
