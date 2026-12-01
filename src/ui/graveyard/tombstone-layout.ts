// Pure SVG coordinates for the graveyard. No React, no DOM, no randomness.
// Every value is an integer in SVG user units, so layouts compare and print exactly.
import { MAX_TOMBSTONE_SIZE, MIN_TOMBSTONE_SIZE } from '../../core/index';

// Req 10.2: at most 12 tombstones are drawn.
export const MAX_DRAWN_TOMBSTONES = 12;

export const VIEW_WIDTH = 720;
export const COLUMNS = 4;
// Req 21.7: on a phone the graveyard has 2 columns, so the stones and epitaphs stay readable.
export const NARROW_COLUMNS = 2;
export const CELL_WIDTH = 180;
export const CELL_HEIGHT = 220;

// Every stone has the same width so the epitaph fits; only the height carries the amount.
export const STONE_WIDTH = 160;
export const STONE_CORNER = 40;
const STONE_MARGIN_X = 10;
const STONE_MARGIN_BOTTOM = 10;

export const GHOST_WIDTH = 24;
export const GHOST_HEIGHT = 36;
const GHOST_TOP = 8;
const GHOST_MAX_SPACING = 28;

// Req 10.8: the ghost band (8 to 44 from the cell top) stays above the tallest stone (top at 50).
export interface GhostSlot {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface TombstoneSlot {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly ghosts: readonly GhostSlot[];
}

export interface GraveyardLayout {
  readonly width: number;
  readonly height: number;
  readonly slots: readonly TombstoneSlot[];
}

function clampSize(size: number): number {
  const whole = Math.trunc(size);
  if (!(whole >= MIN_TOMBSTONE_SIZE)) return MIN_TOMBSTONE_SIZE;
  return whole > MAX_TOMBSTONE_SIZE ? MAX_TOMBSTONE_SIZE : whole;
}

function ghostSlots(cellX: number, cellY: number, count: number): readonly GhostSlot[] {
  const whole = count >= 1 ? Math.trunc(count) : 0;
  const room = STONE_WIDTH - GHOST_WIDTH;
  const spacing = whole <= 1 ? 0 : Math.min(GHOST_MAX_SPACING, Math.trunc(room / (whole - 1)));
  const slots: GhostSlot[] = [];
  for (let index = 0; index < whole; index += 1) {
    slots.push({
      x: cellX + STONE_MARGIN_X + index * spacing,
      y: cellY + GHOST_TOP,
      width: GHOST_WIDTH,
      height: GHOST_HEIGHT,
    });
  }
  return slots;
}

// Req 10.1, 10.2, 21.7: places up to 12 stones in a grid of 4 columns (or 2 on a phone), in the
// given order. sizes[i] is the Tombstone_Size of stone i and ghostCounts[i] its number of
// unbanished Ghosts. The Scene is as wide as its columns.
export function layoutTombstones(
  sizes: readonly number[],
  ghostCounts: readonly number[],
  columns: number = COLUMNS,
): GraveyardLayout {
  const across = columns === NARROW_COLUMNS ? NARROW_COLUMNS : COLUMNS;
  const count = Math.min(sizes.length, MAX_DRAWN_TOMBSTONES);
  const rows = Math.max(1, Math.ceil(count / across));
  const slots: TombstoneSlot[] = [];
  for (let index = 0; index < count; index += 1) {
    const cellX = (index % across) * CELL_WIDTH;
    const cellY = Math.trunc(index / across) * CELL_HEIGHT;
    const height = clampSize(sizes[index] ?? MIN_TOMBSTONE_SIZE);
    slots.push({
      x: cellX + STONE_MARGIN_X,
      y: cellY + CELL_HEIGHT - STONE_MARGIN_BOTTOM - height,
      width: STONE_WIDTH,
      height,
      ghosts: ghostSlots(cellX, cellY, ghostCounts[index] ?? 0),
    });
  }
  return { width: across * CELL_WIDTH, height: rows * CELL_HEIGHT, slots };
}

// Req 10.10: fog opacity from the Fog_Level, in thousandths so no rounding noise appears.
// 0 gives 0, 100 gives 0.7, and it never decreases when the level rises.
export function fogOpacity(level: number): number {
  const whole = Math.trunc(level);
  const clamped = !(whole > 0) ? 0 : whole > 100 ? 100 : whole;
  return (clamped * 7) / 1000;
}

// Req 10.7: names above 18 characters are cut to 17 characters plus "…" (SVG text only).
export function epitaphName(name: string): string {
  const letters = Array.from(name);
  return letters.length > 18 ? letters.slice(0, 17).join('') + '…' : name;
}
