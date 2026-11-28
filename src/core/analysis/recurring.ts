import type { Money, Transaction } from '../model/types';
import { groupOutflows, isOutflow, monthIndexOfKey, monthKeyOf } from './group';
import { normaliseDescription } from './normalise';

export interface Ghost {
  readonly id: string; // currency|normalised|minor
  readonly name: string;
  readonly normalisedDescription: string;
  readonly monthlyAmount: Money;
  readonly monthsSeen: number;
  readonly monthKeys: readonly string[]; // ascending
}

const RUN_LENGTH = 3;

function compareText(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

// True when the ascending, distinct Month_Keys hold a run of RUN_LENGTH consecutive months.
function hasConsecutiveRun(sortedMonthKeys: readonly string[]): boolean {
  let run = 0;
  let previous = 0;
  for (const key of sortedMonthKeys) {
    const index = monthIndexOfKey(key);
    run = run > 0 && index === previous + 1 ? run + 1 : 1;
    if (run >= RUN_LENGTH) return true;
    previous = index;
  }
  return false;
}

interface Pair {
  readonly normalisedDescription: string;
  readonly minor: number;
  readonly months: Set<string>;
}

export function detectGhosts(
  transactions: readonly Transaction[],
  currency: string,
): readonly Ghost[] {
  const pairs = new Map<string, Pair>();
  for (const transaction of transactions) {
    if (!isOutflow(transaction) || transaction.amount.currency !== currency) continue;
    const normalised = normaliseDescription(transaction.description);
    const minor = -transaction.amount.minor;
    const id = `${currency}|${normalised}|${String(minor)}`;
    let pair = pairs.get(id);
    if (pair === undefined) {
      pair = { normalisedDescription: normalised, minor, months: new Set<string>() };
      pairs.set(id, pair);
    }
    pair.months.add(monthKeyOf(transaction.occurredOn));
  }

  const names = new Map<string, string>();
  for (const tombstone of groupOutflows(transactions, currency)) {
    names.set(tombstone.normalisedDescription, tombstone.name);
  }

  const ghosts: Ghost[] = [];
  for (const [id, pair] of pairs) {
    const monthKeys = [...pair.months].sort(compareText);
    if (!hasConsecutiveRun(monthKeys)) continue;
    ghosts.push({
      id,
      name: names.get(pair.normalisedDescription) ?? pair.normalisedDescription,
      normalisedDescription: pair.normalisedDescription,
      monthlyAmount: { minor: pair.minor, currency },
      monthsSeen: monthKeys.length,
      monthKeys,
    });
  }
  return ghosts.sort(
    (a, b) => b.monthlyAmount.minor - a.monthlyAmount.minor || compareText(a.id, b.id),
  );
}
