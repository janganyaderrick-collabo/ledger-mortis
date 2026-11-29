import {
  buildCurrencyViews,
  defaultBudgetMinor,
  formatMoney,
  importText,
  parseAmountText,
} from '../../core/index';
import type { CurrencyView, ImportResult } from '../../core/index';
import { CSV_SAMPLE } from '../../samples/csv-sample';
import { SMS_SAMPLE } from '../../samples/sms-sample';

export type Stage = 'summon' | 'seance' | 'exorcism';

export type GuideState =
  | 'summon'
  | 'import-error'
  | 'empty-result'
  | 'graveyard-ready'
  | 'ghosts-found'
  | 'banished'
  | 'all-banished';

export interface AppState {
  readonly stage: Stage;
  readonly pastedText: string;
  readonly importResult: ImportResult | null;
  readonly views: readonly CurrencyView[];
  readonly selectedCurrency: string | null;
  readonly budgetText: string;
  readonly budgetMinor: number;
  readonly budgetError: boolean;
  readonly banishedSet: ReadonlySet<string>;
  readonly lightsOn: boolean;
}

export type Action =
  | { readonly type: 'set-text'; readonly text: string }
  | { readonly type: 'summon'; readonly text: string }
  | { readonly type: 'load-sample'; readonly sample: 'csv' | 'mobile-money-sms' }
  | { readonly type: 'select-currency'; readonly currency: string }
  | { readonly type: 'set-budget'; readonly text: string }
  | { readonly type: 'banish'; readonly ghostId: string }
  | { readonly type: 'bring-back'; readonly ghostId: string }
  | { readonly type: 'toggle-lights-on' }
  | { readonly type: 'start-over' };

const NO_BANISHED: ReadonlySet<string> = new Set<string>();

export function initialState(lightsOn: boolean = false): AppState {
  return {
    stage: 'summon',
    pastedText: '',
    importResult: null,
    views: [],
    selectedCurrency: null,
    budgetText: '',
    budgetMinor: 0,
    budgetError: false,
    banishedSet: NO_BANISHED,
    lightsOn,
  };
}

function totalOutflow(view: CurrencyView): number {
  let sum = 0;
  for (const tombstone of view.tombstones) {
    sum += tombstone.total;
  }
  return sum;
}

// The view with the largest total outflow; views are ascending by code, so a tie keeps the first.
function largestView(views: readonly CurrencyView[]): CurrencyView | null {
  let best: CurrencyView | null = null;
  let bestTotal = -1;
  for (const view of views) {
    const total = totalOutflow(view);
    if (total > bestTotal) {
      best = view;
      bestTotal = total;
    }
  }
  return best;
}

function budgetFor(view: CurrencyView): { readonly text: string; readonly minor: number } {
  const minor = defaultBudgetMinor(view);
  return { text: formatMoney({ minor, currency: view.currency }), minor };
}

function findView(state: AppState, currency: string | null): CurrencyView | null {
  return state.views.find((view) => view.currency === currency) ?? null;
}

function withImport(state: AppState, text: string, result: ImportResult): AppState {
  const views = buildCurrencyViews(result);
  const view = largestView(views);
  if (view === null) {
    // No Transaction, or Transactions without an Outflow: stay on Summon, keep the issues.
    return {
      ...state,
      stage: 'summon',
      pastedText: text,
      importResult: result,
      views,
      selectedCurrency: null,
      budgetText: '',
      budgetMinor: 0,
      budgetError: false,
      banishedSet: NO_BANISHED,
    };
  }
  const budget = budgetFor(view);
  return {
    ...state,
    stage: 'seance',
    pastedText: text,
    importResult: result,
    views,
    selectedCurrency: view.currency,
    budgetText: budget.text,
    budgetMinor: budget.minor,
    budgetError: false,
    banishedSet: NO_BANISHED,
  };
}

function selectCurrency(state: AppState, currency: string): AppState {
  const view = findView(state, currency);
  if (view === null) return state;
  const budget = budgetFor(view);
  return {
    ...state,
    stage: 'seance',
    selectedCurrency: view.currency,
    budgetText: budget.text,
    budgetMinor: budget.minor,
    budgetError: false,
    banishedSet: NO_BANISHED,
  };
}

function setBudget(state: AppState, text: string): AppState {
  const currency = state.selectedCurrency;
  if (currency === null) return state;
  const parsed = parseAmountText(text, currency);
  if (parsed.ok && parsed.value.currency === currency && parsed.value.minor > 0) {
    return { ...state, budgetText: text, budgetMinor: parsed.value.minor, budgetError: false };
  }
  return { ...state, budgetText: text, budgetError: true };
}

function banish(state: AppState, ghostId: string): AppState {
  const view = findView(state, state.selectedCurrency);
  if (view === null || state.banishedSet.has(ghostId)) return state;
  if (!view.ghosts.some((ghost) => ghost.id === ghostId)) return state;
  const banishedSet = new Set(state.banishedSet);
  banishedSet.add(ghostId);
  return { ...state, stage: 'exorcism', banishedSet };
}

function bringBack(state: AppState, ghostId: string): AppState {
  if (!state.banishedSet.has(ghostId)) return state;
  const banishedSet = new Set(state.banishedSet);
  banishedSet.delete(ghostId);
  return { ...state, stage: banishedSet.size === 0 ? 'seance' : state.stage, banishedSet };
}

export function appStateReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'set-text':
      return { ...state, pastedText: action.text };
    case 'summon':
      return withImport(state, action.text, importText(action.text, { format: 'auto' }));
    case 'load-sample':
      return action.sample === 'csv'
        ? withImport(state, CSV_SAMPLE, importText(CSV_SAMPLE, { format: 'csv' }))
        : withImport(state, SMS_SAMPLE, importText(SMS_SAMPLE, { format: 'mobile-money-sms' }));
    case 'select-currency':
      return selectCurrency(state, action.currency);
    case 'set-budget':
      return setBudget(state, action.text);
    case 'banish':
      return banish(state, action.ghostId);
    case 'bring-back':
      return bringBack(state, action.ghostId);
    case 'toggle-lights-on':
      return { ...state, lightsOn: !state.lightsOn };
    case 'start-over':
      return initialState(state.lightsOn);
  }
}

export function guideStateFor(state: AppState): GuideState {
  if (state.importResult === null) return 'summon';
  if (state.importResult.transactions.length === 0) return 'import-error';
  const view = findView(state, state.selectedCurrency);
  if (view === null) return 'empty-result';
  if (view.ghosts.length === 0) return 'graveyard-ready';
  if (state.banishedSet.size === 0) return 'ghosts-found';
  return state.banishedSet.size >= view.ghosts.length ? 'all-banished' : 'banished';
}
