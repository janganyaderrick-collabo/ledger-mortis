import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { FIREFLY_COUNT, fireflyPlan, isCalm } from './calm-plan';

const RUNS = { numRuns: 200 };

describe('03-atmosphere calm plan properties', () => {
  // Feature: 03-atmosphere, Property 28: every firefly flight stays in range and inside the Scene
  it('Req 21.2: P28 each firefly starts inside the Scene, rises 80 to 200, sways 10 to 20, flies 9 to 15 s with a delay below its flight', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: FIREFLY_COUNT - 1 }),
        fc.integer({ min: 200, max: 4000 }),
        fc.integer({ min: 120, max: 4000 }),
        (index, width, height) => {
          const fly = fireflyPlan(index, width, height);
          expect(fly.x).toBeGreaterThanOrEqual(0);
          expect(fly.x).toBeLessThanOrEqual(width);
          expect(fly.y).toBeGreaterThanOrEqual(0);
          expect(fly.y).toBeLessThanOrEqual(height);
          expect(fly.rise).toBeGreaterThanOrEqual(80);
          expect(fly.rise).toBeLessThanOrEqual(200);
          expect(fly.sway).toBeGreaterThanOrEqual(10);
          expect(fly.sway).toBeLessThanOrEqual(20);
          expect(Number.isInteger(fly.seconds) && fly.seconds >= 9 && fly.seconds <= 15).toBe(true);
          expect(fly.delay).toBeGreaterThanOrEqual(0);
          expect(fly.delay).toBeLessThan(fly.seconds);
          expect([1.5, 2, 2.5, 3]).toContain(fly.radius);
          expect(fireflyPlan(index, width, height)).toEqual(fly);
        },
      ),
      RUNS,
    );
  });

  it('Req 21.2: P28 the twelve fireflies start in twelve different bands across the width, and odd sizes never break the plan', () => {
    fc.assert(
      fc.property(fc.integer({ min: 240, max: 4000 }), (width) => {
        const bands = Array.from({ length: FIREFLY_COUNT }, (_, index) =>
          Math.floor((fireflyPlan(index, width, 440).x * FIREFLY_COUNT) / width),
        );
        expect(new Set(bands).size).toBe(FIREFLY_COUNT);
      }),
      RUNS,
    );
    for (const size of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const fly = fireflyPlan(3, size, size);
      for (const value of Object.values(fly)) expect(Number.isFinite(value)).toBe(true);
    }
  });

  it('Req 21.1: only the all-banished guide state is calm', () => {
    expect(isCalm('all-banished')).toBe(true);
    for (const state of [
      'summon',
      'import-error',
      'empty-result',
      'graveyard-ready',
      'ghosts-found',
      'banished',
    ] as const) {
      expect(isCalm(state)).toBe(false);
    }
  });
});
