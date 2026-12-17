/**
 * Tiny observable store for the "Under the hood" tech inspector.
 *
 * Plain TypeScript on purpose: NO `three` / `@react-three/*` import may ever land here. The HUD
 * (entry chunk, Classic Mode included) reads it through `useSyncExternalStore`, while the only
 * writer, `SceneTelemetryBridge`, lives inside the lazy 3D chunk and publishes `renderer.info`.
 */
export interface SceneTelemetrySnapshot {
  drawCalls: number;
  triangles: number;
  /** GPU-resident geometries / textures (upload counts, not bytes). */
  geometries: number;
  textures: number;
  fps: number;
  /** A live WebGL renderer is mounted and publishing. */
  active3D: boolean;
  /** `performance.now()` of the last publish (0 = never): stale while the demand frameloop rests. */
  updatedAt: number;
}

const EMPTY: SceneTelemetrySnapshot = {
  drawCalls: 0,
  triangles: 0,
  geometries: 0,
  textures: 0,
  fps: 0,
  active3D: false,
  updatedAt: 0,
};

let snapshot: SceneTelemetrySnapshot = EMPTY;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

/** Stable reference between publishes (required by `useSyncExternalStore`). */
export function getTelemetrySnapshot(): SceneTelemetrySnapshot {
  return snapshot;
}

export function subscribeTelemetry(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function publishTelemetry(next: Omit<SceneTelemetrySnapshot, 'active3D' | 'updatedAt'>): void {
  snapshot = { ...next, active3D: true, updatedAt: performance.now() };
  emit();
}

/** The 3D renderer went away (Classic Mode, WebGL crash): back to "nothing rendering". */
export function resetTelemetry(): void {
  if (snapshot === EMPTY) return;
  snapshot = EMPTY;
  emit();
}
