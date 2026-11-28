import { describe, expect, it } from 'vitest';
import { importText } from '../core/index';
import type { ImportResult, Transaction } from '../core/index';
import { CSV_SAMPLE } from './csv-sample';
import { SMS_SAMPLE } from './sms-sample';

const csv: ImportResult = importText(CSV_SAMPLE, { format: 'auto' });
const sms: ImportResult = importText(SMS_SAMPLE, { format: 'auto' });

function part(text: string, from: number, to: number): number {
  return parseInt(text.slice(from, to), 10);
}

// Day number of an Iso_Date by integer arithmetic (days from civil, no Date).
function dayNumber(iso: string): number {
  const year = part(iso, 0, 4);
  const month = part(iso, 5, 7);
  const day = part(iso, 8, 10);
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const shifted = month > 2 ? month - 3 : month + 9;
  const doy = Math.floor((153 * shifted + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe;
}

function spanDays(transactions: readonly Transaction[]): number {
  const days = transactions.map((t) => dayNumber(t.occurredOn));
  return Math.max(...days) - Math.min(...days);
}

function monthIndex(iso: string): number {
  return part(iso, 0, 4) * 12 + part(iso, 5, 7);
}

// Groups of (description, minor) that occur in three consecutive months.
function recurringGroups(transactions: readonly Transaction[]): string[] {
  const byKey = new Map<string, number[]>();
  for (const t of transactions) {
    const key = `${t.description}|${String(t.amount.minor)}`;
    byKey.set(key, [...(byKey.get(key) ?? []), monthIndex(t.occurredOn)]);
  }
  const found: string[] = [];
  for (const [key, months] of byKey) {
    const sorted = [...months].sort((a, b) => a - b);
    if (
      sorted.length === 3 &&
      sorted[1] === (sorted[0] ?? 0) + 1 &&
      sorted[2] === (sorted[0] ?? 0) + 2
    ) {
      found.push(key.slice(0, key.indexOf('|')));
    }
  }
  return found.sort();
}

function isDigit(code: number): boolean {
  return code >= 48 && code <= 57;
}

// Longest digit group, where single spaces or hyphens join digit runs.
function longestDigitGroup(text: string): number {
  let best = 0;
  let current = 0;
  for (let k = 0; k < text.length; k += 1) {
    const code = text.charCodeAt(k);
    const joins =
      (code === 32 || code === 45) &&
      current > 0 &&
      k + 1 < text.length &&
      isDigit(text.charCodeAt(k + 1));
    if (isDigit(code)) {
      current += 1;
      best = Math.max(best, current);
    } else if (!joins) {
      current = 0;
    }
  }
  return best;
}

const EXPECTED_RECURRING = ['Gloom Gym', 'Moonlight Cloud Storage', 'Spectral Streaming'];

describe('samples', () => {
  it('Req 17.1: both exports are non-empty strings', () => {
    expect(typeof CSV_SAMPLE).toBe('string');
    expect(typeof SMS_SAMPLE).toBe('string');
    expect(CSV_SAMPLE.length).toBeGreaterThan(0);
    expect(SMS_SAMPLE.length).toBeGreaterThan(0);
  });

  it('Req 17.2: the CSV sample imports as csv with no issues, 30 to 40 USD transactions', () => {
    expect(csv.format).toBe('csv');
    expect(csv.issues).toStrictEqual([]);
    expect(csv.transactions.length).toBeGreaterThanOrEqual(30);
    expect(csv.transactions.length).toBeLessThanOrEqual(40);
    expect(csv.transactions.every((t) => t.amount.currency === 'USD')).toBe(true);
  });

  it('Req 17.3: the SMS sample imports as mobile-money-sms with no issues, 30 to 40 KES transactions with costs', () => {
    expect(sms.format).toBe('mobile-money-sms');
    expect(sms.issues).toStrictEqual([]);
    expect(sms.transactions.length).toBeGreaterThanOrEqual(30);
    expect(sms.transactions.length).toBeLessThanOrEqual(40);
    expect(sms.transactions.every((t) => t.amount.currency === 'KES')).toBe(true);
    expect(sms.transactions.some((t) => t.description === 'Transaction cost')).toBe(true);
  });

  it('Req 17.4: each sample spans 80 to 100 days', () => {
    for (const result of [csv, sms]) {
      const span = spanDays(result.transactions);
      expect(span).toBeGreaterThanOrEqual(80);
      expect(span).toBeLessThanOrEqual(100);
    }
  });

  it('Req 17.5: each sample has exactly the three recurring monthly charges', () => {
    expect(recurringGroups(csv.transactions)).toStrictEqual(EXPECTED_RECURRING);
    expect(recurringGroups(sms.transactions)).toStrictEqual(EXPECTED_RECURRING);
  });

  it('Req 17.6: each sample has irregular spending, one salary-like inflow and one refund or reversal', () => {
    for (const result of [csv, sms]) {
      const inflows = result.transactions.filter((t) => t.amount.minor > 0);
      const refunds = inflows.filter((t) => /refund|reversal/i.test(t.description));
      const salaries = inflows.filter((t) => /payroll/i.test(t.description));
      expect(inflows).toHaveLength(2);
      expect(refunds).toHaveLength(1);
      expect(salaries).toHaveLength(1);
      const salary = salaries[0]?.amount.minor ?? 0;
      for (const t of result.transactions) {
        expect(Math.abs(t.amount.minor)).toBeLessThanOrEqual(salary);
      }
      const irregular = result.transactions.filter((t) =>
        ['Hollow Hill Grocers', 'Crypt Cafe', 'Raven Rides'].includes(t.description),
      );
      expect(new Set(irregular.map((t) => t.amount.minor)).size).toBeGreaterThanOrEqual(10);
    }
  });

  it('Req 17.7: merchants come from the fictional list', () => {
    const names = ['Spectral Streaming', 'Gloom Gym', 'Moonlight Cloud Storage'];
    const places = ['Hollow Hill Grocers', 'Crypt Cafe', 'Raven Rides'];
    for (const result of [csv, sms]) {
      const descriptions = new Set(result.transactions.map((t) => t.description));
      for (const name of [...names, ...places]) {
        expect(descriptions.has(name)).toBe(true);
      }
    }
  });

  it('Req 17.8: no digit group of 7 or more digits outside dates and message codes', () => {
    const csvBody = CSV_SAMPLE.split('\n')
      .map((line) => line.slice(line.indexOf(',')))
      .join('\n');
    const smsBody = SMS_SAMPLE.replace(/\b[A-Z0-9]{10}\b/g, 'CODE');
    expect(longestDigitGroup(csvBody)).toBeLessThan(7);
    expect(longestDigitGroup(smsBody)).toBeLessThan(7);
    for (const result of [csv, sms]) {
      for (const t of result.transactions) {
        expect(longestDigitGroup(t.description)).toBeLessThan(7);
      }
    }
  });

  it('Req 17.9: the Samples_Module keeps its .gitkeep (checked by the repo conformance test)', () => {
    expect(CSV_SAMPLE).not.toBe(SMS_SAMPLE);
  });
});
