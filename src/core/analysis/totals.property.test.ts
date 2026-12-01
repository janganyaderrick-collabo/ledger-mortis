import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { currenciesWithOutflow, groupOutflows, monthIndexOfKey } from './group';
import { denseTransactionsArb, transactionsArb } from './recurring.testkit';
import { averageMonthlyOutflow, monthlyTotals } from './totals';

const RUNS = { numRuns: 200 };

describe('totals properties', () => {
  // Feature: 02-graveyard, Property 6: Totals preserve the currency sum and the rounding bound holds
  it('Req 4.3, 4.4, 4.5, 4.6, 4.7: P1 sum equals tombstone sum, ascending months, rounding bound', () => {
    fc.assert(
      fc.property(fc.oneof(transactionsArb, denseTransactionsArb), (transactions) => {
        for (const currency of currenciesWithOutflow(transactions)) {
          const totals = monthlyTotals(transactions, currency);
          const sum = totals.reduce((s, t) => s + t.total, 0);
          const tombstoneSum = groupOutflows(transactions, currency).reduce(
            (s, t) => s + t.total,
            0,
          );
          expect(sum).toBe(tombstoneSum);
          const keys = totals.map((t) => t.monthKey);
          expect([...keys].sort()).toEqual(keys);
          const first = totals[0];
          const last = totals[totals.length - 1];
          if (first === undefined || last === undefined) throw new Error('no months');
          const counted = monthIndexOfKey(last.monthKey) - monthIndexOfKey(first.monthKey) + 1;
          const average = averageMonthlyOutflow(totals);
          expect(Number.isInteger(average)).toBe(true);
          expect(average * counted).toBeLessThanOrEqual(sum);
          expect(sum).toBeLessThan(average * counted + counted);
        }
      }),
      RUNS,
    );
  });
});
