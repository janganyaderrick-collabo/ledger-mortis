import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  AMOUNT_LIMIT,
  addMoney,
  createMoney,
  currencyExponent,
  formatMoney,
  parseAmountText,
} from './money';
import {
  anyTextArb,
  boundaryCaseArb,
  boundedMoneyArb,
  exceedsLimit,
  expectedOf,
  mutationArb,
  renderAmount,
  upperCurrencyArb,
  validSpecArb,
} from './money.testkit';
import type { Money } from './types';

const RUNS = { numRuns: 300 };

describe('money properties', () => {
  // Feature: 01-parsers, Property 7: Amount_Grammar accept/reject table
  it('Req 2.1 to 2.15, 2.21: P7 grammar-valid texts parse to the expected signed value', () => {
    fc.assert(
      fc.property(validSpecArb, (spec) => {
        const result = parseAmountText(renderAmount(spec), spec.defaultCurrency);
        expect(result).toEqual(expectedOf(spec));
      }),
      RUNS,
    );
  });

  // Feature: 01-parsers, Property 7: Amount_Grammar accept/reject table
  it('Req 2.4, 2.7, 2.10 to 2.15, 2.21: P7 every single-rule mutation is invalid', () => {
    fc.assert(
      fc.property(mutationArb, (mutation) => {
        const result = parseAmountText(mutation.text, mutation.defaultCurrency);
        expect(result, `${mutation.axis}: ${JSON.stringify(mutation.text)}`).toEqual({
          ok: false,
          reason: 'invalid',
        });
      }),
      RUNS,
    );
  });

  // Feature: 01-parsers, Property 8: The Amount_Limit boundary is exact
  it('Req 2.16, 2.20: P8 accepted exactly up to the limit, too-large above it', () => {
    fc.assert(
      fc.property(boundaryCaseArb, ({ spec, scaled }) => {
        const result = parseAmountText(renderAmount(spec), spec.defaultCurrency);
        if (exceedsLimit(scaled)) {
          expect(result).toEqual({ ok: false, reason: 'too-large' });
        } else {
          expect(result.ok).toBe(true);
          if (result.ok) {
            expect(Math.abs(result.value.minor)).toBeLessThanOrEqual(AMOUNT_LIMIT);
            expect(String(Math.abs(result.value.minor))).toBe(scaled);
          }
        }
      }),
      RUNS,
    );
  });

  // Feature: 01-parsers, Property 10: Amount parsing never throws
  it('Req 2.19: P10 any text gives a well-formed outcome and never throws', () => {
    fc.assert(
      fc.property(anyTextArb, upperCurrencyArb, (text, defaultCurrency) => {
        const result = parseAmountText(text, defaultCurrency);
        if (result.ok) {
          expect(Number.isSafeInteger(result.value.minor)).toBe(true);
          expect(Math.abs(result.value.minor)).toBeLessThanOrEqual(AMOUNT_LIMIT);
          expect(Object.is(result.value.minor, -0)).toBe(false);
          expect(result.value.currency.length).toBe(3);
        } else {
          expect(['invalid', 'too-large']).toContain(result.reason);
        }
      }),
      RUNS,
    );
  });

  // Feature: 01-parsers, Property 11: Money formatting is round-trippable, sign-correct and bare
  it('Req 3.1 to 3.4, 20.2: P11 formatting is bare, signed, exact in decimals and round-trips', () => {
    fc.assert(
      fc.property(boundedMoneyArb, (money) => {
        const text = formatMoney(money);
        const exponent = currencyExponent(money.currency);
        const abs = Math.abs(money.minor);

        expect(text.startsWith('-')).toBe(money.minor < 0);
        expect(text.includes(',')).toBe(false);
        expect(text.includes(money.currency)).toBe(false);
        for (const symbol of ['$', '€', '£', '¥', '+', ' ']) {
          expect(text.includes(symbol)).toBe(false);
        }

        // Independent reference built with integer division.
        const unit = exponent === 0 ? 1 : 100;
        const whole = String(Math.floor(abs / unit));
        const fraction = exponent === 0 ? '' : '.' + String(abs % unit).padStart(2, '0');
        const reference = (money.minor < 0 ? '-' : '') + whole + fraction;
        expect(text).toBe(reference);
        expect(text.includes('.')).toBe(exponent !== 0);

        expect(parseAmountText(text, money.currency)).toEqual({ ok: true, value: money });
      }),
      RUNS,
    );
  });
});

const MAX_SAFE = Number.MAX_SAFE_INTEGER;
const HALF_SAFE = 2 ** 50;
const ZERO_EXPONENT_SET: readonly string[] = ['JPY', 'KRW', 'UGX', 'RWF'];

function isThreeUpper(text: string): boolean {
  if (text.length !== 3) {
    return false;
  }
  for (let k = 0; k < 3; k += 1) {
    const code = text.charCodeAt(k);
    if (code < 65 || code > 90) {
      return false;
    }
  }
  return true;
}

const unsafeNumberArb: fc.Arbitrary<number> = fc.oneof(
  fc.constantFrom(Number.NaN, Infinity, -Infinity, 0.5, -1.5, MAX_SAFE + 1, -MAX_SAFE - 1),
  fc.double({ noNaN: true }).filter((value) => !Number.isSafeInteger(value)),
  fc.double({ min: 2 ** 53, max: 1e300, noNaN: true }),
);

const malformedCurrencyArb: fc.Arbitrary<string> = fc.oneof(
  fc.constantFrom('', 'US', 'USDX', 'usd', 'Usd', 'U1D', 'US$', ' US', 'USD ', 'ÜSD'),
  fc.string({ unit: 'binary', maxLength: 6 }).filter((text) => !isThreeUpper(text)),
  fc.string({ unit: 'grapheme', maxLength: 6 }).filter((text) => !isThreeUpper(text)),
);

