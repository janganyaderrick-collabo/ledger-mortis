import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { MAX_TOMBSTONE_SIZE, MIN_TOMBSTONE_SIZE } from '../../core/index';
import { epitaphName, fogOpacity, layoutTombstones } from './tombstone-layout';
import type { GhostSlot, TombstoneSlot } from './tombstone-layout';

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const RUNS = { numRuns: 200 };

const layoutInput = fc
  .array(
    fc.record({
      size: fc.integer({ min: MIN_TOMBSTONE_SIZE, max: MAX_TOMBSTONE_SIZE }),
      ghosts: fc.integer({ min: 0, max: 8 }),
    }),
    { minLength: 0, maxLength: 12 },
  )
  .map((items) => ({
    sizes: items.map((item) => item.size),
    ghostCounts: items.map((item) => item.ghosts),
  }));

function overlap(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

function inside(box: Box, width: number, height: number): boolean {
  return box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height;
}

function isWholeNumber(value: number): boolean {
  return Number.isInteger(value);
}

function boxValues(box: Box): number[] {
  return [box.x, box.y, box.width, box.height];
}

describe('02-graveyard tombstone layout properties', () => {
  it('[P2] Req 10.1, 10.2: tombstones never overlap and stay inside the viewBox', () => {
    fc.assert(
      fc.property(layoutInput, ({ sizes, ghostCounts }) => {
        const layout = layoutTombstones(sizes, ghostCounts);
        expect(layout.slots).toHaveLength(sizes.length);
        layout.slots.forEach((slot: TombstoneSlot, index: number) => {
          expect(inside(slot, layout.width, layout.height)).toBe(true);
          layout.slots.slice(index + 1).forEach((other) => {
            expect(overlap(slot, other)).toBe(false);
          });
        });
      }),
      RUNS,
    );
  });

  it('[P2] Req 10.1, 10.8: ghosts stay inside the viewBox and never touch any tombstone', () => {
    fc.assert(
      fc.property(layoutInput, ({ sizes, ghostCounts }) => {
        const layout = layoutTombstones(sizes, ghostCounts);
        layout.slots.forEach((slot, index) => {
          expect(slot.ghosts).toHaveLength(ghostCounts[index] ?? -1);
          slot.ghosts.forEach((ghost: GhostSlot) => {
            expect(inside(ghost, layout.width, layout.height)).toBe(true);
            layout.slots.forEach((other) => {
              expect(overlap(ghost, other)).toBe(false);
            });
          });
        });
      }),
      RUNS,
    );
  });

  it('[P2] Req 10.1, 10.2: every coordinate is a finite integer and the layout is deterministic', () => {
    fc.assert(
      fc.property(layoutInput, ({ sizes, ghostCounts }) => {
        const layout = layoutTombstones(sizes, ghostCounts);
        const values = [
          layout.width,
          layout.height,
          ...layout.slots.flatMap((slot) => [
            ...boxValues(slot),
            ...slot.ghosts.flatMap(boxValues),
          ]),
        ];
        expect(values.every(isWholeNumber)).toBe(true);
        expect(layoutTombstones(sizes, ghostCounts)).toEqual(layout);
      }),
      RUNS,
    );
  });

  it('[P2] Req 10.2: more than 12 inputs still give at most 12 slots', () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 0, max: 300 }), { maxLength: 40 }), (sizes) => {
        expect(
          layoutTombstones(
            sizes,
            sizes.map(() => 1),
          ).slots.length,
        ).toBe(Math.min(sizes.length, 12));
      }),
      RUNS,
    );
  });

  it('[P2] Req 10.10: fog opacity never decreases when the level rises and stays in 0 to 0.7', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 99 }), (level) => {
        expect(fogOpacity(level + 1)).toBeGreaterThanOrEqual(fogOpacity(level));
        expect(fogOpacity(level)).toBeGreaterThanOrEqual(0);
        expect(fogOpacity(level)).toBeLessThanOrEqual(0.7);
      }),
      RUNS,
    );
  });

  it('[P2] Req 10.7: epitaph names are never longer than 18 characters and never throw', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 60 }), (name) => {
        expect(Array.from(epitaphName(name)).length).toBeLessThanOrEqual(18);
      }),
      RUNS,
    );
  });
});
