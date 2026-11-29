import { describe, expect, it } from 'vitest';
import { fogLevelBucket, ghostShareBucket } from './certificate-text';

describe('certificate buckets', () => {
  it('Req 14.5: ghost share bucket edges 0, 9, 10, 24, 25, 49, 50, 100', () => {
    expect(ghostShareBucket(0)).toBe('0%');
    expect(ghostShareBucket(9)).toBe('under 10%');
    expect(ghostShareBucket(10)).toBe('10% to 24%');
    expect(ghostShareBucket(24)).toBe('10% to 24%');
    expect(ghostShareBucket(25)).toBe('25% to 49%');
    expect(ghostShareBucket(49)).toBe('25% to 49%');
    expect(ghostShareBucket(50)).toBe('50% or more');
    expect(ghostShareBucket(100)).toBe('50% or more');
  });

  it('Req 14.6: fog bucket edges 24, 25, 74, 75', () => {
    expect(fogLevelBucket(0)).toBe('clear');
    expect(fogLevelBucket(24)).toBe('clear');
    expect(fogLevelBucket(25)).toBe('misty');
    expect(fogLevelBucket(74)).toBe('misty');
    expect(fogLevelBucket(75)).toBe('thick');
    expect(fogLevelBucket(100)).toBe('thick');
  });
});
