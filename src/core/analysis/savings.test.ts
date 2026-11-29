import { describe, expect, it } from 'vitest';
import type { Ghost } from './recurring';
import { savingsTotal, yearlySavings } from './savings';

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

describe('savings', () => {
  it('Req 6.1: yearly savings is twelve times the monthly amount', () => {
    expect(yearlySavings(ghost('a', 1599))).toBe(19188);
  });

  it('Req 6.2, 6.3: the total sums banished ghosts; empty set gives 0', () => {
    const ghosts = [ghost('a', 1599), ghost('b', 2900), ghost('c', 299)];
    expect(savingsTotal(ghosts, new Set())).toBe(0);
    expect(savingsTotal(ghosts, new Set(['a', 'c']))).toBe(12 * (1599 + 299));
  });

  it('Req 6.4: ids that match no ghost are ignored', () => {
    expect(savingsTotal([ghost('a', 100)], new Set(['zzz']))).toBe(0);
  });
});
