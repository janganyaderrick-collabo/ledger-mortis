import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { appStateReducer, initialState } from './app-state';
import type { Action, AppState } from './app-state';
import { actionArb, actionSequenceArb } from './app-state.testkit';

const RUNS = { numRuns: 120 };

function run(actions: readonly Action[], from: AppState = initialState()): AppState {
  return actions.reduce(appStateReducer, from);
}

function ghostIdsOfSelected(state: AppState): Set<string> {
  const view = state.views.find((candidate) => candidate.currency === state.selectedCurrency);
  return new Set(view?.ghosts.map((ghost) => ghost.id) ?? []);
}

describe('02-graveyard app-state reducer properties (Req 18.4)', () => {
  // Feature: 02-graveyard, Property 12: Reducer never throws and keeps the Banished_Set invariant
  it('Req 8.17: P2 Property 12: any action sequence runs without throwing, and only Ghosts of the selected currency are banished', () => {
    fc.assert(
      fc.property(actionSequenceArb, (actions) => {
        let state = initialState();
        for (const action of actions) {
          state = appStateReducer(state, action);
          const allowed = ghostIdsOfSelected(state);
          for (const id of state.banishedSet) expect(allowed.has(id)).toBe(true);
        }
      }),
      RUNS,
    );
  });

  // Feature: 02-graveyard, Property 13: Reducer is deterministic
  it('Req 8.19: P2 Property 13: the same action sequence twice gives equal states', () => {
    fc.assert(
      fc.property(actionSequenceArb, (actions) => {
        expect(run(actions)).toEqual(run(actions));
      }),
      RUNS,
    );
  });

  // Feature: 02-graveyard, Property 14: Banish then bring back is a round trip
  it('Req 8.18: P2 Property 14: banish then bring back restores the Banished_Set', () => {
    const sample = fc.constantFrom<Action>(
      { type: 'load-sample', sample: 'csv' },
      { type: 'load-sample', sample: 'mobile-money-sms' },
    );
    fc.assert(
      fc.property(sample, actionSequenceArb, fc.nat(), (load, actions, pick) => {
        const state = run(actions, appStateReducer(initialState(), load));
        const free = Array.from(ghostIdsOfSelected(state)).filter(
          (id) => !state.banishedSet.has(id),
        );
        fc.pre(free.length > 0);
        const ghostId = free[pick % free.length] ?? '';
        const banished = appStateReducer(state, { type: 'banish', ghostId });
        expect(banished.banishedSet.has(ghostId)).toBe(true);
        const back = appStateReducer(banished, { type: 'bring-back', ghostId });
        expect(back.banishedSet).toEqual(state.banishedSet);
      }),
      RUNS,
    );
  });

  // Feature: 02-graveyard, Property 15: Select-currency on an unknown currency is a no-op
  it('Req 8.9: P2 Property 15: selecting a currency with no view leaves the state unchanged', () => {
    fc.assert(
      fc.property(actionSequenceArb, fc.string(), (actions, currency) => {
        const state = run(actions);
        fc.pre(!state.views.some((view) => view.currency === currency));
        expect(appStateReducer(state, { type: 'select-currency', currency })).toEqual(state);
      }),
      RUNS,
    );
  });

  it('Req 8.17: P2 a single arbitrary action from the initial state never throws', () => {
    fc.assert(
      fc.property(actionArb, (action) => {
        expect(() => appStateReducer(initialState(), action)).not.toThrow();
      }),
      RUNS,
    );
  });
});
