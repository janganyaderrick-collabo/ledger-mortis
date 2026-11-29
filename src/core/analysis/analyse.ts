import type { ImportResult } from '../model/types';
import { currenciesWithOutflow, groupOutflows, type Tombstone } from './group';
import { detectGhosts, type Ghost } from './recurring';
import { averageMonthlyOutflow, latestMonth, monthlyTotals, type MonthlyTotal } from './totals';

export interface CurrencyView {
  readonly currency: string;
  readonly tombstones: readonly Tombstone[]; // total desc, tie by description
  readonly ghosts: readonly Ghost[]; // monthly amount desc, tie by id
  readonly monthlyTotals: readonly MonthlyTotal[];
  readonly averageMonthlyOutflow: number;
  readonly latestMonth: string; // "YYYY-MM"
  readonly latestMonthTotal: number;
}

// One view per currency that has an Outflow, ascending by currency code.
export function buildCurrencyViews(result: ImportResult): readonly CurrencyView[] {
  const views: CurrencyView[] = [];
  for (const currency of currenciesWithOutflow(result.transactions)) {
    const totals = monthlyTotals(result.transactions, currency);
    const latest = latestMonth(totals);
    const last = totals[totals.length - 1];
    if (latest === null || last === undefined) continue;
    views.push({
      currency,
      tombstones: groupOutflows(result.transactions, currency),
      ghosts: detectGhosts(result.transactions, currency),
      monthlyTotals: totals,
      averageMonthlyOutflow: averageMonthlyOutflow(totals),
      latestMonth: latest,
      latestMonthTotal: last.total,
    });
  }
  return views;
}

// The default Budget in minor units: the average month, but at least 1.
export function defaultBudgetMinor(view: CurrencyView): number {
  return view.averageMonthlyOutflow < 1 ? 1 : view.averageMonthlyOutflow;
}
