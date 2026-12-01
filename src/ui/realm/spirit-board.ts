// Pure geometry and timing of the spirit board on the realm page. No React, no DOM, no clock,
// no randomness: the same message always gives the same path.
//
// The board is drawn in a 1600 by 1000 view box, laid out like a classic talking board: the
// letters A to M on an upper arc, N to Z on a lower arc, the digits in a row, YES and NO in the
// top corners and GOODBYE at the bottom. The planchette moves in percent of the board.

export const BOARD_WIDTH = 1600;
export const BOARD_HEIGHT = 1000;

const UPPER = 'ABCDEFGHIJKLM';
const LOWER = 'NOPQRSTUVWXYZ';
const DIGITS = '1234567890';

export interface BoardGlyph {
  readonly char: string;
  readonly x: number; // view box units
  readonly y: number;
  readonly rotate: number; // degrees, so the letters fan along their arc
}

export interface BoardPoint {
  readonly x: number; // percent of the board width
  readonly y: number; // percent of the board height
}

export type Answer = 'listening' | 'yes' | 'no';
export type Anchor = 'rest' | 'yes' | 'no' | 'you';

// Where the planchette rests, answers, and finally points at the visitor (view box units).
const ANCHOR_UNITS: Readonly<Record<Anchor, readonly [number, number]>> = {
  rest: [800, 585],
  yes: [400, 205],
  no: [1200, 205],
  you: [800, 905],
};

// Letters on the upper half of an ellipse, evenly spaced across the width (so the letters at the
// steep ends do not crowd), each turned along the curve.
function arc(
  letters: string,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  reach: number,
): BoardGlyph[] {
  const step = (2 * reach) / (letters.length - 1);
  return Array.from(letters, (char, index) => {
    const u = -reach + index * step;
    const root = Math.sqrt(1 - u * u);
    const slope = (ry * u) / (rx * root);
    return {
      char,
      x: Math.round(cx + rx * u),
      y: Math.round(cy - ry * root),
      rotate: Math.round((Math.atan(slope) * 180) / Math.PI),
    };
  });
}

const GLYPHS: readonly BoardGlyph[] = [
  ...arc(UPPER, 800, 660, 620, 320, 0.9),
  ...arc(LOWER, 800, 740, 500, 230, 0.88),
  ...Array.from(DIGITS, (char, index) => ({
    char,
    x: Math.round(470 + (index * 660) / 9),
    y: 838,
    rotate: 0,
  })),
];

const BY_CHAR: ReadonlyMap<string, BoardGlyph> = new Map(
  GLYPHS.map((glyph) => [glyph.char, glyph]),
);

// Every letter and digit of the board, in reading order.
export function boardGlyphs(): readonly BoardGlyph[] {
  return GLYPHS;
}

function toPercent(x: number, y: number): BoardPoint {
  return {
    x: Math.round((x / BOARD_WIDTH) * 10000) / 100,
    y: Math.round((y / BOARD_HEIGHT) * 10000) / 100,
  };
}

export function anchorPoint(anchor: Anchor): BoardPoint {
  const [x, y] = ANCHOR_UNITS[anchor];
  return toPercent(x, y);
}

export function anchorUnits(anchor: Anchor): readonly [number, number] {
  return ANCHOR_UNITS[anchor];
}

// The point of a letter or digit on the board, or null for anything else.
export function letterPoint(char: string): BoardPoint | null {
  const glyph = BY_CHAR.get(char.toUpperCase());
  return glyph === undefined ? null : toPercent(glyph.x, glyph.y);
}

export interface PathFrame {
  readonly offset: number; // 0 to 1 of the whole spelling
  readonly x: number; // percent of the board
  readonly y: number;
  readonly tilt: number; // degrees the planchette leans while it travels
  readonly turn: number; // 0, or 180 when it points at the visitor
}

export interface Arrival {
  readonly char: string;
  readonly index: number; // position in the message
  readonly at: number; // seconds after the spelling starts
}

export interface SpellPlan {
  readonly seconds: number;
  readonly frames: readonly PathFrame[];
  readonly arrivals: readonly Arrival[];
}

export const MOVE_SECONDS = 0.46;
export const HOLD_SECONDS = 0.26;
export const GAP_SECONDS = 0.55;
export const FINALE_SECONDS = 1.1;

interface Stop {
  readonly time: number;
  readonly point: BoardPoint;
  readonly tilt: number;
  readonly turn: number;
}

function tiltBetween(from: BoardPoint, to: BoardPoint): number {
  const lean = Math.round((to.x - from.x) / 2.5);
  return Math.max(-12, Math.min(12, lean));
}

// Pure: the path that spells `message` letter by letter, resting between words, and ends with
// the planchette turned to point at the visitor.
export function spellPlan(message: string): SpellPlan {
  const rest = anchorPoint('rest');
  const stops: Stop[] = [{ time: 0, point: rest, tilt: 0, turn: 0 }];
  const arrivals: Arrival[] = [];
  let time = 0;
  let here = rest;

  const travel = (
    to: BoardPoint,
    moveSeconds: number,
    holdSeconds: number,
    turn: number,
  ): number => {
    const tilt = tiltBetween(here, to);
    time += moveSeconds;
    const arrive = time;
    stops.push({ time: arrive, point: to, tilt, turn });
    time += holdSeconds;
    stops.push({ time, point: to, tilt: 0, turn });
    here = to;
    return arrive;
  };

  Array.from(message).forEach((char, index) => {
    const point = letterPoint(char);
    if (point !== null) {
      const at = travel(point, MOVE_SECONDS, HOLD_SECONDS, 0);
      arrivals.push({ char: char.toUpperCase(), index, at: Math.round(at * 1000) / 1000 });
    } else if (char === ' ' && here !== rest) {
      travel(rest, GAP_SECONDS / 2, GAP_SECONDS / 2, 0);
    }
  });
  travel(anchorPoint('you'), FINALE_SECONDS, 0.4, 180);

  const seconds = Math.round(time * 1000) / 1000;
  const frames = stops.map((stop) => ({
    offset: seconds === 0 ? 0 : Math.round((stop.time / time) * 100000) / 100000,
    x: stop.point.x,
    y: stop.point.y,
    tilt: stop.tilt,
    turn: stop.turn,
  }));
  return { seconds, frames, arrivals };
}

// Pure: what the board answers while the visitor pastes: YES for a format it can read, NO for
// text it cannot, and it keeps listening while the ledger is empty.
export function answerFor(format: 'csv' | 'mobile-money-sms' | 'unknown' | null): Answer {
  if (format === null) return 'listening';
  return format === 'unknown' ? 'no' : 'yes';
}

export function answerAnchor(answer: Answer): Anchor {
  return answer === 'listening' ? 'rest' : answer;
}
