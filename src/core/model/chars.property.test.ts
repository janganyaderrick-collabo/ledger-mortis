import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  asciiLowerCode,
  isAsciiDigit,
  isAsciiLetter,
  isAsciiUpperOrDigit,
  startsWithKeywordAt,
} from './chars';

const RUNS = { numRuns: 300 };
// Every UTF-16 code unit, so the helpers are checked far outside ASCII as well.
const codeUnit = fc.integer({ min: 0, max: 0xffff });

describe('chars properties', () => {
  it('Req 19.1: isAsciiDigit, isAsciiLetter and isAsciiUpperOrDigit agree with their ASCII classes for every code unit', () => {
    fc.assert(
      fc.property(codeUnit, (code) => {
        const char = String.fromCharCode(code);
        expect(isAsciiDigit(code)).toBe(/^[0-9]$/.test(char));
        expect(isAsciiLetter(code)).toBe(/^[A-Za-z]$/.test(char));
        expect(isAsciiUpperOrDigit(code)).toBe(/^[A-Z0-9]$/.test(char));
      }),
      RUNS,
    );
  });

  it('Req 19.1: asciiLowerCode folds A to Z like toLowerCase and leaves every other code unit alone', () => {
    fc.assert(
      fc.property(codeUnit, (code) => {
        const folded = asciiLowerCode(code);
        if (code >= 65 && code <= 90) {
          expect(folded).toBe(String.fromCharCode(code).toLowerCase().charCodeAt(0));
        } else {
          expect(folded).toBe(code);
        }
        expect(asciiLowerCode(folded)).toBe(folded);
      }),
      RUNS,
    );
  });

  it('Req 19.1: startsWithKeywordAt finds a keyword inserted in any letter case and never reads past the text', () => {
    const keyword = fc.stringMatching(/^[a-z]{1,8}$/);
    fc.assert(
      fc.property(fc.string(), fc.string(), keyword, fc.boolean(), (before, after, word, upper) => {
        const text = before + (upper ? word.toUpperCase() : word) + after;
        expect(startsWithKeywordAt(text, before.length, word)).toBe(true);
        expect(startsWithKeywordAt(text, -1, word)).toBe(false);
        expect(startsWithKeywordAt(text, text.length - word.length + 1, word)).toBe(false);
      }),
      RUNS,
    );
  });

  it('Req 19.1: startsWithKeywordAt is true exactly when the ASCII-folded slice equals the keyword', () => {
    fc.assert(
      fc.property(
        fc.string({ maxLength: 12 }),
        fc.integer({ min: -2, max: 14 }),
        fc.stringMatching(/^[a-z]{0,4}$/),
        (text, index, word) => {
          const slice = text.slice(index, index + word.length);
          const folded = Array.from(slice, (char) =>
            String.fromCharCode(asciiLowerCode(char.charCodeAt(0))),
          ).join('');
          const expected = index >= 0 && index + word.length <= text.length && folded === word;
          expect(startsWithKeywordAt(text, index, word)).toBe(expected);
        },
      ),
      RUNS,
    );
  });
});
