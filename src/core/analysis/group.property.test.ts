import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { currenciesWithOutflow, groupOutflows } from './group';
import { transactionsArb } from './recurring.testkit';

const RUNS = { numRuns: 200 };

function outflowSum(
  transactions: readonly { amount: { minor: number; currency: string } }[],
  currency: string,
): number {
  return transactions
    .filter((t) => t.amount.currency === currency && t.amount.minor < 0)
    .reduce((sum, t) => sum - t.amount.minor, 0);
}

describe('groupOutflows properties', () => {
  // Feature: 02-graveyard, Property 2: Grouping partitions outflows and preserves the currency total
  it('Req 2.6, 2.7, 2.8, 2.9: P1 partition, total preserved, deterministic, no mixing', () => {
    fc.assert(
      fc.property(transactionsArb, (transactions) => {
        const currencies = currenciesWithOutflow(transactions);
        for (const currency of currencies) {
          const tombstones = groupOutflows(transactions, currency);
          const total = tombstones.reduce((sum, t) => sum + t.total, 0);
          expect(total).toBe(outflowSum(transactions, currency));
          expect(new Set(tombstones.map((t) => t.normalisedDescription)).size).toBe(
            tombstones.length,
          );
          expect(groupOutflows(transactions, currency)).toEqual(tombstones);
        }
        const grandTotal = currencies.reduce(
          (sum, c) => sum + groupOutflows(transactions, c).reduce((s, t) => s + t.total, 0),
          0,
        );
        const allOutflows = transactions.reduce(
          (sum, t) => (t.amount.minor < 0 ? sum - t.amount.minor : sum),
          0,
        );
        expect(grandTotal).toBe(allOutflows);
      }),
      RUNS,
    );
  });

  // Feature: 02-graveyard, Property 3: Tombstone ordering is total-desc, tie-broken by description
  it('Req 2.3, 2.5, 2.10: P1 ordered by total descending then description ascending', () => {
    fc.assert(
      fc.property(transactionsArb, (transactions) => {
        const currencies = currenciesWithOutflow(transactions);
        expect([...currencies].sort()).toEqual(currencies);
        for (const currency of currencies) {
          const tombstones = groupOutflows(transactions, currency);
          for (let i = 1; i < tombstones.length; i += 1) {
            const a = tombstones[i - 1];
            const b = tombstones[i];
            if (a === undefined || b === undefined) continue;
            expect(a.total >= b.total).toBe(true);
            if (a.total === b.total) {
              expect(a.normalisedDescription < b.normalisedDescription).toBe(true);
            }
          }
        }
      }),
      RUNS,
    );
  });
});
