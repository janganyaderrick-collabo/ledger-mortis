import { floorDiv, floorLog2 } from './int-math';

export const MIN_TOMBSTONE_SIZE = 48;
export const MAX_TOMBSTONE_SIZE = 160;

// Log-scaled height: integer base-2 logarithm of total relative to that of the largest total.
export function tombstoneSize(total: number, maxTotal: number): number {
  if (total < 1) return MIN_TOMBSTONE_SIZE;
  const maxLog = floorLog2(maxTotal);
  if (maxLog === 0) return MAX_TOMBSTONE_SIZE;
  const log = Math.min(floorLog2(total), maxLog);
  return MIN_TOMBSTONE_SIZE + floorDiv((MAX_TOMBSTONE_SIZE - MIN_TOMBSTONE_SIZE) * log, maxLog);
}
