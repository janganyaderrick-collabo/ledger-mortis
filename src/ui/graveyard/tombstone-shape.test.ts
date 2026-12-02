import { describe, expect, it } from 'vitest';
import { normaliseDescription } from '../../core/analysis/normalise';
import {
  RIP_MIN_SIZE,
  crackCount,
  crackPaths,
  mossPath,
  mossSide,
  ripPosition,
  shapeHash,
  stoneOutline,
  tombstoneShape,
} from './tombstone-shape';
import type { StoneBox, TombstoneShape } from './tombstone-shape';

const GHOST_NAMES = ['Spectral Streaming', 'Gloom Gym', 'Moonlight Cloud Storage'] as const;
const SHAPES: readonly TombstoneShape[] = ['rounded', 'cross', 'obelisk'];

// Independent reference: 32-bit FNV-1a over UTF-16 code units, computed with BigInt.
function referenceHash(text: string): number {
  let hash = 0x811c9dc5n;
  for (let index = 0; index < text.length; index += 1) {
    hash = ((hash ^ BigInt(text.charCodeAt(index))) * 16777619n) & 0xffffffffn;
  }
  return Number(hash);
}

function box(height: number, x = 10, y = 50): StoneBox {
  return { x, y, width: 160, height };
}

function coordinates(path: string): readonly (readonly [number, number])[] {
  return Array.from(path.matchAll(/[ML](-?\d+) (-?\d+)/g), (match) => [
    Number(match[1]),
    Number(match[2]),
  ]);
}

describe('03-atmosphere shapeHash', () => {
  it('Req 3.3: is 32-bit FNV-1a, with the published test vectors', () => {
    expect(shapeHash('')).toBe(0x811c9dc5);
    expect(shapeHash('a')).toBe(0xe40c292c);
    expect(shapeHash('foobar')).toBe(0xbf9cf968);
  });

  it('Req 3.3: reads UTF-16 code units, so a character above U+FFFF counts as two units', () => {
    const astral = '\u{10400}';
    expect(astral).toHaveLength(2);
    expect(shapeHash(astral)).toBe(referenceHash(astral));
  });
});

describe('03-atmosphere tombstone shape of the three CSV sample Ghost names', () => {
  for (const name of GHOST_NAMES) {
    it(`Req 3.3, 3.5, 13.4: ${name} gets the shape, cracks and moss side of its hash`, () => {
      const normalised = normaliseDescription(name);
      const hash = referenceHash(normalised);
      expect(shapeHash(normalised)).toBe(hash);
      expect(tombstoneShape(normalised)).toBe(SHAPES[hash % 3]);
      expect(crackCount(normalised)).toBe(1 + ((hash >>> 3) % 2));
      expect(mossSide(normalised)).toBe((hash >>> 5) % 2 === 0 ? 'left' : 'right');
    });
  }

  it('Req 3.3: the same name in another letter case gives the same shape once normalised', () => {
    for (const name of GHOST_NAMES) {
      const lower = normaliseDescription(name);
      const upper = normaliseDescription(name.toUpperCase());
      expect(upper).toBe(lower);
      expect(tombstoneShape(upper)).toBe(tombstoneShape(lower));
    }
  });
});

describe('03-atmosphere stone geometry', () => {
  const heights = Array.from({ length: 160 - 48 + 1 }, (_, index) => 48 + index);

  it('Req 3.2, 3.4: every outline stays inside its slot for every height from 48 to 160', () => {
    for (const shape of SHAPES) {
      for (const height of heights) {
        const slot = box(height);
        const outline = stoneOutline(shape, slot);
        expect(outline.startsWith('M')).toBe(true);
        expect(outline.endsWith('Z')).toBe(true);
        expect(outline).not.toMatch(/NaN|undefined/);
        if (shape === 'rounded') {
          const arc = /A(\d+) (\d+) 0 0 1 (\d+) (\d+)/.exec(outline);
          expect(Number(arc?.[1])).toBe(80);
          expect(Number(arc?.[2])).toBeLessThanOrEqual(height);
          expect(Number(arc?.[2])).toBeGreaterThanOrEqual(28);
        }
        for (const [px, py] of coordinates(outline)) {
          expect(px).toBeGreaterThanOrEqual(slot.x);
          expect(px).toBeLessThanOrEqual(slot.x + slot.width);
          expect(py).toBeGreaterThanOrEqual(slot.y);
          expect(py).toBeLessThanOrEqual(slot.y + slot.height);
        }
      }
    }
  });

  it('Req 3.4: a rounded stone has a half-circle top once it is tall enough, a cross has arms, an obelisk a point', () => {
    expect(stoneOutline('rounded', box(160))).toContain('A80 80 0 0 1');
    const cross = coordinates(stoneOutline('cross', box(160)));
    expect(cross).toHaveLength(18);
    expect(Math.max(...cross.map(([px]) => px))).toBe(170);
    const obelisk = coordinates(stoneOutline('obelisk', box(160)));
    expect(obelisk[0]).toEqual([90, 50]);
    expect(obelisk).toHaveLength(11);
  });

  it('Req 3.5: cracks stay inside the stone above the epitaph and match the crack count', () => {
    for (const shape of SHAPES) {
      for (const height of heights) {
        for (const name of GHOST_NAMES) {
          const text = normaliseDescription(name);
          const slot = box(height);
          const cracks = crackPaths(text, shape, slot);
          expect(cracks).toHaveLength(crackCount(text));
          for (const crack of cracks) {
            expect(crack).not.toMatch(/NaN|undefined/);
            for (const [px, py] of coordinates(crack)) {
              expect(px).toBeGreaterThan(slot.x);
              expect(px).toBeLessThan(slot.x + slot.width);
              expect(py).toBeGreaterThanOrEqual(slot.y);
              expect(py).toBeLessThanOrEqual(slot.y + slot.height - 20);
            }
          }
        }
      }
    }
  });

  it('Req 3.5: the moss patch hugs the side that the hash picks and is at most 18 units wide', () => {
    for (const shape of SHAPES) {
      for (const name of GHOST_NAMES) {
        const text = normaliseDescription(name);
        const slot = box(120);
        const patch = mossPath(text, shape, slot);
        expect(patch).not.toMatch(/NaN|undefined/);
        const left = mossSide(text) === 'left';
        const numbers = Array.from(patch.matchAll(/-?\d+/g), (match) => Number(match[0]));
        const xs = numbers.filter((_, index) => index % 2 === 0);
        for (const px of xs) {
          if (left) {
            expect(px).toBeGreaterThanOrEqual(slot.x);
            expect(px).toBeLessThanOrEqual(slot.x + 18);
          } else {
            expect(px).toBeLessThanOrEqual(slot.x + slot.width);
            expect(px).toBeGreaterThanOrEqual(slot.x + slot.width - 18);
          }
        }
      }
    }
  });

  it('Req 3.6: RIP is centred and sits above the first epitaph line for every height from 72', () => {
    expect(RIP_MIN_SIZE).toBe(72);
    for (const shape of SHAPES) {
      for (const height of heights.filter((value) => value >= RIP_MIN_SIZE)) {
        const slot = box(height);
        const spot = ripPosition(shape, slot);
        expect(spot.x).toBe(slot.x + 80);
        expect(spot.y).toBeLessThanOrEqual(slot.y + slot.height - 44);
        expect(spot.y).toBeGreaterThan(slot.y);
      }
    }
  });
});
