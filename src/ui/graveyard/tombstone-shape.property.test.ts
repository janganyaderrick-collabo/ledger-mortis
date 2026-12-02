import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { normaliseDescription } from '../../core/analysis/normalise';
import { crackCount, mossSide, shapeHash, tombstoneShape } from './tombstone-shape';

const RUNS = { numRuns: 200 };
const SHAPES = ['rounded', 'cross', 'obelisk'];

const anyText = fc.string({ unit: 'binary', maxLength: 60 });

// Flips the case of every ASCII letter: a case change that the Module 2 normaliser undoes.
function swapAsciiCase(text: string): string {
  return Array.from(text, (character) => {
    const lower = character.toLowerCase();
    const upper = character.toUpperCase();
    if (character.length !== 1 || character.charCodeAt(0) > 127) return character;
    return character === lower ? upper : lower;
  }).join('');
}

describe('03-atmosphere tombstone shape properties', () => {
  // Feature: 03-atmosphere, Property 4: Tombstone_Shape is one of three values and deterministic
  it('Req 3.3: the shape is one of three values, is the same on a second call and depends only on the hash modulo 3', () => {
    fc.assert(
      fc.property(anyText, (text) => {
        const shape = tombstoneShape(text);
        expect(SHAPES).toContain(shape);
        expect(tombstoneShape(text)).toBe(shape);
        expect(shape).toBe(SHAPES[shapeHash(text) % 3]);
      }),
      RUNS,
    );
  });

  // Feature: 03-atmosphere, Property 5: Tombstone_Shape and crack/moss choice are stable under letter-case changes to an already-normalised description
  it('Req 3.3, 13.3: two raw texts that differ only in letter case give the same shape, cracks and moss once normalised', () => {
    fc.assert(
      fc.property(anyText, (raw) => {
        const normalised = normaliseDescription(raw);
        const other = normaliseDescription(swapAsciiCase(raw));
        expect(other).toBe(normalised);
        expect(tombstoneShape(other)).toBe(tombstoneShape(normalised));
        expect(crackCount(other)).toBe(crackCount(normalised));
        expect(mossSide(other)).toBe(mossSide(normalised));
      }),
      RUNS,
    );
  });

  // Feature: 03-atmosphere, Property 6: Crack count and moss side stay in range
  it('Req 3.5, 13.3: the crack count is 1 or 2 and the moss side is left or right, from the bit formulas', () => {
    fc.assert(
      fc.property(anyText, (text) => {
        const hash = shapeHash(text);
        expect([1, 2]).toContain(crackCount(text));
        expect(crackCount(text)).toBe(1 + ((hash >>> 3) % 2));
        expect(['left', 'right']).toContain(mossSide(text));
        expect(mossSide(text)).toBe((hash >>> 5) % 2 === 0 ? 'left' : 'right');
      }),
      RUNS,
    );
  });
});
