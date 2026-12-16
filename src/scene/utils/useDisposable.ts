import { useEffect, useState } from 'react';

export interface Disposable {
  dispose: () => void;
}

/**
 * Creates GPU resources (textures, geometries, materials) exactly once for the component lifetime
 * and guarantees `.dispose()` on unmount.
 *
 * The factory returns a bag of resources plus a `dispose` function releasing all of them,
 * so ownership stays explicit and in one place.
 */
export function useDisposable<T extends Disposable>(factory: () => T): T {
  const [resource] = useState(factory);

  useEffect(() => {
    return () => resource.dispose();
  }, [resource]);

  return resource;
}
