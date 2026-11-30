import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { EFFECT_BUDGET, effectTier, mistLayersFor } from './effect-budget';
import type { EffectTier } from './effect-budget';

const RUNS = { numRuns: 200 };
const ORDER: readonly EffectTier[] = ['full', 'reduced', 'minimal'];

describe('effect budget properties', () => {
  // Feature: 03-atmosphere, Property 13: Effect_Tier never improves when the scene gets larger
  it('Req 4.17: a larger scene never gets a better tier, and every cap shrinks tier by tier', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 12 }),
        fc.integer({ min: 0, max: 20 }),
        fc.integer({ min: 0, max: 6 }),
        fc.integer({ min: 0, max: 10 }),
        (rows, ghosts, moreRows, moreGhosts) => {
          const small = ORDER.indexOf(effectTier(rows, ghosts));
          const large = ORDER.indexOf(effectTier(rows + moreRows, ghosts + moreGhosts));
          expect(large).toBeGreaterThanOrEqual(small);
        },
      ),
      RUNS,
    );
    for (let index = 1; index < ORDER.length; index += 1) {
      const better = EFFECT_BUDGET[ORDER[index - 1] ?? 'full'];
      const worse = EFFECT_BUDGET[ORDER[index] ?? 'minimal'];
      expect(worse.layerCap).toBeLessThanOrEqual(better.layerCap);
      expect(worse.churnCap).toBeLessThanOrEqual(better.churnCap);
      expect(worse.shaftCap).toBeLessThanOrEqual(better.shaftCap);
      expect(worse.echoGhostCap).toBeLessThanOrEqual(better.echoGhostCap);
    }
  });

  // Feature: 03-atmosphere, Property 14: mistLayersFor stays within the table count and the tier cap
  it('Req 4.7, 4.17: the layer count is at least 1, at most the table count and the cap', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<EffectTier>('full', 'reduced', 'minimal'),
        fc.integer({ min: 1, max: 5 }),
        (tier, tableCount) => {
          const layers = mistLayersFor(tier, tableCount);
          expect(Number.isInteger(layers)).toBe(true);
          expect(layers).toBeGreaterThanOrEqual(1);
          expect(layers).toBeLessThanOrEqual(tableCount);
          expect(layers).toBeLessThanOrEqual(EFFECT_BUDGET[tier].layerCap);
          if (tier === 'full') expect(layers).toBe(tableCount);
        },
      ),
      RUNS,
    );
  });
});
