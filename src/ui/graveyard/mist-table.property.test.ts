import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { mistTable } from './mist-table';

const RUNS = { numRuns: 200 };

// Reference clamp: the nearest integer from 0 to 100, with 0 for NaN.
function clamp(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

function thousandths(value: number): number {
  const scaled = Math.round(value * 1000);
  expect(scaled / 1000).toBe(value);
  return scaled;
}

describe('03-atmosphere mistTable properties', () => {
  // Feature: 03-atmosphere, Property 1: Mist_Table layer count and opacity are bounded and integer-valued
  it('Req 4.3, 4.5: the layer count is 1 to 5 and the opacity is (40 + 4 x level) / 1000', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 100 }), (level) => {
        const result = mistTable(level);
        expect(Number.isInteger(result.layerCount)).toBe(true);
        expect(result.layerCount).toBeGreaterThanOrEqual(1);
        expect(result.layerCount).toBeLessThanOrEqual(5);
        expect(thousandths(result.layerOpacity)).toBe(40 + 4 * level);
        expect(result.layerOpacity).toBeGreaterThanOrEqual(0.04);
        expect(result.layerOpacity).toBeLessThanOrEqual(0.44);
      }),
      RUNS,
    );
  });

  // Feature: 03-atmosphere, Property 2: Mist_Table is monotonic in the Fog_Level
  it('Req 4.6: a higher Fog_Level never gives fewer layers or a lower layer opacity', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100 }),
        fc.integer({ min: 0, max: 100 }),
        (first, second) => {
          const low = mistTable(Math.min(first, second));
          const high = mistTable(Math.max(first, second));
          expect(low.layerCount).toBeLessThanOrEqual(high.layerCount);
          expect(low.layerOpacity).toBeLessThanOrEqual(high.layerOpacity);
        },
      ),
      RUNS,
    );
  });

  // Feature: 03-atmosphere, Property 3: Mist_Table clamps any input to 0-100, with 0 for a non-number
  it('Req 4.4: any number gives the table of its clamped, rounded value', () => {
    fc.assert(
      fc.property(fc.double({ noNaN: false }), (value) => {
        expect(mistTable(value)).toEqual(mistTable(clamp(value)));
      }),
      RUNS,
    );
  });

  // Feature: 03-atmosphere, Property 11: Mist_Table Ground_Fog and Light_Shaft fields are bounded and integer-valued
  it('Req 4.13, 4.15: the ground opacity and the shaft count and opacity follow their formulas', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 100 }), (level) => {
        const result = mistTable(level);
        expect(thousandths(result.groundOpacity)).toBe(100 + 3 * level);
        expect(result.groundOpacity).toBeGreaterThanOrEqual(0.1);
        expect(result.groundOpacity).toBeLessThanOrEqual(0.4);
        expect(result.shaftCount).toBe(level < 70 ? 0 : level < 90 ? 2 : 3);
        expect(thousandths(result.shaftOpacity)).toBe(level < 70 ? 0 : 2 * (level - 50));
      }),
      RUNS,
    );
  });

  // Feature: 03-atmosphere, Property 12: Mist_Table extended fields are monotonic in the Fog_Level
  it('Req 4.13, 4.15: a higher Fog_Level never lowers the ground opacity, the shaft count or the shaft opacity', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100 }),
        fc.integer({ min: 0, max: 100 }),
        (first, second) => {
          const low = mistTable(Math.min(first, second));
          const high = mistTable(Math.max(first, second));
          expect(low.groundOpacity).toBeLessThanOrEqual(high.groundOpacity);
          expect(low.shaftCount).toBeLessThanOrEqual(high.shaftCount);
          expect(low.shaftOpacity).toBeLessThanOrEqual(high.shaftOpacity);
        },
      ),
      RUNS,
    );
  });
});
