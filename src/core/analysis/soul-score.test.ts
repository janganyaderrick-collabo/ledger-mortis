import { describe, expect, it } from 'vitest';
import type { Ghost } from './recurring';
import { ghostShare, soulScore } from './soul-score';

function ghost(id: string, minor: number): Ghost {
  return {
    id,
    name: id,
    normalisedDescription: id,
    monthlyAmount: { minor, currency: 'USD' },
    monthsSeen: 3,
    monthKeys: ['2026-01', '2026-02', '2026-03'],
  };
}

describe('soul score', () => {
  it('Req 7.1, 7.2: share rounds down and the score is 100 minus the share', () => {
    const ghosts = [ghost('a', 100), ghost('b', 50)];
    expect(ghostShare(ghosts, new Set(), 1000)).toBe(15);
    expect(soulScore(15)).toBe(85);
    expect(ghostShare(ghosts, new Set(['a']), 1000)).toBe(5);
  });

  it('Req 7.2, 7.5: the score is clamped to 0 to 100', () => {
    expect(soulScore(250)).toBe(0);
    expect(soulScore(-5)).toBe(100);
  });

  it('Req 7.3: an average of 0 gives 100', () => {
    expect(soulScore(ghostShare([ghost('a', 100)], new Set(), 0))).toBe(100);
  });

  it('Req 7.4, 7.7: no ghost, or every ghost banished, gives 100', () => {
    expect(soulScore(ghostShare([], new Set(), 1000))).toBe(100);
    const ghosts = [ghost('a', 400), ghost('b', 300)];
    expect(soulScore(ghostShare(ghosts, new Set(['a', 'b']), 1000))).toBe(100);
  });
});
