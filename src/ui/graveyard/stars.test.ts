import { describe, expect, it } from 'vitest';
import { STAR_COUNT, TWINKLING_STAR_COUNT, starField } from './stars';

describe('03-atmosphere starField', () => {
  it('Req 2.3: gives exactly 40 stars with integer positions inside the view box above the horizon', () => {
    const stars = starField(720, 196);
    expect(stars).toHaveLength(STAR_COUNT);
    expect(STAR_COUNT).toBe(40);
    for (const star of stars) {
      expect(Number.isInteger(star.x)).toBe(true);
      expect(Number.isInteger(star.y)).toBe(true);
      expect(star.x).toBeGreaterThanOrEqual(0);
      expect(star.x).toBeLessThan(720);
      expect(star.y).toBeGreaterThanOrEqual(0);
      expect(star.y).toBeLessThan(196);
      expect([1, 2]).toContain(star.radius);
    }
  });

  it('Req 2.3: gives the same stars on every call and uses both radii', () => {
    expect(starField(720, 196)).toEqual(starField(720, 196));
    const radii = new Set(starField(720, 196).map((star) => star.radius));
    expect(radii.size).toBe(2);
  });

  it('Req 2.4: exactly 12 stars twinkle, always the indexes 0, 3 and 6 of every ten', () => {
    const stars = starField(720, 196);
    expect(TWINKLING_STAR_COUNT).toBe(12);
    const twinkling = stars.flatMap((star, index) => (star.twinkle ? [index] : []));
    expect(twinkling).toEqual([0, 3, 6, 10, 13, 16, 20, 23, 26, 30, 33, 36]);
  });

  it('Req 2.4: every period is a whole number of seconds from 4 to 9, so a star changes opacity at most once per 2 seconds', () => {
    for (const star of starField(720, 196)) {
      expect(Number.isInteger(star.periodSeconds)).toBe(true);
      expect(star.periodSeconds).toBeGreaterThanOrEqual(4);
      expect(star.periodSeconds).toBeLessThanOrEqual(9);
    }
  });

  it('Req 2.3: stays total for a degenerate view box and still gives 40 stars', () => {
    for (const stars of [starField(0, 0), starField(Number.NaN, -5), starField(1, 1)]) {
      expect(stars).toHaveLength(40);
      for (const star of stars) {
        expect(star.x).toBe(0);
        expect(star.y).toBe(0);
      }
    }
  });
});
