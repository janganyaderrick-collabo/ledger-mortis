import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { shapeHash } from '../graveyard/tombstone-shape';
import { DEPTH_TABLE, ghostDepth, ghostScalePercent } from './ghost-depth';
import { ghostVariant, socketPulseSeconds, swaySeconds } from './ghost-variant';

const RUNS = { numRuns: 200 };

describe('ghost variant and depth properties', () => {
  // Feature: 03-atmosphere, Property 15: Ghost_Variant is one of three values and deterministic
  it('Req 5.13: P15 the variant is wraith, spectre or lady, stable, and depends only on (hash >>> 12) % 3', () => {
    fc.assert(
      fc.property(fc.string(), (id) => {
        const variant = ghostVariant(id);
        expect(['wraith', 'spectre', 'lady']).toContain(variant);
        expect(ghostVariant(id)).toBe(variant);
        expect(variant).toBe(['wraith', 'spectre', 'lady'][(shapeHash(id) >>> 12) % 3]);
      }),
      RUNS,
    );
  });

  it('Req 5.3, 5.19: the socket pulse lasts 5 to 8 seconds and the sway 7 to 10, both whole seconds', () => {
    fc.assert(
      fc.property(fc.string(), (id) => {
        const pulse = socketPulseSeconds(id);
        const sway = swaySeconds(id);
        expect(Number.isInteger(pulse) && pulse >= 5 && pulse <= 8).toBe(true);
        expect(Number.isInteger(sway) && sway >= 7 && sway <= 10).toBe(true);
      }),
      RUNS,
    );
  });

  // Feature: 03-atmosphere, Property 16: Ghost_Depth is near for the first Ghost and deterministic
  it('Req 5.7, 5.20: P16 the first Ghost is near; later Ghosts take one depth from the hash, whatever their order', () => {
    fc.assert(
      fc.property(
        fc.string(),
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 1000 }),
        (id, order, other) => {
          expect(ghostDepth(id, 0)).toBe('near');
          const depth = ghostDepth(id, order);
          expect(['far', 'mid', 'near']).toContain(depth);
          expect(ghostDepth(id, other)).toBe(depth);
          expect(depth).toBe(['far', 'mid', 'near'][(shapeHash(id) >>> 16) % 3]);
        },
      ),
      RUNS,
    );
  });

  it('Req 5.20, 13.18: farther Ghosts are smaller, blurrier, fainter and slower', () => {
    const { far, mid, near } = DEPTH_TABLE;
    expect(far.sizePercent).toBeLessThan(mid.sizePercent);
    expect(mid.sizePercent).toBeLessThan(near.sizePercent);
    expect(far.blurPx).toBeGreaterThan(mid.blurPx);
    expect(mid.blurPx).toBeGreaterThan(near.blurPx);
    expect(far.opacityFactor).toBeLessThan(mid.opacityFactor);
    expect(far.travelFraction).toBeLessThan(mid.travelFraction);
    expect(near).toEqual({ sizePercent: 100, blurPx: 0, opacityFactor: 1, travelFraction: 1 });
  });

  // Feature: 03-atmosphere, Property 17: ghostScalePercent is bounded, monotonic and hits both ends
  it('Req 5.21: P17 the scale is an integer from 90 to 120, never shrinks with size, and hits both ends', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -500, max: 800 }),
        fc.integer({ min: 0, max: 300 }),
        (size, step) => {
          const scale = ghostScalePercent(size, 48, 160);
          expect(Number.isInteger(scale)).toBe(true);
          expect(scale).toBeGreaterThanOrEqual(90);
          expect(scale).toBeLessThanOrEqual(120);
          expect(ghostScalePercent(size + step, 48, 160)).toBeGreaterThanOrEqual(scale);
        },
      ),
      RUNS,
    );
    expect(ghostScalePercent(48, 48, 160)).toBe(90);
    expect(ghostScalePercent(160, 48, 160)).toBe(120);
    expect(ghostScalePercent(100, 160, 48)).toBe(90);
    expect(ghostScalePercent(Number.NaN, 48, 160)).toBe(90);
  });
});
