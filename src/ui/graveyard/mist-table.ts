// Pure Mist_Table: maps a Fog_Level to the mist, the ground fog and the light shafts.
// No React, no DOM, no randomness. Every opacity is computed from integers and divided by 1000 once.

export interface MistLevel {
  readonly layerCount: number; // integer 1 to 5
  readonly layerOpacity: number; // multiple of 0.001, 0.04 to 0.44
  readonly groundOpacity: number; // multiple of 0.001, 0.100 to 0.400
  readonly shaftCount: number; // 0, 2 or 3
  readonly shaftOpacity: number; // 0, or a multiple of 0.001 from 0.040 to 0.100
}

// Req 4.4: the nearest integer from 0 to 100, and 0 for anything that is not a number.
function clampLevel(value: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return 0;
  const nearest = Math.round(value);
  return nearest < 0 ? 0 : nearest > 100 ? 100 : nearest;
}

// Req 4.2: 1 layer below 10, then one more at 10, 30, 50 and 70.
function layerCountFor(level: number): number {
  if (level >= 70) return 5;
  if (level >= 50) return 4;
  if (level >= 30) return 3;
  if (level >= 10) return 2;
  return 1;
}

// Req 4.15: no shaft below 70, two from 70 to 89, three from 90.
function shaftCountFor(level: number): number {
  if (level >= 90) return 3;
  if (level >= 70) return 2;
  return 0;
}

// Req 4.1 to 4.6, 4.13, 4.15.
export function mistTable(fogLevel: number): MistLevel {
  const level = clampLevel(fogLevel);
  return {
    layerCount: layerCountFor(level),
    layerOpacity: (40 + 4 * level) / 1000,
    groundOpacity: (100 + 3 * level) / 1000,
    shaftCount: shaftCountFor(level),
    shaftOpacity: level >= 70 ? (2 * (level - 50)) / 1000 : 0,
  };
}
