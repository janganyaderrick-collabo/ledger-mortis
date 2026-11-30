import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { FENCE_SPACING, barCount, barLean, ironFencePath } from './fence';

// Feature: 03-atmosphere, Property 18: the fence path is pure, bounded and has one sub-path per bar.
describe('03-atmosphere iron fence path', () => {
  it('Req 14.17, 13.17: property: the same call always gives the same path, with one closed sub-path per bar', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -500, max: 500 }),
        fc.integer({ min: 0, max: 2000 }),
        fc.integer({ min: 0, max: 800 }),
        fc.integer({ min: 1, max: 200 }),
        (x0, span, top, height) => {
          const path = ironFencePath(x0, x0 + span, top, top + height);
          expect(ironFencePath(x0, x0 + span, top, top + height)).toBe(path);
          const bars = barCount(x0, x0 + span);
          expect(bars).toBe(span === 0 ? 0 : Math.floor(span / FENCE_SPACING) + 1);
          expect((path.match(/M/g) ?? []).length).toBe(bars);
          expect((path.match(/Z/g) ?? []).length).toBe(bars);
          expect(path).not.toMatch(/NaN|Infinity/);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('Req 14.17: property: every bar leans by at most 3 units', () => {
    fc.assert(
      fc.property(fc.integer({ min: -100000, max: 100000 }), (index) => {
        expect(Math.abs(barLean(index))).toBeLessThanOrEqual(3);
        expect(Number.isInteger(barLean(index))).toBe(true);
      }),
      { numRuns: 200 },
    );
  });

  it('Req 14.17: an empty or reversed span gives no bars', () => {
    expect(barCount(100, 100)).toBe(0);
    expect(barCount(100, 50)).toBe(0);
    expect(ironFencePath(100, 50, 0, 10)).toBe('');
  });
});
