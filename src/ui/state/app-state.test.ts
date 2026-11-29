import { describe, expect, it } from 'vitest';
import source from './app-state.ts?raw';
import { CSV_SAMPLE } from '../../samples/csv-sample';
import { SMS_SAMPLE } from '../../samples/sms-sample';
import { appStateReducer, guideStateFor, initialState } from './app-state';
import type { Action, AppState } from './app-state';

function run(actions: readonly Action[], from: AppState = initialState()): AppState {
  return actions.reduce(appStateReducer, from);
}

const csv: Action = { type: 'load-sample', sample: 'csv' };
const sms: Action = { type: 'load-sample', sample: 'mobile-money-sms' };
const GHOSTS = [
  'USD|spectral streaming|1599',
  'USD|gloom gym|2900',
  'USD|moonlight cloud storage|299',
];
const INFLOW_ONLY = 'Date,Description,Amount\n2026-01-03,Haunted Hollow Payroll,100.00';
const NO_GHOST =
  'Date,Description,Amount\n2026-01-03,Crypt Cafe,-5.00\n2026-02-03,Crypt Cafe,-6.00';

describe('appStateReducer', () => {
  it('Req 8.1: the reducer file imports neither React nor the DOM', () => {
    expect(source).not.toMatch(/from 'react/);
    expect(source).not.toMatch(/\b(window|document)\b/);
  });

  it('Req 8.2: initial state is summon, empty, no result, empty set, Lights-On off', () => {
    const s = initialState();
    expect(s.stage).toBe('summon');
    expect(s.pastedText).toBe('');
    expect(s.importResult).toBeNull();
    expect(s.banishedSet.size).toBe(0);
    expect(s.lightsOn).toBe(false);
    expect(initialState(true).lightsOn).toBe(true);
  });

  it('Req 8.3: set-text stores the text and keeps the stage', () => {
    const seance = run([csv]);
    const after = appStateReducer(seance, { type: 'set-text', text: 'hello' });
    expect(after.pastedText).toBe('hello');
    expect(after.stage).toBe('seance');
    expect(after.importResult).toBe(seance.importResult);
    expect(appStateReducer(initialState(), { type: 'set-text', text: 'x' }).stage).toBe('summon');
  });

  it('Req 8.4: summon imports with auto detection and stores the result', () => {
    const s = appStateReducer(initialState(), { type: 'summon', text: CSV_SAMPLE });
    expect(s.importResult?.format).toBe('csv');
    expect(s.pastedText).toBe(CSV_SAMPLE);
    const sm = appStateReducer(initialState(), { type: 'summon', text: SMS_SAMPLE });
    expect(sm.importResult?.format).toBe('mobile-money-sms');
  });

  it('Req 8.5: both sample buttons store the sample text and import with its format', () => {
    const a = run([csv]);
    expect(a.pastedText).toBe(CSV_SAMPLE);
    expect(a.importResult?.format).toBe('csv');
    const b = run([sms]);
    expect(b.pastedText).toBe(SMS_SAMPLE);
    expect(b.importResult?.format).toBe('mobile-money-sms');
    expect(b.selectedCurrency).toBe('KES');
  });

  it('Req 8.6: an import with Transactions goes to seance with the largest currency and default budget', () => {
    const dirty = run([csv, { type: 'banish', ghostId: GHOSTS[0] ?? '' }]);
    const s = appStateReducer(dirty, csv);
    expect(s.stage).toBe('seance');
    expect(s.selectedCurrency).toBe('USD');
    expect(s.banishedSet.size).toBe(0);
    expect(s.budgetMinor).toBe(s.views[0]?.averageMonthlyOutflow);
    expect(s.budgetText).toBe((s.budgetMinor / 100).toFixed(2));
    expect(s.budgetError).toBe(false);
  });

  it('Req 8.7: an import with no Transaction stays on summon and keeps the issues', () => {
    const s = appStateReducer(initialState(), { type: 'summon', text: 'just some words' });
    expect(s.stage).toBe('summon');
    expect(s.importResult?.issues.length).toBeGreaterThan(0);
    expect(guideStateFor(s)).toBe('import-error');
    expect(guideStateFor(appStateReducer(initialState(), { type: 'summon', text: '' }))).toBe(
      'import-error',
    );
  });

  it('Req 8.7, Req 9.8: Transactions without an Outflow stay on summon as empty-result', () => {
    const s = appStateReducer(initialState(), { type: 'summon', text: INFLOW_ONLY });
    expect(s.stage).toBe('summon');
    expect(s.importResult?.transactions.length).toBe(1);
    expect(s.selectedCurrency).toBeNull();
    expect(guideStateFor(s)).toBe('empty-result');
  });

  it('Req 8.8: select-currency with a known currency resets budget and banished set', () => {
    const edited = run([
      csv,
      { type: 'set-budget', text: '77' },
      { type: 'banish', ghostId: GHOSTS[1] ?? '' },
    ]);
    const s = appStateReducer(edited, { type: 'select-currency', currency: 'USD' });
    expect(s.banishedSet.size).toBe(0);
    expect(s.stage).toBe('seance');
    expect(s.budgetMinor).toBe(s.views[0]?.averageMonthlyOutflow);
    expect(s.budgetError).toBe(false);
  });

  it('Req 8.9: select-currency with an unknown currency returns the same state', () => {
    const s = run([csv]);
    expect(appStateReducer(s, { type: 'select-currency', currency: 'EUR' })).toBe(s);
    const fresh = initialState();
    expect(appStateReducer(fresh, { type: 'select-currency', currency: 'USD' })).toBe(fresh);
  });

  it('Req 8.10: set-budget with a positive amount stores text and minor units', () => {
    const s = run([csv, { type: 'set-budget', text: '500.50' }]);
    expect(s.budgetText).toBe('500.50');
    expect(s.budgetMinor).toBe(50050);
    expect(s.budgetError).toBe(false);
  });

  it('Req 8.11: set-budget with invalid text keeps the previous budget and flags an error', () => {
    const good = run([csv, { type: 'set-budget', text: '500' }]);
    for (const text of ['abc', '0', '-5', '']) {
      const s = appStateReducer(good, { type: 'set-budget', text });
      expect(s.budgetText).toBe(text);
      expect(s.budgetMinor).toBe(50000);
      expect(s.budgetError).toBe(true);
    }
    const recovered = appStateReducer(appStateReducer(good, { type: 'set-budget', text: 'abc' }), {
      type: 'set-budget',
      text: '600',
    });
    expect(recovered.budgetError).toBe(false);
    expect(recovered.budgetMinor).toBe(60000);
    const idle = initialState();
    expect(appStateReducer(idle, { type: 'set-budget', text: '5' })).toBe(idle);
  });

  it('Req 8.12: banish adds a known ghost and moves to exorcism', () => {
    const s = run([csv, { type: 'banish', ghostId: GHOSTS[0] ?? '' }]);
    expect(s.banishedSet.has(GHOSTS[0] ?? '')).toBe(true);
    expect(s.stage).toBe('exorcism');
  });

  it('Req 8.13: bring-back removes the ghost and returns to seance when the set empties', () => {
    const two = run([
      csv,
      { type: 'banish', ghostId: GHOSTS[0] ?? '' },
      { type: 'banish', ghostId: GHOSTS[1] ?? '' },
    ]);
    const one = appStateReducer(two, { type: 'bring-back', ghostId: GHOSTS[0] ?? '' });
    expect(one.banishedSet.size).toBe(1);
    expect(one.stage).toBe('exorcism');
    const none = appStateReducer(one, { type: 'bring-back', ghostId: GHOSTS[1] ?? '' });
    expect(none.banishedSet.size).toBe(0);
    expect(none.stage).toBe('seance');
    expect(appStateReducer(none, { type: 'bring-back', ghostId: GHOSTS[1] ?? '' })).toBe(none);
  });

  it('Req 8.14: banish with an unknown or repeated ghost returns the same state', () => {
    const s = run([csv]);
    expect(appStateReducer(s, { type: 'banish', ghostId: 'nobody' })).toBe(s);
    const b = appStateReducer(s, { type: 'banish', ghostId: GHOSTS[0] ?? '' });
    expect(appStateReducer(b, { type: 'banish', ghostId: GHOSTS[0] ?? '' })).toBe(b);
  });

  it('Req 8.15: toggle-lights-on flips the flag', () => {
    const on = appStateReducer(initialState(), { type: 'toggle-lights-on' });
    expect(on.lightsOn).toBe(true);
    expect(appStateReducer(on, { type: 'toggle-lights-on' }).lightsOn).toBe(false);
  });

  it('Req 8.16: start-over returns the initial state and keeps Lights-On', () => {
    const s = run([csv, { type: 'toggle-lights-on' }, { type: 'start-over' }]);
    expect(s).toEqual(initialState(true));
    expect(run([csv, { type: 'start-over' }])).toEqual(initialState());
  });

  it('Req 13.1: Lights-On is state, so the table and the graveyard share the same data', () => {
    const before = run([csv]);
    const after = appStateReducer(before, { type: 'toggle-lights-on' });
    expect(after.views).toBe(before.views);
    expect(after.banishedSet).toBe(before.banishedSet);
  });

  it('Req 18.12: guideStateFor gives every Guide_State', () => {
    expect(guideStateFor(initialState())).toBe('summon');
    expect(guideStateFor(run([{ type: 'summon', text: 'words' }]))).toBe('import-error');
    expect(guideStateFor(run([{ type: 'summon', text: INFLOW_ONLY }]))).toBe('empty-result');
    expect(guideStateFor(run([{ type: 'summon', text: NO_GHOST }]))).toBe('graveyard-ready');
    const found = run([csv]);
    expect(guideStateFor(found)).toBe('ghosts-found');
    const some = appStateReducer(found, { type: 'banish', ghostId: GHOSTS[0] ?? '' });
    expect(guideStateFor(some)).toBe('banished');
    const all = GHOSTS.reduce<AppState>(
      (s, ghostId) => appStateReducer(s, { type: 'banish', ghostId }),
      found,
    );
    expect(guideStateFor(all)).toBe('all-banished');
  });
});
