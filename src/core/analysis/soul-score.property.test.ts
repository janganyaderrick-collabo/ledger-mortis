import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import type { Ghost } from './recurring';
import { ghostShare, soulScore } from './soul-score';

const RUNS = { numRuns: 200 };

const ghostsArb: fc.Arbitrary<readonly Ghost[]> = fc
  .array(fc.integer({ min: 1, max: 1_000_000 }), { maxLength: 10 })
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

const averageArb = fc.integer({ min: 0, max: 10_000_000 });
const flagsArb = fc.array(fc.boolean(), { maxLength: 10 });

describe('soul score properties', () => {
  // Feature: 02-graveyard, Property 9: Soul Score is bounded and never drops when banishing
  it('Req 7.1, 7.2, 7.3, 7.4, 7.5, 7.7, 7.8: P1 integer in 0..100, 100 for empty or all banished', () => {
    fc.assert(
      fc.property(ghostsArb, flagsArb, averageArb, (ghosts, flags, average) => {
        const banished = new Set(ghosts.filter((_, i) => flags[i] === true).map((g) => g.id));
        const score = soulScore(ghostShare(ghosts, banished, average));
        expect(Number.isInteger(score)).toBe(true);
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(100);
        if (average === 0) expect(score).toBe(100);
        expect(soulScore(ghostShare([], banished, average))).toBe(100);
        const all = new Set(ghosts.map((g) => g.id));
        expect(soulScore(ghostShare(ghosts, all, average))).toBe(100);
      }),
      RUNS,
    );
  });

  // Feature: 02-graveyard, Property 9: Soul Score is bounded and never drops when banishing
  it('Req 7.6: P1 banishing one more ghost never lowers the score', () => {
    fc.assert(
      fc.property(ghostsArb, flagsArb, averageArb, (ghosts, flags, average) => {
        const before = new Set(ghosts.filter((_, i) => flags[i] === true).map((g) => g.id));
        const next = ghosts.find((g) => !before.has(g.id));
        if (next === undefined) return;
        const after = new Set([...before, next.id]);
        expect(soulScore(ghostShare(ghosts, after, average))).toBeGreaterThanOrEqual(
          soulScore(ghostShare(ghosts, before, average)),
        );
      }),
      RUNS,
    );
  });
});
