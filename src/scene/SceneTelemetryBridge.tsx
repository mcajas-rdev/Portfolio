import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { publishTelemetry, resetTelemetry } from '@/utils/sceneTelemetry';

/** At most ~2.5 publishes per second: the panel is read by humans, not profilers. */
const PUBLISH_INTERVAL_MS = 400;
/** A longer gap means the demand frameloop rested (box open): restart the FPS window, don't average it in. */
const RESUME_GAP_MS = 1000;

/**
 * Lives inside the lazy 3D chunk and forwards `renderer.info` to the framework-free telemetry store
 * read by the HUD inspector. Costs nothing while the inspector is closed (the frame callback returns
 * at once), never invalidates the demand frameloop and never sets React state.
 *
 * Whole-frame counts: three's `info.autoReset` clears the counters *after* the shadow-map pass, so
 * shadow draws would be missing. While the inspector is open, auto reset is switched off and the
 * bridge resets once per frame instead, reading in `useFrame` (before `render()`) the totals of the
 * frame just drawn, shadow passes included. Closing the inspector restores three's default.
 */
export function SceneTelemetryBridge() {
  const sample = useRef({ start: 0, last: 0, frames: 0 });

  const gl = useThree((state) => state.gl);

  useEffect(
    () => () => {
      gl.info.autoReset = true;
      resetTelemetry();
    },
    [gl],
  );

  useFrame(() => {
    const w = sample.current;
    const { info } = gl;
    if (!usePortfolioStore.getState().techInspectorOpen) {
      if (!info.autoReset) info.autoReset = true;
      w.start = 0;
      return;
    }
    const now = performance.now();
    const resumed = now - w.last > RESUME_GAP_MS;
    w.last = now;
    if (info.autoReset || w.start === 0 || resumed) {
      // (Re)start a clean window: counters from here on cover whole frames
      info.autoReset = false;
      info.reset();
      w.start = now;
      w.frames = 0;
      return;
    }
    w.frames += 1;
    const elapsed = now - w.start;
    if (elapsed >= PUBLISH_INTERVAL_MS) {
      const { render, memory } = info;
      publishTelemetry({
        drawCalls: render.calls,
        triangles: render.triangles,
        geometries: memory.geometries,
        textures: memory.textures,
        fps: Math.round((w.frames * 1000) / elapsed),
      });
      w.start = now;
      w.frames = 0;
    }
    info.reset();
  });

  return null;
}
