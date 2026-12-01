import { describe, expect, it } from 'vitest';
import { MAX_TOMBSTONE_SIZE, MIN_TOMBSTONE_SIZE, tombstoneSize } from './tombstone-size';

describe('tombstoneSize', () => {
  it('Req 10.4: the bounds are 48 and 160', () => {
    expect(MIN_TOMBSTONE_SIZE).toBe(48);
    expect(MAX_TOMBSTONE_SIZE).toBe(160);
  });

  it('Req 10.6: the largest total, and a single tombstone, get the maximum', () => {
    expect(tombstoneSize(5000, 5000)).toBe(MAX_TOMBSTONE_SIZE);
    expect(tombstoneSize(1, 1)).toBe(MAX_TOMBSTONE_SIZE);
  });

  it('Req 10.3, 10.4: a tiny total gets the minimum, a middle total lies between', () => {
    expect(tombstoneSize(1, 1024)).toBe(MIN_TOMBSTONE_SIZE);
    // log2(32) = 5 of log2(1024) = 10: halfway.
    expect(tombstoneSize(32, 1024)).toBe(104);
  });

  it('Req 10.4: a total that is not positive gets the minimum', () => {
    expect(tombstoneSize(0, 1024)).toBe(MIN_TOMBSTONE_SIZE);
  });
});
