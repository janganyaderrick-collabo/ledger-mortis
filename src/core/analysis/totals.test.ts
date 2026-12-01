import { describe, expect, it } from 'vitest';
import type { Transaction } from '../model/types';
import { averageMonthlyOutflow, latestMonth, monthlyTotals } from './totals';

function tx(occurredOn: string, minor: number, currency = 'USD'): Transaction {
  return {
    id: `${occurredOn}|${String(minor)}`,
    occurredOn,
    amount: { minor, currency },
    description: 'x',
    source: 'csv',
  };
}

describe('totals', () => {
  it('Req 4.1, 4.2, 4.7: sums outflows per month, ascending, ignoring inflows and other currencies', () => {
    const rows = [
      tx('2026-02-03', -300),
      tx('2026-01-03', -100),
      tx('2026-01-09', -250),
      tx('2026-01-10', 9000),
      tx('2026-02-04', -700, 'EUR'),
      tx('2026-02-05', 0),
    ];
    const totals = monthlyTotals(rows, 'USD');
    expect(totals).toEqual([
      { monthKey: '2026-01', total: 350 },
      { monthKey: '2026-02', total: 300 },
    ]);
    expect(latestMonth(totals)).toBe('2026-02');
  });

  it('Req 4.4, 4.5: the average counts gap months and rounds down', () => {
    const totals = [
      { monthKey: '2026-01', total: 100 },
      { monthKey: '2026-04', total: 101 },
    ];
    // 4 calendar months: 201 / 4 = 50.25, rounded down.
    expect(averageMonthlyOutflow(totals)).toBe(50);
  });

  it('Req 4.5: December to January counts two months', () => {
    expect(
      averageMonthlyOutflow([
        { monthKey: '2025-12', total: 10 },
        { monthKey: '2026-01', total: 11 },
      ]),
    ).toBe(10);
  });

  it('Req 4.1, 4.7: no outflow gives no month, no average', () => {
    expect(monthlyTotals([tx('2026-01-01', 500)], 'USD')).toEqual([]);
    expect(latestMonth([])).toBeNull();
    expect(averageMonthlyOutflow([])).toBe(0);
  });
});
