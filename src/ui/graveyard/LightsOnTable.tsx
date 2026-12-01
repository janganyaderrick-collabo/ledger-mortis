import type { Dispatch, ReactElement } from 'react';
import { fogLevel, formatMoney, ghostShare, savingsTotal, soulScore } from '../../core/index';
import type { CurrencyView, Ghost, Tombstone } from '../../core/index';
import { CurrencySelect } from '../import/CurrencySelect';
import type { Action, AppState } from '../state/app-state';
import { BanishButton } from './BanishButton';
import { BudgetInput } from './BudgetInput';
import './LightsOnTable.css';

export interface LightsOnTableProps {
  readonly state: AppState;
  readonly dispatch: Dispatch<Action>;
}

function monthsText(count: number): string {
  return `${String(count)} ${count === 1 ? 'month' : 'months'}`;
}

function moneyText(minor: number, currency: string): string {
  return `${formatMoney({ minor, currency })} ${currency}`;
}

function ghostsOf(view: CurrencyView, stone: Tombstone): Ghost[] {
  return view.ghosts.filter((ghost) => ghost.normalisedDescription === stone.normalisedDescription);
}

// Req 13.2 to 13.8, 12.5, 10.13, 15.3, 15.8: the plain, accessible table with the same buttons.
export function LightsOnTable({ state, dispatch }: LightsOnTableProps): ReactElement | null {
  const view = state.views.find((candidate) => candidate.currency === state.selectedCurrency);
  if (view === undefined) return null;
  const currency = view.currency;
  const banished = state.banishedSet;

  const fog = fogLevel(view.latestMonthTotal, state.budgetMinor);
  const score = soulScore(ghostShare(view.ghosts, banished, view.averageMonthlyOutflow));
  const saved = savingsTotal(view.ghosts, banished);
  const haunting = view.ghosts.filter((ghost) => !banished.has(ghost.id)).length;

  return (
    <section className="lights-on" aria-labelledby="lights-on-heading">
      <h2 id="lights-on-heading">The graveyard</h2>
      <CurrencySelect
        currencies={state.views.map((candidate) => candidate.currency)}
        selected={currency}
        onChange={(next) => {
          dispatch({ type: 'select-currency', currency: next });
        }}
      />
      <BudgetInput
        currency={currency}
        text={state.budgetText}
        hasError={state.budgetError}
        lightsOn
        onChange={(text) => {
          dispatch({ type: 'set-budget', text });
        }}
      />
      <ul className="lights-on__summary" aria-label="Summary">
        <li>{`Tombstones: ${String(view.tombstones.length)}`}</li>
        <li>{`Ghosts haunting you: ${String(haunting)}`}</li>
        <li>{`Fog ${String(fog)}% of budget`}</li>
        <li>{`Soul Score ${String(score)}`}</li>
      </ul>
      <p className="lights-on__live" aria-live="polite">
        {`Saved per year: ${moneyText(saved, currency)}`}
      </p>
      <p className="lights-on__live" aria-live="polite">
        {`Soul Score: ${String(score)}`}
      </p>
      <table className="lights-on__table">
        <caption>{`Where your money went in ${currency}, one row per tombstone`}</caption>
        <thead>
          <tr>
            <th scope="col">Tombstone</th>
            <th scope="col">Months seen</th>
            <th scope="col">Total spent</th>
            <th scope="col">Ghost</th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          {view.tombstones.map((stone) => {
            const ghosts = ghostsOf(view, stone);
            return (
              <tr key={stone.normalisedDescription}>
                <th scope="row">{stone.name}</th>
                <td>{monthsText(stone.monthsSeen)}</td>
                <td>{moneyText(stone.total, currency)}</td>
                <td>
                  {ghosts.length === 0
                    ? 'No'
                    : ghosts.map((ghost) => (
                        <div key={ghost.id}>
                          {`Yes, ${moneyText(ghost.monthlyAmount.minor, currency)} a month`}
                        </div>
                      ))}
                </td>
                <td>
                  {ghosts.map((ghost) => (
                    <BanishButton
                      key={ghost.id}
                      ghost={ghost}
                      banished={banished.has(ghost.id)}
                      dispatch={dispatch}
                    />
                  ))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
