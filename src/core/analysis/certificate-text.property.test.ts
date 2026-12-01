import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { formatMoney } from '../model/money';
import type { ImportResult, Transaction } from '../model/types';
import { buildCurrencyViews } from './analyse';
import { buildCertificateSvgText, fogLevelBucket, ghostShareBucket } from './certificate-text';
import type { CertificateCounts } from './certificate-text';
import { fogLevel } from './fog';
import { ghostShare, soulScore } from './soul-score';

const RUNS = { numRuns: 200 };

interface Merchant {
  readonly description: string;
  readonly minor: number; // positive, 6 to 8 digits, so it never equals a count or a score
  readonly startMonth: number;
  readonly months: number;
}

const merchantArb = fc.record({
  word: fc.stringMatching(/^[a-z]{6,9}$/),
  minor: fc.integer({ min: 100_000, max: 99_999_999 }),
  startMonth: fc.integer({ min: 1, max: 7 }),
  months: fc.integer({ min: 1, max: 5 }),
});

const scenarioArb = fc.record({
  merchants: fc.array(merchantArb, { minLength: 1, maxLength: 5 }),
  flags: fc.array(fc.boolean(), { maxLength: 5 }),
  budgetMinor: fc.integer({ min: 1, max: 99_999_999 }),
});

const pad2 = (value: number): string => (value < 10 ? `0${String(value)}` : String(value));

function transactionsOf(merchants: readonly Merchant[]): Transaction[] {
  const rows: Transaction[] = [];
  merchants.forEach((merchant, index) => {
    for (let offset = 0; offset < merchant.months; offset += 1) {
      rows.push({
        id: `t${String(index)}-${String(offset)}`,
        occurredOn: `2025-${pad2(merchant.startMonth + offset)}-10`,
        amount: { minor: -merchant.minor, currency: 'USD' },
        description: merchant.description,
        source: 'csv',
      });
    }
  });
  return rows;
}

interface Scenario {
  readonly counts: CertificateCounts;
  readonly svg: string;
  readonly descriptions: readonly string[];
  readonly names: readonly string[];
  readonly outflowTexts: readonly string[];
}

function scenarioFrom(input: {
  merchants: readonly { word: string; minor: number; startMonth: number; months: number }[];
  flags: readonly boolean[];
  budgetMinor: number;
}): Scenario | null {
  // A distinctive description per merchant: "Zq" + word + index (indexes keep them distinct).
  const merchants: Merchant[] = input.merchants.map((merchant, index) => ({
    description: `Zq${merchant.word}${'abcde'.charAt(index)}`,
    minor: merchant.minor,
    startMonth: merchant.startMonth,
    months: merchant.months,
  }));
  const result: ImportResult = {
    format: 'csv',
    transactions: transactionsOf(merchants),
    issues: [],
  };
  const view = buildCurrencyViews(result)[0];
  if (view === undefined) return null;
  const banished = new Set(view.ghosts.filter((_, i) => input.flags[i] === true).map((g) => g.id));
  const share = ghostShare(view.ghosts, banished, view.averageMonthlyOutflow);
  const counts: CertificateCounts = {
    tombstoneCount: view.tombstones.length,
    ghostsFoundCount: view.ghosts.length,
    ghostsBanishedCount: banished.size,
    ghostShareBucket: ghostShareBucket(share),
    fogBucket: fogLevelBucket(fogLevel(view.latestMonthTotal, input.budgetMinor)),
    soulScore: soulScore(share),
  };
  return {
    counts,
    svg: buildCertificateSvgText(counts),
    descriptions: merchants.map((merchant) => merchant.description),
    names: view.tombstones.map((stone) => stone.name),
    outflowTexts: merchants.flatMap((merchant) => [
      String(merchant.minor),
      formatMoney({ minor: merchant.minor, currency: 'USD' }),
      formatMoney({ minor: merchant.minor * merchant.months, currency: 'USD' }),
    ]),
  };
}

// The visible text: tags and their attributes removed, so only <title>, <desc> and <text> remain.
function textOf(svg: string): string {
  return svg.replace(/<[^>]*>/g, ' ');
}

