import { useReducer } from 'react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { formatMoney } from '../../core/index';
import { appStateReducer, initialState } from '../state/app-state';
import type { AppState } from '../state/app-state';
import { BUDGET_ERROR_TEXT, BudgetInput } from './BudgetInput';

afterEach(cleanup);

const SEANCE: AppState = appStateReducer(initialState(), { type: 'load-sample', sample: 'csv' });

// Wires the input to the real reducer, which parses the text with parseAmountText.
function Harness(): ReactElement {
  const [state, dispatch] = useReducer(appStateReducer, SEANCE);
  return (
    <>
      <BudgetInput
        currency={state.selectedCurrency ?? 'USD'}
        text={state.budgetText}
        hasError={state.budgetError}
        onChange={(text) => {
          dispatch({ type: 'set-budget', text });
        }}
      />
      <p>{`Budget: ${formatMoney({ minor: state.budgetMinor, currency: 'USD' })}`}</p>
    </>
  );
}

describe('02-graveyard BudgetInput', () => {
  it('Req 10.11, 15.9: has the label "Monthly budget (USD)" and the default budget filled in', () => {
    render(<Harness />);
    const input = screen.getByRole('textbox', { name: 'Monthly budget (USD)' });
    expect(input).toHaveValue(SEANCE.budgetText);
    expect(SEANCE.budgetText).toMatch(/^\d+\.\d{2}$/);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('Req 10.11: a valid amount updates the budget and shows no error', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const input = screen.getByRole('textbox', { name: 'Monthly budget (USD)' });
    await user.clear(input);
    await user.type(input, '500.50');
    expect(screen.getByText('Budget: 500.50')).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(input).toHaveAttribute('aria-invalid', 'false');
  });

  it('Req 10.12, 15.10: invalid text shows the exact alert that names the next action', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const input = screen.getByRole('textbox', { name: 'Monthly budget (USD)' });
    await user.clear(input);
    await user.type(input, 'lots');
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(
      'That budget is not a positive amount. Type a number like 500 or 500.00.',
    );
    expect(alert.textContent).toBe(BUDGET_ERROR_TEXT);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(BUDGET_ERROR_TEXT);
  });

  it('Req 10.12, 15.7: the alert uses --blood-text and no --blood text colour', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const input = screen.getByRole('textbox', { name: 'Monthly budget (USD)' });
    await user.clear(input);
    await user.type(input, '0');
    expect(screen.getByRole('alert').style.color).toBe('var(--blood-text)');
  });

  it('Req 10.12: a zero or negative amount is an error and the last valid budget is kept', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const input = screen.getByRole('textbox', { name: 'Monthly budget (USD)' });
    await user.clear(input);
    await user.type(input, '200');
    await user.clear(input);
    await user.type(input, '-5');
    expect(screen.getByRole('alert')).toBeVisible();
    expect(screen.getByText('Budget: 200.00')).toBeVisible();
    await user.clear(input);
    await user.type(input, '250');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('Req 15.3: is reachable with Tab and takes typed text', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();
    const input = screen.getByRole('textbox', { name: 'Monthly budget (USD)' });
    expect(input).toHaveFocus();
    await user.keyboard('{Control>}a{/Control}75');
    expect(input).toHaveValue('75');
  });
});
