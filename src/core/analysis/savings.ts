import type { Ghost } from './recurring';

const MONTHS_PER_YEAR = 12;

// Yearly_Savings in minor units, in the currency of the Ghost.
export function yearlySavings(ghost: Ghost): number {
  return ghost.monthlyAmount.minor * MONTHS_PER_YEAR;
}

// Sum of Yearly_Savings of the given Ghosts whose id is banished. Ids that match no Ghost are ignored.
export function savingsTotal(ghosts: readonly Ghost[], banishedIds: ReadonlySet<string>): number {
  let total = 0;
  for (const ghost of ghosts) {
    if (banishedIds.has(ghost.id)) total += yearlySavings(ghost);
  }
  return total;
}
