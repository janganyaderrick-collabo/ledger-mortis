import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  GAP_SECONDS,
  HOLD_SECONDS,
  MOVE_SECONDS,
  anchorPoint,
  answerFor,
  boardGlyphs,
  letterPoint,
  spellPlan,
} from './spirit-board';

const BOARD_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890';

// Feature: 03-atmosphere, Property 25: the spirit board path is deterministic and stays on the board.
describe('03-atmosphere spirit board', () => {
  it('Req 19.3: the board carries A to Z and 0 to 9 once each, inside the board', () => {
    const glyphs = boardGlyphs();
    expect(glyphs.map((glyph) => glyph.char).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890');
    for (const glyph of glyphs) {
      expect(glyph.x).toBeGreaterThan(0);
      expect(glyph.x).toBeLessThan(BOARD_WIDTH);
      expect(glyph.y).toBeGreaterThan(0);
      expect(glyph.y).toBeLessThan(BOARD_HEIGHT);
    }
    // The two arcs bulge upwards: M and Z sit lower than the middle of their arc.
    expect(letterPoint('G')?.y).toBeLessThan(letterPoint('A')?.y ?? 0);
    expect(letterPoint('T')?.y).toBeLessThan(letterPoint('N')?.y ?? 0);
    expect(letterPoint('a')).toEqual(letterPoint('A'));
    expect(letterPoint('!')).toBeNull();
  });

  it('Req 19.4: the message spells its 18 letters in order and ends pointing at the visitor', () => {
    const plan = spellPlan('FEED ME YOUR RECEIPTS');
    expect(plan.arrivals.map((arrival) => arrival.char).join('')).toBe('FEEDMEYOURRECEIPTS');
    const last = plan.frames.at(-1);
    expect(last?.turn).toBe(180);
    expect({ x: last?.x, y: last?.y }).toEqual(anchorPoint('you'));
    expect(plan.frames[0]).toMatchObject({ offset: 0, ...anchorPoint('rest'), turn: 0 });
    // Roughly 18 letters of move and hold, 3 word gaps and the finale: about 16 seconds.
    expect(plan.seconds).toBeGreaterThan(18 * (MOVE_SECONDS + HOLD_SECONDS) + 2 * GAP_SECONDS);
    expect(plan.seconds).toBeLessThan(20);
  });

  it('Req 19.4: property: any message gives a deterministic path whose offsets rise from 0 to 1 on the board', () => {
    fc.assert(
      fc.property(
        fc.string({ unit: fc.constantFrom(...Array.from(`${BOARD_CHARS} .,!?`)), maxLength: 40 }),
        (message) => {
          const plan = spellPlan(message);
          expect(spellPlan(message)).toStrictEqual(plan);
          const offsets = plan.frames.map((frame) => frame.offset);
          expect(offsets[0]).toBe(0);
          expect(offsets.at(-1)).toBe(1);
          for (let index = 1; index < offsets.length; index += 1) {
            expect(offsets[index] ?? 0).toBeGreaterThanOrEqual(offsets[index - 1] ?? 0);
          }
          for (const frame of plan.frames) {
            expect(frame.x).toBeGreaterThanOrEqual(0);
            expect(frame.x).toBeLessThanOrEqual(100);
            expect(frame.y).toBeGreaterThanOrEqual(0);
            expect(frame.y).toBeLessThanOrEqual(100);
            expect(Math.abs(frame.tilt)).toBeLessThanOrEqual(12);
          }
          const letters = Array.from(message).filter((char) => letterPoint(char) !== null);
          expect(plan.arrivals).toHaveLength(letters.length);
          for (let index = 1; index < plan.arrivals.length; index += 1) {
            expect(plan.arrivals[index]?.at ?? 0).toBeGreaterThan(
              plan.arrivals[index - 1]?.at ?? 0,
            );
          }
        },
      ),
      { numRuns: 120 },
    );
  });

  it('Req 19.5: the board answers YES for a format it reads, NO for one it cannot, and listens while empty', () => {
    expect(answerFor(null)).toBe('listening');
    expect(answerFor('csv')).toBe('yes');
    expect(answerFor('mobile-money-sms')).toBe('yes');
    expect(answerFor('unknown')).toBe('no');
    expect(anchorPoint('yes').x).toBeLessThan(50);
    expect(anchorPoint('no').x).toBeGreaterThan(50);
  });

  it('Req 19.4: each letter is held for HOLD_SECONDS after a move of MOVE_SECONDS', () => {
    const plan = spellPlan('AB');
    expect(plan.arrivals[0]?.at).toBeCloseTo(MOVE_SECONDS, 6);
    expect(plan.arrivals[1]?.at).toBeCloseTo(2 * MOVE_SECONDS + HOLD_SECONDS, 6);
  });
});