// The same text with the one namespace attribute removed (it is not shown and is not data).
function withoutNamespace(svg: string): string {
  return svg.replace(/ xmlns="[^"]*"/, '');
}

function allowedDigitRuns(counts: CertificateCounts): Set<string> {
  const allowed = new Set<string>([
    String(counts.tombstoneCount),
    String(counts.ghostsFoundCount),
    String(counts.ghostsBanishedCount),
    String(counts.soulScore),
  ]);
  for (const run of counts.ghostShareBucket.match(/\d+/g) ?? []) allowed.add(run);
  return allowed;
}

describe('certificate text properties', () => {
  // Feature: 02-graveyard, Property 11: Certificate text never leaks a description or an exact amount
  it('Req 14.4, 14.7, 14.8, 16.5, 18.5: P1 no description, name, amount text or stray digit run', () => {
    fc.assert(
      fc.property(scenarioArb, (input) => {
        const scenario = scenarioFrom(input);
        if (scenario === null) return;
        const text = textOf(scenario.svg);
        const lower = scenario.svg.toLowerCase();
        for (const secret of [...scenario.descriptions, ...scenario.names]) {
          expect(lower).not.toContain(secret.toLowerCase());
        }
        for (const amountText of scenario.outflowTexts) {
          expect(scenario.svg).not.toContain(amountText);
        }
        const allowed = allowedDigitRuns(scenario.counts);
        for (const run of text.match(/\d+/g) ?? []) {
          expect(allowed.has(run)).toBe(true);
        }
      }),
      RUNS,
    );
  });

  // Feature: 02-graveyard, Property 11: Certificate text never leaks a description or an exact amount
  it('Req 14.4, 14.7, 16.5: P1 no digit group of 4 or more, no phone-like group, in any attribute', () => {
    fc.assert(
      fc.property(scenarioArb, (input) => {
        const scenario = scenarioFrom(input);
        if (scenario === null) return;
        const svg = withoutNamespace(scenario.svg);
        expect(svg).not.toMatch(/\d{4}/);
        expect(svg).not.toMatch(/\d(?:[ -]?\d){6}/);
      }),
      RUNS,
    );
  });

  // Feature: 02-graveyard, Property 11: Certificate text never leaks a description or an exact amount
  it('Req 14.3, 14.10: P1 always shows the Soul Score and the counts, in text and in desc', () => {
    fc.assert(
      fc.property(scenarioArb, (input) => {
        const scenario = scenarioFrom(input);
        if (scenario === null) return;
        const { counts, svg } = scenario;
        for (const item of [
          `Tombstones: ${String(counts.tombstoneCount)}`,
          `Ghosts found: ${String(counts.ghostsFoundCount)}`,
          `Ghosts banished: ${String(counts.ghostsBanishedCount)}`,
          `Soul Score: ${String(counts.soulScore)}`,
          `Ghost share: ${counts.ghostShareBucket}`,
          `Fog: ${counts.fogBucket}`,
        ]) {
          // Once in the <desc> and once in a <text> element; (?!\d) stops "5" matching "50".
          expect(svg.match(new RegExp(`${item}(?!\\d)`, 'g'))?.length).toBe(2);
        }
      }),
      RUNS,
    );
  });

  // Feature: 02-graveyard, Property 11: Certificate text never leaks a description or an exact amount
  it('Req 14.4, 16.5: P1 hostile count values still give no long digit group and no throw', () => {
    fc.assert(
      fc.property(
        fc.double({ noDefaultInfinity: false, noNaN: false }),
        fc.double({ noDefaultInfinity: false, noNaN: false }),
        fc.integer({ min: -1_000_000_000, max: 1_000_000_000 }),
        (a, b, c) => {
          const svg = withoutNamespace(
            buildCertificateSvgText({
              tombstoneCount: a,
              ghostsFoundCount: b,
              ghostsBanishedCount: c,
              ghostShareBucket: '0%',
              fogBucket: 'clear',
              soulScore: c,
            }),
          );
          expect(svg).not.toMatch(/\d{4}/);
        },
      ),
      RUNS,
    );
  });
});
