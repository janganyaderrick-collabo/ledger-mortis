import { describe, expect, it } from 'vitest';
import type { Transaction } from '../model/types';
import { currenciesWithOutflow, groupOutflows, monthIndexOfKey, monthKeyOf } from './group';

function tx(occurredOn: string, minor: number, description: string, currency = 'USD'): Transaction {
  return {
    id: `${occurredOn}|${description}|${String(minor)}`,
    occurredOn,
    amount: { minor, currency },
    description,
    source: 'csv',
  };
}

describe('groupOutflows', () => {
  const input = [
    tx('2026-01-03', -500, 'Crypt Cafe'),
    tx('2026-01-09', -300, ' crypt   cafe '),
    tx('2026-02-01', -900, 'Gym'),
    tx('2026-02-02', 2400, 'Payroll'),
    tx('2026-02-03', 0, 'Zero'),
    tx('2026-02-04', -700, 'Gym', 'EUR'),
  ];

  it('Req 2.1, 2.4: groups by normalised description with name, total and months', () => {
    const result = groupOutflows(input, 'USD');
    expect(result.map((t) => [t.normalisedDescription, t.name, t.total, t.monthsSeen])).toEqual([
      ['gym', 'Gym', 900, 1],
      ['crypt cafe', 'Crypt Cafe', 800, 1],
    ]);
    expect(result[1]?.monthKeys).toEqual(['2026-01']);
  });

  it('Req 2.2: excludes inflows and zero amounts', () => {
    const names = groupOutflows(input, 'USD').map((t) => t.name);
    expect(names).not.toContain('Payroll');
    expect(names).not.toContain('Zero');
  });

  it('Req 2.3: lists currencies with an outflow in ascending order', () => {
    expect(currenciesWithOutflow(input)).toEqual(['EUR', 'USD']);
  });

  it('Req 2.5: orders by total descending, then by description ascending', () => {
    const tied = [tx('2026-01-01', -100, 'b'), tx('2026-01-01', -100, 'a')];
    expect(groupOutflows(tied, 'USD').map((t) => t.name)).toEqual(['a', 'b']);
  });

  it('Req 2.8: never mixes currencies', () => {
    expect(groupOutflows(input, 'EUR').map((t) => t.total)).toEqual([700]);
  });

  it('Req 2.4: names an empty description "(no description)"', () => {
    expect(groupOutflows([tx('2026-01-01', -5, '  ')], 'USD')[0]?.name).toBe('(no description)');
  });

  it('Req 2.10: empty input gives no tombstone and no currency', () => {
    expect(groupOutflows([], 'USD')).toEqual([]);
    expect(currenciesWithOutflow([])).toEqual([]);
    expect(currenciesWithOutflow([tx('2026-01-01', 100, 'x')])).toEqual([]);
  });
});

describe('month helpers', () => {
  it('Req 3.5: December and the next January have consecutive Month_Index values', () => {
    expect(monthKeyOf('2025-12-31')).toBe('2025-12');
    expect(monthIndexOfKey('2026-01') - monthIndexOfKey('2025-12')).toBe(1);
  });
});
