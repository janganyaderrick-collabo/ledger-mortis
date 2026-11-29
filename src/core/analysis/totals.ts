import type { Transaction } from '../model/types';
import { isOutflow, monthIndexOfKey, monthKeyOf } from './group';
import { floorDiv } from './int-math';

export interface MonthlyTotal {
  readonly monthKey: string;
  readonly total: number; // minor units
}

function compareText(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

// Monthly_Outflow_Total per Month_Key that has an Outflow, ascending by Month_Key.
export function monthlyTotals(
  transactions: readonly Transaction[],
  currency: string,
): readonly MonthlyTotal[] {
  const totals = new Map<string, number>();
  for (const transaction of transactions) {
    if (!isOutflow(transaction) || transaction.amount.currency !== currency) continue;
    const key = monthKeyOf(transaction.occurredOn);
    totals.set(key, (totals.get(key) ?? 0) - transaction.amount.minor);
  }
  return [...totals.keys()]
    .sort(compareText)
    .map((monthKey) => ({ monthKey, total: totals.get(monthKey) ?? 0 }));
}

// The greatest Month_Key, or null when there is none. Expects ascending input.
export function latestMonth(totals: readonly MonthlyTotal[]): string | null {
  const last = totals[totals.length - 1];
  return last === undefined ? null : last.monthKey;
}

// Total outflow divided by every calendar month from the first to the last
// month inclusive (gaps count), rounded down. Expects ascending input.
export function averageMonthlyOutflow(totals: readonly MonthlyTotal[]): number {
  const first = totals[0];
  const last = totals[totals.length - 1];
  if (first === undefined || last === undefined) return 0;
  const counted = monthIndexOfKey(last.monthKey) - monthIndexOfKey(first.monthKey) + 1;
  let sum = 0;
  for (const entry of totals) sum += entry.total;
  return floorDiv(sum, counted);
}
