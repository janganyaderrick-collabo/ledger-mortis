import { describe, expect, it } from 'vitest';
import { mistTable } from './mist-table';

// level, layers, layer opacity, ground opacity, shaft count, shaft opacity
const ROWS: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
  [0, 1, 0.04, 0.1, 0, 0],
  [9, 1, 0.076, 0.127, 0, 0],
  [10, 2, 0.08, 0.13, 0, 0],
  [29, 2, 0.156, 0.187, 0, 0],
  [30, 3, 0.16, 0.19, 0, 0],
  [49, 3, 0.236, 0.247, 0, 0],
  [50, 4, 0.24, 0.25, 0, 0],
  [69, 4, 0.316, 0.307, 0, 0],
  [70, 5, 0.32, 0.31, 2, 0.04],
  [89, 5, 0.396, 0.367, 2, 0.078],
  [90, 5, 0.4, 0.37, 3, 0.08],
  [100, 5, 0.44, 0.4, 3, 0.1],
];

describe('03-atmosphere mistTable', () => {
  for (const [level, layers, layerOpacity, groundOpacity, shafts, shaftOpacity] of ROWS) {
    it(`Req 4.2, 4.3, 4.13, 4.15: Fog_Level ${String(level)} gives ${String(layers)} layers, opacity ${String(layerOpacity)}, ground ${String(groundOpacity)}, ${String(shafts)} shafts`, () => {
      expect(mistTable(level)).toEqual({
        layerCount: layers,
        layerOpacity,
        groundOpacity,
        shaftCount: shafts,
        shaftOpacity,
      });
    });
  }

  it('Req 4.4: a non-integer, out-of-range or non-number level is clamped to the nearest integer from 0 to 100', () => {
    expect(mistTable(69.6)).toEqual(mistTable(70));
    expect(mistTable(-5)).toEqual(mistTable(0));
    expect(mistTable(250)).toEqual(mistTable(100));
    expect(mistTable(Number.NaN)).toEqual(mistTable(0));
    expect(mistTable(Number.POSITIVE_INFINITY)).toEqual(mistTable(100));
    expect(mistTable(Number.NEGATIVE_INFINITY)).toEqual(mistTable(0));
  });

  it('Req 4.1: the mist is clearly visible at Fog_Level 100 and almost gone at 0', () => {
    expect(mistTable(100).layerOpacity).toBeGreaterThanOrEqual(0.4);
    expect(mistTable(0).layerOpacity).toBeLessThanOrEqual(0.05);
  });
});
