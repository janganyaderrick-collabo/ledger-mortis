import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  cobwebPath,
  floorboardPaths,
  lookOffset,
  runePath,
  runeRing,
  starPath,
  starPoints,
} from './room-art';
import { CREAK_SECONDS, creakSamples } from '../audio/creak';

// Feature: 03-atmosphere, Property 26: the room art and the creak are deterministic and bounded.
describe('03-atmosphere seance room art', () => {
  it('Req 19.7: the summoning star has five points on its circle and is drawn in one stroke', () => {
    const points = starPoints(800, 450, 330);
    expect(points).toHaveLength(5);
    for (const point of points) {
      expect(Math.hypot(point.x - 800, point.y - 450)).toBeCloseTo(330, 0);
    }
    expect(points[0]).toEqual({ x: 800, y: 120 });
    const path = starPath(800, 450, 330);
    expect((path.match(/M/g) ?? []).length).toBe(1);
    expect((path.match(/L/g) ?? []).length).toBe(5);
  });

  it('Req 19.7: property: runes, the rune ring and cobwebs are deterministic and contain no NaN', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -1000, max: 1000 }),
        fc.integer({ min: 0, max: 60 }),
        (index, count) => {
          expect(runePath(index)).toBe(runePath(index));
          expect(runePath(index)).toMatch(/^M0 -12V12/);
          const ring = runeRing(800, 450, 300, count);
          expect(ring).toHaveLength(count);
          for (const rune of ring)
            expect(Math.hypot(rune.x - 800, rune.y - 450)).toBeCloseTo(300, 0);
          const web = cobwebPath(0, 0, 1, 1, 50 + Math.abs(index % 200));
          expect(web).not.toMatch(/NaN|Infinity/);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('Req 19.7: the floorboards cover the width with one seam per plank edge', () => {
    const { seams, grain } = floorboardPaths(1600, 900, 118);
    // 15 plank edges (0 to 1652 in steps of 118) and three grain lines per plank.
    expect((seams.match(/V900/g) ?? []).length).toBe(15);
    expect((grain.match(/M/g) ?? []).length).toBe(45);
  });

  it('Req 19.8: property: a pupil looks towards the pointer and never leaves its eye', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -5000, max: 5000, noNaN: true }),
        fc.double({ min: -5000, max: 5000, noNaN: true }),
        (dx, dy) => {
          const offset = lookOffset(dx, dy, 4.5, 2.2);
          expect(Math.abs(offset.x)).toBeLessThanOrEqual(4.5);
          expect(Math.abs(offset.y)).toBeLessThanOrEqual(2.2);
          // A pupil never looks away from the pointer (it may stay centred on that axis).
          if (offset.x !== 0) expect(Math.sign(offset.x)).toBe(Math.sign(dx));
          if (offset.y !== 0) expect(Math.sign(offset.y)).toBe(Math.sign(dy));
        },
      ),
      { numRuns: 200 },
    );
    expect(lookOffset(0, 0, 4, 2)).toEqual({ x: 0, y: 0 });
    expect(lookOffset(10000, 0, 4, 2)).toEqual({ x: 4, y: 0 });
  });

  it('Req 19.13: property: the gate creak is deterministic, bounded, silent at both ends and lasts 1.6 seconds', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 0xffffffff }), (seed) => {
        const first = creakSamples(8000, seed);
        const second = creakSamples(8000, seed);
        expect(first).toHaveLength(Math.floor(8000 * CREAK_SECONDS));
        expect(first.every((value, index) => value === second[index])).toBe(true);
        let peak = 0;
        for (const value of first) peak = Math.max(peak, Math.abs(value));
        expect(peak).toBeLessThanOrEqual(1);
        expect(peak).toBeGreaterThan(0.05);
        expect(Math.abs(first[0] ?? 1)).toBe(0);
        expect(Math.abs(first.at(-1) ?? 1)).toBe(0);
      }),
      { numRuns: 100 },
    );
  });
});
