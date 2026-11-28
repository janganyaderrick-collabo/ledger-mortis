import fc from 'fast-check';
import type { Transaction } from '../model/types';

// Test-only helpers for the analysis tests. Nothing here is exported by the barrel.

const DESCRIPTIONS: readonly string[] = [
  'Spectral Streaming',
  ' spectral   STREAMING ',
  'Gloom Gym',
  'gloom gym',
  'Crypt Cafe',
  '',
  '   ',
  'Raven Rides',
];

const MINORS: readonly number[] = [-1599, -2900, -299, -1599, -450, 1200, 0, 250000];

const CURRENCIES: readonly string[] = ['USD', 'EUR', 'JPY'];

const pad2 = (value: number): string => (value < 10 ? `0${String(value)}` : String(value));

const isoDateArb: fc.Arbitrary<string> = fc
  .tuple(
    fc.integer({ min: 2023, max: 2025 }),
    fc.integer({ min: 1, max: 12 }),
    fc.integer({ min: 1, max: 28 }),
  )
  .map(([year, month, day]) => `${String(year)}-${pad2(month)}-${pad2(day)}`);

export const transactionArb: fc.Arbitrary<Transaction> = fc
  .tuple(
    isoDateArb,
    fc.constantFrom(...MINORS),
    fc.constantFrom(...CURRENCIES),
    fc.constantFrom(...DESCRIPTIONS),
  )
  .map(([occurredOn, minor, currency, description]) => ({
    id: `${occurredOn}|${String(minor)}|${currency}|${description}`,
    occurredOn,
    amount: { minor, currency },
    description,
    source: 'csv' as const,
  }));

export const transactionsArb: fc.Arbitrary<readonly Transaction[]> = fc.array(transactionArb, {
  maxLength: 60,
});

// Many repeats of a few pairs over consecutive months, so Ghosts appear often.
export const denseTransactionsArb: fc.Arbitrary<readonly Transaction[]> = fc
  .array(
    fc.tuple(
      fc.integer({ min: 0, max: 14 }), // month offset from 2024-01
      fc.constantFrom(...MINORS),
      fc.constantFrom('USD', 'EUR'),
      fc.constantFrom('Gym', ' gym ', 'Cloud', 'CLOUD'),
    ),
    { maxLength: 50 },
  )
  .map((rows) =>
    rows.map(([offset, minor, currency, description], index) => {
      const month = (offset % 12) + 1;
      const year = 2024 + Math.floor(offset / 12);
      const occurredOn = `${String(year)}-${pad2(month)}-05`;
      return {
        id: `t${String(index)}`,
        occurredOn,
        amount: { minor, currency },
        description,
        source: 'csv' as const,
      };
    }),
  );

export interface ReferenceGhost {
  readonly id: string;
  readonly monthKeys: readonly string[];
}

// Independent model: group by currency, description and amount, sort the month
// numbers, scan for a run of 3. It shares no code with recurring.ts.
export function referenceGhosts(
  transactions: readonly Transaction[],
  currency: string,
): readonly ReferenceGhost[] {
  const groups = new Map<string, Set<string>>();
  for (const t of transactions) {
    if (t.amount.currency !== currency || t.amount.minor >= 0) continue;
    const text = t.description
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/[A-Z]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 32));
    const key = `${currency}|${text}|${String(-t.amount.minor)}`;
    const months = groups.get(key) ?? new Set<string>();
    months.add(t.occurredOn.slice(0, 7));
    groups.set(key, months);
  }
  const found: ReferenceGhost[] = [];
  for (const [id, months] of groups) {
    const keys = [...months].sort();
    const numbers = keys.map((k) => Number(k.slice(0, 4)) * 12 + Number(k.slice(5, 7)));
    let hasRun = false;
    for (let i = 0; i + 2 < numbers.length; i += 1) {
      if (numbers[i + 1] === (numbers[i] ?? 0) + 1 && numbers[i + 2] === (numbers[i] ?? 0) + 2) {
        hasRun = true;
      }
    }
    if (hasRun) found.push({ id, monthKeys: keys });
  }
  return found.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
