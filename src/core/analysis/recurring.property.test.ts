import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { currenciesWithOutflow } from './group';
import { detectGhosts } from './recurring';
import { denseTransactionsArb, referenceGhosts, transactionsArb } from './recurring.testkit';

const RUNS = { numRuns: 200 };

const inputArb = fc.oneof(transactionsArb, denseTransactionsArb);

describe('detectGhosts properties', () => {
  // Feature: 02-graveyard, Property 4: Ghost detection matches a reference model and ignores inflows
  it('Req 3.1, 3.2, 3.3, 3.4, 3.5, 3.9: P1 matches the reference model', () => {
    fc.assert(
      fc.property(inputArb, (transactions) => {
        for (const currency of ['USD', 'EUR', 'JPY']) {
          const actual = detectGhosts(transactions, currency);
          const expected = referenceGhosts(transactions, currency);
          expect(actual.map((g) => g.id).sort()).toEqual(expected.map((g) => g.id));
          for (const ghost of actual) {
            const model = expected.find((g) => g.id === ghost.id);
            expect(ghost.monthKeys).toEqual(model?.monthKeys);
            expect(ghost.monthsSeen).toBe(ghost.monthKeys.length);
            expect(ghost.monthlyAmount.currency).toBe(currency);
          }
        }
      }),
      RUNS,
    );
  });

  // Feature: 02-graveyard, Property 4: Ghost detection matches a reference model and ignores inflows
  it('Req 3.10: P1 adding an inflow never changes the ghosts', () => {
    fc.assert(
      fc.property(
        inputArb,
        fc.integer({ min: 1, max: 100000 }),
        fc.constantFrom('USD', 'EUR', 'JPY'),
        (transactions, minor, currency) => {
          const inflow = {
            id: 'inflow',
            occurredOn: '2024-03-10',
            amount: { minor, currency },
            description: 'Gym',
            source: 'csv' as const,
          };
          for (const c of ['USD', 'EUR', 'JPY']) {
            expect(detectGhosts([...transactions, inflow], c)).toEqual(
              detectGhosts(transactions, c),
            );
          }
        },
      ),
      RUNS,
    );
  });

  // Feature: 02-graveyard, Property 5: Ghost ordering is amount-desc, tie-broken by id
  it('Req 3.6, 3.7, 3.8: P1 ghosts are ordered by amount descending then id', () => {
    fc.assert(
      fc.property(inputArb, (transactions) => {
        for (const currency of currenciesWithOutflow(transactions)) {
          const ghosts = detectGhosts(transactions, currency);
          for (let i = 1; i < ghosts.length; i += 1) {
            const a = ghosts[i - 1];
            const b = ghosts[i];
            if (a === undefined || b === undefined) continue;
            expect(a.monthlyAmount.minor >= b.monthlyAmount.minor).toBe(true);
            if (a.monthlyAmount.minor === b.monthlyAmount.minor) {
              expect(a.id < b.id).toBe(true);
            }
          }
          for (const ghost of ghosts) {
            expect(ghost.id).toBe(
              `${currency}|${ghost.normalisedDescription}|${String(ghost.monthlyAmount.minor)}`,
            );
          }
        }
      }),
      RUNS,
    );
  });
});
