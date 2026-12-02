import { describe, expect, it } from 'vitest';
import { CSV_SAMPLE } from '../../samples/csv-sample';
import { SMS_SAMPLE } from '../../samples/sms-sample';
import type { Transaction } from '../model/types';
import { importText } from '../parsers/import-text';
import { buildCurrencyViews, defaultBudgetMinor } from './analyse';
import { fogLevel } from './fog';
import { savingsTotal } from './savings';
import { ghostShare, soulScore } from './soul-score';

describe('buildCurrencyViews', () => {
  it('Req 2.3, 2.10: no outflow gives no view; views are ordered by currency', () => {
    expect(buildCurrencyViews({ format: 'csv', transactions: [], issues: [] })).toEqual([]);
    const row = (currency: string): Transaction => ({
      id: currency,
      occurredOn: '2026-01-01',
      amount: { minor: -500, currency },
      description: 'a',
      source: 'csv',
    });
    const result = { format: 'csv' as const, transactions: [row('USD'), row('EUR')], issues: [] };
    expect(buildCurrencyViews(result).map((v) => v.currency)).toEqual(['EUR', 'USD']);
  });

  it('Req 4.7, 5.1: the CSV sample view has USD, three ghosts and a latest month', () => {
    const [view] = buildCurrencyViews(importText(CSV_SAMPLE, { format: 'csv' }));
    expect(view?.currency).toBe('USD');
    expect(view?.ghosts).toHaveLength(3);
    expect(view?.latestMonth).toMatch(/^\d{4}-\d{2}$/);
    expect(view?.monthlyTotals.length).toBeGreaterThan(0);
  });

  it('Req 8.6, 10.11: default budget is the average, at least 1', () => {
    const [view] = buildCurrencyViews(importText(CSV_SAMPLE, { format: 'csv' }));
    if (view === undefined) throw new Error('no view');
    expect(defaultBudgetMinor(view)).toBe(Math.max(view.averageMonthlyOutflow, 1));
    expect(defaultBudgetMinor({ ...view, averageMonthlyOutflow: 0 })).toBe(1);
  });

  it('Req 18.9: CSV sample Soul Score before and after banishing, and Savings_Total', () => {
    const [view] = buildCurrencyViews(importText(CSV_SAMPLE, { format: 'csv' }));
    if (view === undefined) throw new Error('no view');
    const none = new Set<string>();
    const all = new Set(view.ghosts.map((g) => g.id));
    const monthly = 1599 + 2900 + 299;
    const before = soulScore(ghostShare(view.ghosts, none, view.averageMonthlyOutflow));
    expect(before).toBe(100 - Math.floor((monthly * 100) / view.averageMonthlyOutflow));
    expect(before).toBeLessThan(100);
    expect(soulScore(ghostShare(view.ghosts, all, view.averageMonthlyOutflow))).toBe(100);
    expect(savingsTotal(view.ghosts, none)).toBe(0);
    expect(savingsTotal(view.ghosts, all)).toBe(12 * monthly);
  });

  it('Req 18.9: SMS sample Soul Score before and after banishing, and Savings_Total', () => {
    const [view] = buildCurrencyViews(importText(SMS_SAMPLE, { format: 'mobile-money-sms' }));
    if (view === undefined) throw new Error('no view');
    expect(view.currency).toBe('KES');
    const all = new Set(view.ghosts.map((g) => g.id));
    const monthly = 129900 + 250000 + 25000;
    expect(view.ghosts.map((g) => g.monthlyAmount.minor)).toEqual([250000, 129900, 25000]);
    const before = soulScore(ghostShare(view.ghosts, new Set(), view.averageMonthlyOutflow));
    expect(before).toBe(100 - Math.floor((monthly * 100) / view.averageMonthlyOutflow));
    expect(soulScore(ghostShare(view.ghosts, all, view.averageMonthlyOutflow))).toBe(100);
    expect(savingsTotal(view.ghosts, all)).toBe(12 * monthly);
    expect(fogLevel(view.latestMonthTotal, defaultBudgetMinor(view))).toBeLessThanOrEqual(100);
  });
});
