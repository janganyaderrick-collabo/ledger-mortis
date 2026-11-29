import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import * as barrel from './index';
import * as calendarKit from './model/calendar.testkit';
import * as idsKit from './model/ids.testkit';
import * as maskingKit from './model/masking.testkit';
import * as moneyKit from './model/money.testkit';
import * as csvReaderKit from './parsers/csv-reader.testkit';
import * as smsParserKit from './parsers/sms-parser.testkit';

const ANALYSIS_NAMES = [
  'MAX_TOMBSTONE_SIZE',
  'MIN_TOMBSTONE_SIZE',
  'buildCurrencyViews',
  'defaultBudgetMinor',
  'fogLevel',
  'fogLevelBucket',
  'ghostShare',
  'ghostShareBucket',
  'savingsTotal',
  'soulScore',
  'tombstoneSize',
  'yearlySavings',
];

const MODULE_1_NAMES = [
  'AMOUNT_LIMIT',
  'ISSUES',
  'MASK_TOKEN',
  'addMoney',
  'buildExcerpt',
  'createMoney',
  'currencyExponent',
  'detectFormat',
  'fnv1a32Hex',
  'formatMoney',
  'importText',
  'isLeapYear',
  'isValidCalendarDate',
  'maskText',
  'parseAmountText',
  'parseDate',
  'parseTime',
];

const EXPECTED_NAMES = [...MODULE_1_NAMES, ...ANALYSIS_NAMES];

describe('core barrel', () => {
  it('Req 17.9: every Module 1 export is unchanged and the analysis exports exist', () => {
    const names = Object.keys(barrel);
    for (const name of [...MODULE_1_NAMES, ...ANALYSIS_NAMES]) {
      expect(names).toContain(name);
    }
  });

  it('Req 21.1: exports exactly the documented runtime names', () => {
    expect(Object.keys(barrel).sort()).toEqual([...EXPECTED_NAMES].sort());
  });

  it('Req 21.2: exports no Test_Only_Helper or internal helper', () => {
    const names = Object.keys(barrel);
    const forbidden = [
      'writeCsv',
      'writeCsvRow',
      'writeCsvField',
      'writePaidSms',
      'formatKsh',
      'delimiterArb',
      'groupArb',
      'parseCsv',
      'parseSms',
      'readCsv',
      'FORMAT_LABELS',
      'isAsciiDigit',
    ];
    for (const name of forbidden) {
      expect(names).not.toContain(name);
    }
    for (const name of names) {
      expect(name.endsWith('Arb')).toBe(false);
      expect(name.startsWith('write')).toBe(false);
    }
  });
});

const TESTKIT_NAMES: readonly string[] = [
  calendarKit,
  idsKit,
  maskingKit,
  moneyKit,
  csvReaderKit,
  smsParserKit,
].flatMap((kit) => Object.keys(kit));

describe('core barrel properties', () => {
  // Feature: 01-parsers, Property 58: Barrel exports contain the public API and no Test_Only_Helper
  it('Req 21.1, 21.2: P58 every exported name is allowed, every allowed name is exported, no testkit name leaks', () => {
    const exported = Object.keys(barrel);
    expect(TESTKIT_NAMES.length).toBeGreaterThan(0);
    expect([...exported].sort()).toEqual([...EXPECTED_NAMES].sort());
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constantFrom(...exported),
          fc.constantFrom(...TESTKIT_NAMES),
          fc.constantFrom(...EXPECTED_NAMES),
        ),
        (name) => {
          if (TESTKIT_NAMES.includes(name)) {
            expect(exported).not.toContain(name);
          }
          if (exported.includes(name)) {
            expect(EXPECTED_NAMES).toContain(name);
            expect(TESTKIT_NAMES).not.toContain(name);
          }
          if (EXPECTED_NAMES.includes(name)) {
            expect(exported).toContain(name);
          }
        },
      ),
      { numRuns: 200 },
    );
  });
});
