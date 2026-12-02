import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import type { Transaction } from '../model/types';
import { buildCurrencyViews, defaultBudgetMinor } from './analyse';
import type { CurrencyView } from './analyse';

const RUNS = { numRuns: 200 };

function view(averageMonthlyOutflow: number): CurrencyView {
  return {
    currency: 'USD',
    tombstones: [],
    ghosts: [],
    monthlyTotals: [],
    averageMonthlyOutflow,
    latestMonth: '2026-01',
    latestMonthTotal: 0,
  };
}

// A small outflow or inflow in one of three currencies, in January to March 2026.
const transaction = fc
  .record({
    currency: fc.constantFrom('USD', 'EUR', 'KES'),
    minor: fc.integer({ min: -50_000, max: 50_000 }).filter((minor) => minor !== 0),
    month: fc.integer({ min: 1, max: 3 }),
    day: fc.integer({ min: 1, max: 28 }),
    description: fc.constantFrom('Crypt Cafe', 'Gloom Gym', 'Raven Rides'),
  })
  .map(({ currency, minor, month, day, description }): Transaction => ({
    id: `${currency}-${String(minor)}-${String(month)}-${String(day)}`,
    occurredOn: `2026-0${String(month)}-${String(day).padStart(2, '0')}`,
    amount: { minor, currency },
    description,
    source: 'csv',
  }));

describe('analyse properties', () => {
  it('Req 8.6, 10.11: the default budget is the average month, never below 1, and the same on every call', () => {
    fc.assert(
      fc.property(fc.integer({ min: -1_000_000, max: 100_000_000_000 }), (average) => {
        const budget = defaultBudgetMinor(view(average));
        expect(Number.isSafeInteger(budget)).toBe(true);
        expect(budget).toBeGreaterThanOrEqual(1);
        expect(budget).toBe(average >= 1 ? average : 1);
        expect(defaultBudgetMinor(view(average))).toBe(budget);
      }),
      RUNS,
    );
  });

  it('Req 2.3, 2.10: one view per currency with an outflow, in code order, never mixing currencies', () => {
    fc.assert(
      fc.property(fc.array(transaction, { maxLength: 30 }), (rows) => {
        const transactions = rows.map((row, index) => ({
          ...row,
          id: `${row.id}-${String(index)}`,
        }));
        const views = buildCurrencyViews({ format: 'csv', transactions, issues: [] });
        const withOutflow = [
          ...new Set(transactions.filter((t) => t.amount.minor < 0).map((t) => t.amount.currency)),
        ].sort();
        expect(views.map((v) => v.currency)).toEqual(withOutflow);
        for (const current of views) {
          const spent = transactions
            .filter((t) => t.amount.currency === current.currency && t.amount.minor < 0)
            .reduce((sum, t) => sum - t.amount.minor, 0);
          const tombstoneTotal = current.tombstones.reduce((sum, stone) => sum + stone.total, 0);
          expect(tombstoneTotal).toBe(spent);
          expect(current.averageMonthlyOutflow).toBeLessThanOrEqual(spent);
        }
      }),
      RUNS,
    );
  });
});
