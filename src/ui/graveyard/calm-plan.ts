// Pure plan of the calm ending (owner revision 7): when every ghost is banished, fireflies rise
// from the graves. No React, no DOM, no clock, no randomness: the same index always gives the same
// firefly. All values are in Scene units and seconds.
import type { GuideState } from '../state/app-state';

export const FIREFLY_COUNT = 12;

export interface FireflyPlan {
  // Where the firefly starts, near the ground of the Scene.
  readonly x: number;
  readonly y: number;
  // How far it rises (80 to 200) and drifts sideways (10 to 20) in one flight.
  readonly rise: number;
  readonly sway: number;
  // One flight lasts 9 to 15 seconds; the delay (from 0 up to the flight) spreads them out.
  readonly seconds: number;
  readonly delay: number;
  // The size of the light: a radius from 1.5 to 3 units, in steps of 0.5.
  readonly radius: number;
}

// A small integer mix of the index (Knuth's multiplicative hash), so neighbours differ.
function mix(index: number, salt: number): number {
  return Math.imul((index + 1) * 2654435761, salt + 1) >>> 0;
}

function whole(value: number, fallback: number): number {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}

// Req 21.2: firefly number `index` (0 to 11) of a Scene of the given size. The twelve start spread
// across the width, each in its own twelfth, and low in the Scene.
export function fireflyPlan(index: number, sceneWidth: number, sceneHeight: number): FireflyPlan {
  const slot = whole(index, 0) % FIREFLY_COUNT;
  const width = whole(sceneWidth, 1);
  const height = whole(sceneHeight, 1);
  const band = width / FIREFLY_COUNT;
  const seconds = 9 + (mix(slot, 3) % 7);
  return {
    x: Math.round(band * slot + band * (0.2 + (mix(slot, 1) % 60) / 100)),
    y: Math.max(0, height - 16 - (mix(slot, 2) % Math.max(1, Math.min(90, height)))),
    rise: 80 + (mix(slot, 4) % 121),
    sway: 10 + (mix(slot, 5) % 11),
    seconds,
    delay: mix(slot, 6) % seconds,
    radius: 1.5 + (mix(slot, 7) % 4) / 2,
  };
}

// Req 21.1: the calm ending plays only when ghosts existed and every one of them is banished.
export function isCalm(guideState: GuideState): boolean {
  return guideState === 'all-banished';
}
