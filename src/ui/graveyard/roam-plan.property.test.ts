import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { ROAM_EDGE_GAP, roamDistance, roamPlan } from './roam-plan';

const RUNS = { numRuns: 200 };
const id = fc.string();
const width = fc.integer({ min: 1, max: 4000 });
const home = fc.integer({ min: -100, max: 4100 });

describe('03-atmosphere roam plan properties', () => {
  // Feature: 03-atmosphere, Property 7: Roam_Plan period and delay stay in range
  it('Req 5.7: P7 the period is 12 to 15 whole seconds and the delay is from 0 up to the period', () => {
    fc.assert(
      fc.property(id, home, width, (ghostId, homeX, sceneWidth) => {
        const plan = roamPlan(ghostId, homeX, sceneWidth);
        expect(Number.isInteger(plan.periodSeconds)).toBe(true);
        expect(plan.periodSeconds).toBeGreaterThanOrEqual(12);
        expect(plan.periodSeconds).toBeLessThanOrEqual(15);
        expect(Number.isInteger(plan.delaySeconds)).toBe(true);
        expect(plan.delaySeconds).toBeGreaterThanOrEqual(0);
        expect(plan.delaySeconds).toBeLessThan(plan.periodSeconds);
      }),
      RUNS,
    );
  });

  // Feature: 03-atmosphere, Property 8: Roam_Plan direction follows the home half of the Scene
  it('Req 5.5: P8 a Ghost in the left half roams right, and one in the right half roams left', () => {
    fc.assert(
      fc.property(id, home, width, (ghostId, homeX, sceneWidth) => {
        expect(roamPlan(ghostId, homeX, sceneWidth).direction).toBe(
          homeX < sceneWidth / 2 ? 'right' : 'left',
        );
      }),
      RUNS,
    );
  });

  // Feature: 03-atmosphere, Property 9: Roam_Plan is deterministic and uses no clock or randomness
  it('Req 5.8: P9 the same arguments give the same plan', () => {
    fc.assert(
      fc.property(id, home, width, (ghostId, homeX, sceneWidth) => {
        expect(roamPlan(ghostId, homeX, sceneWidth)).toEqual(roamPlan(ghostId, homeX, sceneWidth));
      }),
      RUNS,
    );
  });

  it('Req 5.6: a near Ghost stops within 10 units of the far edge; a far one travels its share of that', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 200, max: 2000 }),
        fc.integer({ min: 0, max: 100 }),
        fc.integer({ min: 5, max: 40 }),
        (sceneWidth, percent, halfWidth) => {
          const homeX = Math.round((sceneWidth * percent) / 100);
          const direction = homeX < sceneWidth / 2 ? 'right' : 'left';
          const full = roamDistance(direction, homeX, halfWidth, sceneWidth, 1);
          const stop = homeX + full;
          if (direction === 'right') {
            expect(Math.abs(stop + halfWidth - (sceneWidth - ROAM_EDGE_GAP))).toBeLessThanOrEqual(
              1,
            );
          } else {
            expect(Math.abs(stop - halfWidth - ROAM_EDGE_GAP)).toBeLessThanOrEqual(1);
          }
          const share = roamDistance(direction, homeX, halfWidth, sceneWidth, 0.6);
          expect(Number.isInteger(share)).toBe(true);
          expect(Math.abs(share)).toBeLessThanOrEqual(Math.abs(full) + 1);
        },
      ),
      RUNS,
    );
  });
});
