import fc from 'fast-check';
import { CSV_SAMPLE } from '../../samples/csv-sample';
import { SMS_SAMPLE } from '../../samples/sms-sample';
import type { Action } from './app-state';

// Ghost ids that exist in the samples, plus one that never does.
const GHOST_IDS: readonly string[] = [
  'USD|spectral streaming|1599',
  'USD|gloom gym|2900',
  'USD|moonlight cloud storage|299',
  'KES|spectral streaming|129900',
  'nobody|home',
];

const CURRENCIES: readonly string[] = ['USD', 'KES', 'EUR', 'xx'];
const BUDGETS: readonly string[] = ['500', '12.50', '0', '-3', 'abc', '', '1e3'];

export const actionArb: fc.Arbitrary<Action> = fc.oneof(
  fc.string({ maxLength: 40 }).map((text): Action => ({ type: 'set-text', text })),
  fc
    .oneof(fc.string({ maxLength: 60 }), fc.constant(CSV_SAMPLE), fc.constant(SMS_SAMPLE))
    .map((text): Action => ({ type: 'summon', text })),
  fc
    .constantFrom('csv', 'mobile-money-sms')
    .map((sample): Action => ({ type: 'load-sample', sample })),
  fc.constantFrom(...CURRENCIES).map((currency): Action => ({ type: 'select-currency', currency })),
  fc.constantFrom(...BUDGETS).map((text): Action => ({ type: 'set-budget', text })),
  fc.constantFrom(...GHOST_IDS).map((ghostId): Action => ({ type: 'banish', ghostId })),
  fc.constantFrom(...GHOST_IDS).map((ghostId): Action => ({ type: 'bring-back', ghostId })),
  fc.constant<Action>({ type: 'toggle-lights-on' }),
  fc.constant<Action>({ type: 'start-over' }),
);

export const actionSequenceArb: fc.Arbitrary<readonly Action[]> = fc.array(actionArb, {
  maxLength: 12,
});
