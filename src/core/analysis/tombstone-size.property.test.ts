import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { MAX_TOMBSTONE_SIZE, MIN_TOMBSTONE_SIZE, tombstoneSize } from './tombstone-size';

const RUNS = { numRuns: 200 };
const totalArb = fc.integer({ min: 1, max: 1_000_000_000_000 });

describe('tombstoneSize properties', () => {
  // Feature: 02-graveyard, Property 10: Tombstone Size is bounded and monotonic in the total
  it('Req 10.3, 10.4, 10.6: P1 integer within bounds, maximum for the largest total', () => {
    fc.assert(
      fc.property(totalArb, totalArb, (a, b) => {
        const [total, maxTotal] = a <= b ? [a, b] : [b, a];
        const size = tombstoneSize(total, maxTotal);
        expect(Number.isInteger(size)).toBe(true);
        expect(size).toBeGreaterThanOrEqual(MIN_TOMBSTONE_SIZE);
        expect(size).toBeLessThanOrEqual(MAX_TOMBSTONE_SIZE);
        expect(tombstoneSize(maxTotal, maxTotal)).toBe(MAX_TOMBSTONE_SIZE);
      }),
      RUNS,
    );
  });

  // Feature: 02-graveyard, Property 10: Tombstone Size is bounded and monotonic in the total
  it('Req 10.5: P1 a larger total never gives a smaller size', () => {
    fc.assert(
      fc.property(totalArb, totalArb, totalArb, (a, b, c) => {
        const [low, high, maxTotal] = [a, b, c].sort((x, y) => x - y) as [number, number, number];
        expect(tombstoneSize(low, maxTotal)).toBeLessThanOrEqual(tombstoneSize(high, maxTotal));
      }),
      RUNS,
    );
  });
});
