import type { Transaction } from '../model/types';
import { isAsciiDigit } from '../model/chars';
import { collapseWhitespace, normaliseDescription } from './normalise';

export interface Tombstone {
  readonly normalisedDescription: string;
  readonly name: string;
  readonly total: number; // minor units, positive
  readonly monthsSeen: number;
  readonly monthKeys: readonly string[]; // ascending, distinct
}

const EMPTY_NAME = '(no description)';

// Month_Key: the first 7 characters of an Iso_Date, "YYYY-MM".
export function monthKeyOf(isoDate: string): string {
  return isoDate.slice(0, 7);
}

// Month_Index = year * 12 + (month - 1), by digit arithmetic.
export function monthIndexOfKey(monthKey: string): number {
  let year = 0;
  let month = 0;
  for (let i = 0; i < 4; i += 1) {
    year = year * 10 + digitValue(monthKey.charCodeAt(i));
  }
  for (let i = 5; i < 7; i += 1) {
    month = month * 10 + digitValue(monthKey.charCodeAt(i));
  }
  return year * 12 + (month - 1);
}

function digitValue(code: number): number {
  return isAsciiDigit(code) ? code - 48 : 0;
}

export function isOutflow(transaction: Transaction): boolean {
  return transaction.amount.minor < 0;
}

function compareText(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

interface Accumulator {
  readonly normalisedDescription: string;
  readonly name: string;
  total: number;
  readonly months: Set<string>;
}

export function groupOutflows(
  transactions: readonly Transaction[],
  currency: string,
): readonly Tombstone[] {
  const groups = new Map<string, Accumulator>();
  for (const transaction of transactions) {
    if (!isOutflow(transaction) || transaction.amount.currency !== currency) continue;
    const normalised = normaliseDescription(transaction.description);
    let group = groups.get(normalised);
    if (group === undefined) {
      const name = collapseWhitespace(transaction.description);
      group = {
        normalisedDescription: normalised,
        name: name === '' ? EMPTY_NAME : name,
        total: 0,
        months: new Set<string>(),
      };
      groups.set(normalised, group);
    }
    group.total += -transaction.amount.minor;
    group.months.add(monthKeyOf(transaction.occurredOn));
  }
  const tombstones: Tombstone[] = [];
  for (const group of groups.values()) {
    const monthKeys = [...group.months].sort(compareText);
    tombstones.push({
      normalisedDescription: group.normalisedDescription,
      name: group.name,
      total: group.total,
      monthsSeen: monthKeys.length,
      monthKeys,
    });
  }
  return tombstones.sort(
    (a, b) => b.total - a.total || compareText(a.normalisedDescription, b.normalisedDescription),
  );
}

// Currencies that have at least one Outflow, ascending code-unit order.
export function currenciesWithOutflow(transactions: readonly Transaction[]): readonly string[] {
  const found = new Set<string>();
  for (const transaction of transactions) {
    if (isOutflow(transaction)) found.add(transaction.amount.currency);
  }
  return [...found].sort(compareText);
}
