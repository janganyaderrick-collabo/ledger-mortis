import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { starField } from './stars';

const RUNS = { numRuns: 200 };

describe('03-atmosphere starField properties', () => {
  // Feature: 03-atmosphere, Property 10: Star field has a fixed count, bounded positions and a fixed twinkle subset
  it('Req 2.3, 2.4: always 40 stars inside the box, 12 twinkling, the same field on a second call', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 4000 }),
        fc.integer({ min: 1, max: 2000 }),
        (sceneWidth, horizonY) => {
          const stars = starField(sceneWidth, horizonY);
          expect(stars).toHaveLength(40);
          expect(stars.filter((star) => star.twinkle)).toHaveLength(12);
          for (const star of stars) {
            expect(Number.isInteger(star.x) && star.x >= 0 && star.x < sceneWidth).toBe(true);
            expect(Number.isInteger(star.y) && star.y >= 0 && star.y < horizonY).toBe(true);
            expect(star.radius === 1 || star.radius === 2).toBe(true);
            expect(star.periodSeconds).toBeGreaterThanOrEqual(4);
            expect(star.periodSeconds).toBeLessThanOrEqual(9);
          }
          expect(starField(sceneWidth, horizonY)).toEqual(stars);
        },
      ),
      RUNS,
    );
  });
});
