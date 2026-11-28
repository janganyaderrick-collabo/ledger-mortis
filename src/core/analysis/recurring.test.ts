import { describe, expect, it } from 'vitest';
import { importText } from '../parsers/import-text';
import { CSV_SAMPLE } from '../../samples/csv-sample';
import type { Transaction } from '../model/types';
import { detectGhosts } from './recurring';

function tx(occurredOn: string, minor: number, description: string, currency = 'USD'): Transaction {
  return {
    id: `${occurredOn}|${description}|${String(minor)}`,
    occurredOn,
    amount: { minor, currency },
    description,
    source: 'csv',
  };
}

describe('detectGhosts', () => {
  it('Req 3.1, 3.5, 3.6: December to January counts as consecutive', () => {
    const ghosts = detectGhosts(
      [
        tx('2025-11-10', -999, 'Cloud'),
        tx('2025-12-10', -999, 'cloud'),
        tx('2026-01-10', -999, 'CLOUD '),
      ],
      'USD',
    );
    expect(ghosts).toHaveLength(1);
    expect(ghosts[0]).toEqual({
      id: 'USD|cloud|999',
      name: 'Cloud',
      normalisedDescription: 'cloud',
      monthlyAmount: { minor: 999, currency: 'USD' },
      monthsSeen: 3,
      monthKeys: ['2025-11', '2025-12', '2026-01'],
    });
  });

  it('Req 3.2: a gap month breaks the run', () => {
    const rows = [
      tx('2026-01-10', -500, 'Gym'),
      tx('2026-02-10', -500, 'Gym'),
      tx('2026-04-10', -500, 'Gym'),
      tx('2026-05-10', -500, 'Gym'),
    ];
    expect(detectGhosts(rows, 'USD')).toEqual([]);
  });

  it('Req 3.3: duplicates in the same month count once', () => {
    const rows = [
      tx('2026-01-10', -500, 'Gym'),
      tx('2026-01-20', -500, 'Gym'),
      tx('2026-02-10', -500, 'Gym'),
      tx('2026-02-11', -500, 'Gym'),
    ];
    expect(detectGhosts(rows, 'USD')).toEqual([]);
  });

  it('Req 3.4: same description with a different amount is a different pair', () => {
    const rows = [
      tx('2026-01-10', -500, 'Gym'),
      tx('2026-02-10', -600, 'Gym'),
      tx('2026-03-10', -500, 'Gym'),
    ];
    expect(detectGhosts(rows, 'USD')).toEqual([]);
  });

  it('Req 3.8: orders by amount descending, then by id', () => {
    const rows = ['2026-01-10', '2026-02-10', '2026-03-10'].flatMap((d) => [
      tx(d, -200, 'b'),
      tx(d, -200, 'a'),
      tx(d, -900, 'z'),
    ]);
    expect(detectGhosts(rows, 'USD').map((g) => g.id)).toEqual([
      'USD|z|900',
      'USD|a|200',
      'USD|b|200',
    ]);
  });

  it('Req 3.7: ghosts of other currencies are not mixed in', () => {
    const rows = ['2026-01-10', '2026-02-10', '2026-03-10'].map((d) => tx(d, -200, 'a', 'EUR'));
    expect(detectGhosts(rows, 'USD')).toEqual([]);
    expect(detectGhosts(rows, 'EUR')).toHaveLength(1);
  });

  it('Req 3.9: empty input gives no ghost', () => {
    expect(detectGhosts([], 'USD')).toEqual([]);
  });

  it('Req 3.11: the CSV sample gives exactly the three known Ghosts in USD', () => {
    const result = importText(CSV_SAMPLE, { format: 'auto' });
    const ghosts = detectGhosts(result.transactions, 'USD');
    expect(ghosts.map((g) => [g.name, g.monthlyAmount.minor, g.monthlyAmount.currency])).toEqual([
      ['Gloom Gym', 2900, 'USD'],
      ['Spectral Streaming', 1599, 'USD'],
      ['Moonlight Cloud Storage', 299, 'USD'],
    ]);
  });
});
