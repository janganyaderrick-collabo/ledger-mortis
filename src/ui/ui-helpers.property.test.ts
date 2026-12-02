import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { dataUrlBytes } from './audio/sample-loader';
import { formatFeedback } from './import/format-feedback';
import { ghostsFoundLine, guideLine, GUIDE_LINES } from './guide/guide-text';
import { pageForHash } from './page-route';
import type { GuideState } from './state/app-state';

const RUNS = { numRuns: 200 };
const STATES: readonly GuideState[] = [
  'summon',
  'import-error',
  'empty-result',
  'graveyard-ready',
  'ghosts-found',
  'banished',
  'all-banished',
];

describe('UI helper properties', () => {
  it('Req 17.8: only the exact hash "#/realm" opens the realm; every other hash is the gate', () => {
    fc.assert(
      fc.property(fc.string(), (hash) => {
        expect(pageForHash(hash)).toBe(hash === '#/realm' ? 'realm' : 'gate');
      }),
      RUNS,
    );
  });

  it('Req 11.1, 11.6, 11.7: every state and ghost count gives one non-empty line with no line break', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...STATES),
        fc.integer({ min: 0, max: 10_000 }),
        (state, count) => {
          const line = guideLine(state, count);
          expect(line.length).toBeGreaterThan(0);
          expect(line).not.toMatch(/[\r\n]/);
          expect(guideLine(state, count)).toBe(line);
          if (state === 'ghosts-found') expect(line).toBe(ghostsFoundLine(count));
        },
      ),
      RUNS,
    );
  });

  it('Req 11.6, 11.7: the ghosts-found line names the count in digits, singular only for 1', () => {
    fc.assert(
      fc.property(fc.integer({ min: 2, max: 1_000_000 }), (count) => {
        const line = ghostsFoundLine(count);
        expect(line.startsWith(`${String(count)} ghosts found.`)).toBe(true);
      }),
      RUNS,
    );
    expect(ghostsFoundLine(1)).toBe(GUIDE_LINES.ghostsFoundOne);
  });

  it('Req 9.4, 9.5: whitespace gets no feedback; any other text gets one of the three fixed messages', () => {
    const messages = [
      'Detected format: CSV',
      'Detected format: Mobile-money SMS',
      'Format not recognised',
    ];
    fc.assert(
      fc.property(fc.string(), (text) => {
        const feedback = formatFeedback(text);
        if (text.trim() === '') expect(feedback).toBeNull();
        else expect(messages).toContain(feedback);
      }),
      RUNS,
    );
  });

  it('Req 17.13: a base64 data URL decodes back to the exact bytes it was made from', () => {
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 512 }), (bytes) => {
        const base64 = btoa(String.fromCharCode(...bytes));
        const decoded = new Uint8Array(dataUrlBytes(`data:audio/mpeg;base64,${base64}`));
        expect(Array.from(decoded)).toEqual(Array.from(bytes));
        expect(Array.from(new Uint8Array(dataUrlBytes(base64)))).toEqual(Array.from(bytes));
      }),
      RUNS,
    );
  });
});
