import { useCallback, useSyncExternalStore } from 'react';

/**
 * Live `matchMedia` result (re-renders when the query flips, e.g. a tablet docking a mouse).
 * SSR-safe: without `window` it reports `false`.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Touch-first device (finger as primary pointer): taps instead of keys and hover. */
export const COARSE_POINTER_QUERY = '(pointer: coarse)';
/** Decorative motion (window sky, etc.) freezes for visitors who asked for less of it. */
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