const nonZeroExponentCodeArb: fc.Arbitrary<string> = upperCurrencyArb.filter(
  (code) => !ZERO_EXPONENT_SET.includes(code),
);

const zeroSpecArb = validSpecArb.chain((spec) =>
  fc
    .constantFrom(
      ...(spec.currency.kind === 'none'
        ? ['lead-minus', 'parens']
        : ['lead-minus', 'parens', 'mid-minus']),
    )
    .map((sign) => ({
      ...spec,
      sign: sign as typeof spec.sign,
      integerDigits: '0'.repeat(spec.integerDigits.length),
      decimals: '0'.repeat(spec.decimals.length),
    })),
);

describe('money properties (P2)', () => {
  // Feature: 01-parsers, Property 1: Money construction rejects unsafe integers
  it('Req 1.2: P1 createMoney throws for a minor that is not a safe integer', () => {
    fc.assert(
      fc.property(unsafeNumberArb, upperCurrencyArb, (minor, currency) => {
        expect(() => createMoney(minor, currency)).toThrow();
      }),
      RUNS,
    );
  });

  // Feature: 01-parsers, Property 2: Money construction rejects malformed currency codes
  it('Req 1.3: P2 createMoney throws for a currency that is not three uppercase letters', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -1000, max: 1000 }),
        malformedCurrencyArb,
        (minor, currency) => {
          expect(() => createMoney(minor, currency)).toThrow();
        },
      ),
      RUNS,
    );
  });

  // Feature: 01-parsers, Property 3: Currency exponent is 2 outside the zero-exponent set
  it('Req 1.5, 1.6: P3 exponent is 2 outside the zero set and 0 inside it', () => {
    fc.assert(
      fc.property(nonZeroExponentCodeArb, (code) => {
        expect(currencyExponent(code)).toBe(2);
      }),
      RUNS,
    );
    for (const code of ZERO_EXPONENT_SET) {
      expect(currencyExponent(code)).toBe(0);
    }
  });

  // Feature: 01-parsers, Property 4: Addition sums same-currency amounts and rejects mixed currencies
  it('Req 1.7, 1.8: P4 addMoney sums same-currency values and throws on mixed currencies', () => {
    fc.assert(
      fc.property(
        upperCurrencyArb,
        fc.integer({ min: -HALF_SAFE, max: HALF_SAFE }),
        fc.integer({ min: -HALF_SAFE, max: HALF_SAFE }),
        (currency, x, y) => {
          const sum = addMoney(createMoney(x, currency), createMoney(y, currency));
          expect(sum.currency).toBe(currency);
          expect(sum.minor).toBe(x + y === 0 ? 0 : x + y);
        },
      ),
      RUNS,
    );
    fc.assert(
      fc.property(
        upperCurrencyArb,
        upperCurrencyArb,
        fc.integer({ min: -1000, max: 1000 }),
        fc.integer({ min: -1000, max: 1000 }),
        (c1, c2, x, y) => {
          fc.pre(c1 !== c2);
          expect(() => addMoney(createMoney(x, c1), createMoney(y, c2))).toThrow();
        },
      ),
      RUNS,
    );
  });

  // Feature: 01-parsers, Property 5: Addition is commutative, associative, with zero as identity, and rejects overflow
  it('Req 1.9, 1.10, 20.3: P5 addition laws hold and an unsafe sum throws', () => {
    const amount = fc.integer({ min: -HALF_SAFE, max: HALF_SAFE });
    fc.assert(
      fc.property(upperCurrencyArb, amount, amount, amount, (currency, x, y, z) => {
        const a = createMoney(x, currency);
        const b = createMoney(y, currency);
        const c = createMoney(z, currency);
        expect(addMoney(a, b)).toEqual(addMoney(b, a));
        expect(addMoney(addMoney(a, b), c)).toEqual(addMoney(a, addMoney(b, c)));
        expect(addMoney(a, createMoney(0, currency))).toEqual(a);
      }),
      RUNS,
    );
    fc.assert(
      fc.property(
        upperCurrencyArb,
        fc.integer({ min: 2 ** 52, max: MAX_SAFE }),
        fc.integer({ min: 2 ** 52, max: MAX_SAFE }),
        fc.boolean(),
        (currency, x, y, negative) => {
          const sign = negative ? -1 : 1;
          const a = createMoney(sign * x, currency);
          const b = createMoney(sign * y, currency);
          expect(() => addMoney(a, b)).toThrow();
        },
      ),
      RUNS,
    );
  });

  // Feature: 01-parsers, Property 6: Any safe-integer minor is accepted by the constructor
  it('Req 1.11: P6 createMoney accepts every safe integer', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -MAX_SAFE, max: MAX_SAFE }),
        upperCurrencyArb,
        (minor, currency) => {
          const money: Money = createMoney(minor, currency);
          expect(money.currency).toBe(currency);
          expect(money.minor).toBe(minor === 0 ? 0 : minor);
        },
      ),
      RUNS,
    );
  });

  // Feature: 01-parsers, Property 9: Signed zero normalises to positive zero
  it('Req 2.17: P9 a signed zero parses to positive zero', () => {
    fc.assert(
      fc.property(zeroSpecArb, (spec) => {
        const result = parseAmountText(renderAmount(spec), spec.defaultCurrency);
        expect(result.ok).toBe(true);
        if (result.ok) {
          expect(Object.is(result.value.minor, 0)).toBe(true);
        }
      }),
      RUNS,
    );
  });
});
