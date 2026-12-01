// Pure depth of a drawn ghost: far ghosts are smaller, blurrier, fainter and slower than near ones.
// No React, no DOM, no randomness.
import { shapeHash } from '../graveyard/tombstone-shape';

export type GhostDepth = 'far' | 'mid' | 'near';

export interface DepthLook {
  readonly sizePercent: number;
  readonly blurPx: number;
  readonly opacityFactor: number;
  readonly travelFraction: number;
}

// Req 5.20: size, CSS blur, opacity factor and the share of the roam distance for each depth.
export const DEPTH_TABLE: Readonly<Record<GhostDepth, DepthLook>> = {
  far: { sizePercent: 70, blurPx: 1.5, opacityFactor: 0.65, travelFraction: 0.6 },
  mid: { sizePercent: 85, blurPx: 0.7, opacityFactor: 0.85, travelFraction: 0.8 },
  near: { sizePercent: 100, blurPx: 0, opacityFactor: 1, travelFraction: 1 },
};

const DEPTHS: readonly GhostDepth[] = ['far', 'mid', 'near'];

// Req 5.7, 5.20: the first Ghost (order 0) is always near, so one Ghost always crosses the whole
// Scene. The others take ["far", "mid", "near"][(Shape_Hash >>> 16) % 3].
export function ghostDepth(ghostId: string, order: number): GhostDepth {
  if (order === 0) return 'near';
  return DEPTHS[(shapeHash(ghostId) >>> 16) % 3] ?? 'near';
}

// Req 5.21: a Ghost grows a little with the amount spent: 90 + floor(30 x (size - min) / (max - min)),
// clamped to 90 to 120, and 90 when the range is empty.
export function ghostScalePercent(size: number, minSize: number, maxSize: number): number {
  if (!(maxSize > minSize)) return 90;
  const grown = 90 + Math.floor((30 * (Math.trunc(size) - minSize)) / (maxSize - minSize));
  if (Number.isNaN(grown)) return 90;
  return Math.max(90, Math.min(120, grown));
}
