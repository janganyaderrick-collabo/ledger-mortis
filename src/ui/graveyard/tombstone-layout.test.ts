import { describe, expect, it } from 'vitest';
import {
  CELL_HEIGHT,
  VIEW_WIDTH,
  epitaphName,
  fogOpacity,
  layoutTombstones,
} from './tombstone-layout';

describe('02-graveyard layoutTombstones', () => {
  it('Req 10.1: an empty graveyard has one empty row and no slots', () => {
    const layout = layoutTombstones([], []);
    expect(layout.slots).toHaveLength(0);
    expect(layout.width).toBe(VIEW_WIDTH);
    expect(layout.height).toBe(CELL_HEIGHT);
  });

  it('Req 10.2: places at most 12 tombstones in 3 rows of 4', () => {
    const layout = layoutTombstones(new Array<number>(20).fill(100), new Array<number>(20).fill(0));
    expect(layout.slots).toHaveLength(12);
    expect(layout.height).toBe(3 * CELL_HEIGHT);
  });

  it('Req 10.4, 10.6: keeps the given height and clamps it into 48 to 160', () => {
    const layout = layoutTombstones([160, 48, 10, 999], [0, 0, 0, 0]);
    expect(layout.slots.map((slot) => slot.height)).toEqual([160, 48, 48, 160]);
  });

  it('Req 10.8: puts each ghost above its own tombstone', () => {
    const layout = layoutTombstones([160], [3]);
    const slot = layout.slots[0];
    expect(slot?.ghosts).toHaveLength(3);
    for (const ghost of slot?.ghosts ?? []) {
      expect(ghost.y + ghost.height).toBeLessThanOrEqual(slot?.y ?? 0);
    }
  });

  it('Req 10.1: gives NaN and fractions no way into the layout', () => {
    const layout = layoutTombstones([Number.NaN, 77.9], [Number.NaN, 1.5]);
    expect(layout.slots.map((slot) => slot.height)).toEqual([48, 77]);
    expect(layout.slots.map((slot) => slot.ghosts.length)).toEqual([0, 1]);
  });
});

describe('02-graveyard fogOpacity', () => {
  it('Req 10.10: is 0 at level 0 and at least 0.6 at level 100', () => {
    expect(fogOpacity(0)).toBe(0);
    expect(fogOpacity(100)).toBeGreaterThanOrEqual(0.6);
    expect(fogOpacity(-5)).toBe(0);
    expect(fogOpacity(400)).toBe(fogOpacity(100));
  });
});

describe('02-graveyard epitaphName', () => {
  it('Req 10.7: keeps 18 characters and cuts longer names to 17 plus an ellipsis', () => {
    expect(epitaphName('Spectral Streaming')).toBe('Spectral Streaming');
    expect(epitaphName('Moonlight Cloud Storage')).toBe('Moonlight Cloud S…');
  });
});
