import { useEffect, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { usePortfolioStore } from '@/store/usePortfolioStore';

const FADE_LAMBDA = 3.5;

/**
 * Smoothed 0 (bulb off) → 1 (bulb on) attic light level, damped inside the render loop.
 * Exposed as a ref so lights and materials can read it per frame without React re-renders.
 * Wakes the canvas when the switch changes so the fade also plays under `frameloop="demand"`.
 */
export function useLightLevel(): RefObject<number> {
  const level = useRef(usePortfolioStore.getState().lightOn ? 1 : 0);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(
    () =>
      usePortfolioStore.subscribe((state, previous) => {
        if (state.lightOn !== previous.lightOn) invalidate();
      }),
    [invalidate],
  );

  useFrame((_, delta) => {
    const target = usePortfolioStore.getState().lightOn ? 1 : 0;
    const next = THREE.MathUtils.damp(level.current, target, FADE_LAMBDA, Math.min(delta, 0.1));
    const settled = Math.abs(next - target) < 0.001;
    level.current = settled ? target : next;
    if (!settled) invalidate();
  });

  return level;
}
