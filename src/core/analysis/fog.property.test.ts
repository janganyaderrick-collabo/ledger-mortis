import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { fogLevel } from './fog';

const RUNS = { numRuns: 200 };
const totalArb = fc.integer({ min: 0, max: 100_000_000_000 });
const budgetArb = fc.integer({ min: 1, max: 100_000_000_000 });

describe('fogLevel properties', () => {
  // Feature: 02-graveyard, Property 7: Fog Level is bounded, clamped and monotonic in both directions
  it('Req 5.3, 5.6, 5.7, 5.8: P1 integer in 0..100, 100 at or over budget, 0 for zero total', () => {
    fc.assert(
      fc.property(totalArb, budgetArb, (total, budget) => {
        const fog = fogLevel(total, budget);
        expect(Number.isInteger(fog)).toBe(true);
        expect(fog).toBeGreaterThanOrEqual(0);
        expect(fog).toBeLessThanOrEqual(100);
        if (total >= budget) expect(fog).toBe(100);
        expect(fogLevel(0, budget)).toBe(0);
      }),
      RUNS,
    );
  });

  // Feature: 02-graveyard, Property 7: Fog Level is bounded, clamped and monotonic in both directions
  it('Req 5.4, 5.5: P1 monotonic in the total and in the budget', () => {
    fc.assert(
      fc.property(totalArb, totalArb, budgetArb, budgetArb, (t1, t2, b1, b2) => {
        const [lowTotal, highTotal] = t1 <= t2 ? [t1, t2] : [t2, t1];
        const [lowBudget, highBudget] = b1 <= b2 ? [b1, b2] : [b2, b1];
        expect(fogLevel(lowTotal, b1)).toBeLessThanOrEqual(fogLevel(highTotal, b1));
        expect(fogLevel(t1, highBudget)).toBeLessThanOrEqual(fogLevel(t1, lowBudget));
      }),
      RUNS,
    );
  });

  // Feature: 02-graveyard, Property 7: Fog Level is bounded, clamped and monotonic in both directions
  it('Req 5.2: P1 a budget below 1 behaves as 1', () => {
    fc.assert(
      fc.property(totalArb, fc.integer({ min: -1000, max: 0 }), (total, budget) => {
        expect(fogLevel(total, budget)).toBe(fogLevel(total, 1));
      }),
      RUNS,
    );
  });
});
