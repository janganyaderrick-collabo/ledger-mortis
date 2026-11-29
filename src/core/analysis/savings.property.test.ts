import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import type { Ghost } from './recurring';
import { savingsTotal, yearlySavings } from './savings';

const RUNS = { numRuns: 200 };

const ghostsArb: fc.Arbitrary<readonly Ghost[]> = fc
  .array(fc.integer({ min: 1, max: 100_000_000_000 }), { maxLength: 12 })
  .map((amounts) =>
    amounts.map((minor, index) => ({
      id: `USD|g${String(index)}|${String(minor)}`,
      name: `g${String(index)}`,
      normalisedDescription: `g${String(index)}`,
      monthlyAmount: { minor, currency: 'USD' },
      monthsSeen: 3,
      monthKeys: ['2026-01', '2026-02', '2026-03'],
    })),
  );

describe('savings properties', () => {
  // Feature: 02-graveyard, Property 8: Savings Total is linear in the banished set
  it('Req 6.2, 6.3, 6.4, 6.5: P1 total is 12 times the banished monthly sum; unknown ids ignored', () => {
    fc.assert(
      fc.property(ghostsArb, fc.array(fc.boolean(), { maxLength: 12 }), (ghosts, flags) => {
        const banished = ghosts.filter((_, i) => flags[i] === true);
        const ids = new Set(banished.map((g) => g.id));
        const monthlySum = banished.reduce((s, g) => s + g.monthlyAmount.minor, 0);
        expect(savingsTotal(ghosts, ids)).toBe(12 * monthlySum);
        expect(savingsTotal(ghosts, new Set())).toBe(0);
        expect(savingsTotal(ghosts, new Set([...ids, 'unknown|id|1']))).toBe(12 * monthlySum);
      }),
      RUNS,
    );
  });

  // Feature: 02-graveyard, Property 8: Savings Total is linear in the banished set
  it('Req 6.1, 6.6: P1 banishing one more ghost adds exactly its yearly savings', () => {
    fc.assert(
      fc.property(ghostsArb, fc.array(fc.boolean(), { maxLength: 12 }), (ghosts, flags) => {
        const before = new Set(ghosts.filter((_, i) => flags[i] === true).map((g) => g.id));
        const next = ghosts.find((g) => !before.has(g.id));
        if (next === undefined) return;
        const after = new Set([...before, next.id]);
        expect(savingsTotal(ghosts, after) - savingsTotal(ghosts, before)).toBe(
          yearlySavings(next),
        );
      }),
      RUNS,
    );
  });
});
