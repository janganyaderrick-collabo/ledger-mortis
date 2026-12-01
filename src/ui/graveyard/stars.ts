// Pure star field for the Backdrop. No React, no DOM, no Date, no randomness: a fixed integer seed
// and integer arithmetic only, so the same call always gives the same 40 stars.

export const STAR_COUNT = 40;
export const TWINKLING_STAR_COUNT = 12;

const STAR_SEED = 2463534242;

export interface Star {
  readonly x: number; // integer, inside [0, sceneWidth)
  readonly y: number; // integer, inside [0, horizonY)
  readonly radius: 1 | 2;
  readonly twinkle: boolean; // true for exactly 12 of the 40
  readonly periodSeconds: number; // integer 4 to 9, used by the twinkling stars
}

function atLeastOne(value: number): number {
  const whole = Math.trunc(value);
  return whole >= 1 ? whole : 1;
}

// xorshift32: three shifts and xors on an unsigned 32-bit integer.
function nextState(state: number): number {
  let value = state;
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  return value >>> 0;
}

// Req 2.3, 2.4: always 40 stars, and always the same 12 of them twinkle (every index whose
// "index times 7 modulo 10" is below 3, which is 3 of every 10 indexes).
export function starField(sceneWidth: number, horizonY: number): readonly Star[] {
  const width = atLeastOne(sceneWidth);
  const horizon = atLeastOne(horizonY);
  const stars: Star[] = [];
  let state = STAR_SEED;
  for (let index = 0; index < STAR_COUNT; index += 1) {
    state = nextState(state);
    const x = state % width;
    state = nextState(state);
    const y = state % horizon;
    state = nextState(state);
    const radius = state % 5 === 0 ? 2 : 1;
    state = nextState(state);
    stars.push({
      x,
      y,
      radius,
      twinkle: (index * 7) % 10 < 3,
      periodSeconds: 4 + (state % 6),
    });
  }
  return stars;
}
