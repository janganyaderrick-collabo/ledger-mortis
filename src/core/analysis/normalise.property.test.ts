import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { isWhitespaceCode } from '../model/chars';
import { normaliseDescription } from './normalise';

const RUNS = { numRuns: 200 };

const anyUnitsArb: fc.Arbitrary<string> = fc.string({
  unit: fc.oneof(
    fc.integer({ min: 0, max: 0xffff }).map((c) => String.fromCharCode(c)),
    fc.constantFrom(' ', '\t', '\n', '\u00a0', 'a', 'Z', '-'),
  ),
  maxLength: 40,
});

// Re-cases ASCII letters and re-spaces whitespace without changing the meaning.
const variantArb = (text: string): fc.Arbitrary<string> =>
  fc.array(fc.boolean(), { minLength: text.length, maxLength: text.length }).map((flips) => {
    let out = '';
    for (let i = 0; i < text.length; i += 1) {
      const ch = text.charAt(i);
      const flip = flips[i] === true;
      if (isWhitespaceCode(ch.charCodeAt(0))) {
        out += flip ? '\t \u00a0' : ch;
      } else {
        out += flip && /[a-z]/.test(ch) ? ch.toUpperCase() : ch;
      }
    }
    return out;
  });

describe('normaliseDescription properties', () => {
  // Feature: 02-graveyard, Property 1: Normaliser is idempotent, case- and whitespace-insensitive, and total
  it('Req 1.4, 1.5, 1.6: P1 idempotent, clean output, never throws', () => {
    fc.assert(
      fc.property(anyUnitsArb, (text) => {
        const once = normaliseDescription(text);
        expect(normaliseDescription(once)).toBe(once);
        expect(once).toBe(once.trim());
        expect(/\s\s/.test(once)).toBe(false);
        expect(/[A-Z]/.test(once)).toBe(false);
      }),
      RUNS,
    );
  });

  // Feature: 02-graveyard, Property 1: Normaliser is idempotent, case- and whitespace-insensitive, and total
  it('Req 1.1, 1.2, 1.3, 1.7: P1 ASCII case and whitespace variants normalise alike', () => {
    fc.assert(
      fc.property(
        fc
          .string({ unit: fc.constantFrom('a', 'B', 'c', 'D', ' ', '\t', 'é', '1'), maxLength: 30 })
          .chain((text) => fc.tuple(fc.constant(text), variantArb(text))),
        ([text, variant]) => {
          expect(normaliseDescription(variant)).toBe(normaliseDescription(text));
        },
      ),
      RUNS,
    );
  });
});
