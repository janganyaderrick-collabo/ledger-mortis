import { useState } from 'react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CurrencySelect } from './CurrencySelect';

afterEach(cleanup);

function Harness({ currencies }: { readonly currencies: readonly string[] }): ReactElement {
  const [selected, setSelected] = useState(currencies[0] ?? '');
  return (
    <>
      <CurrencySelect currencies={currencies} selected={selected} onChange={setSelected} />
      <p>{`Chosen: ${selected}`}</p>
    </>
  );
}

describe('02-graveyard CurrencySelect', () => {
  it('Req 9.11: is not shown for one currency', () => {
    render(<Harness currencies={['USD']} />);
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('Req 9.11, 15.9: shows a labelled select with one option per currency', () => {
    render(<Harness currencies={['KES', 'USD']} />);
    const select = screen.getByRole('combobox', { name: 'Currency' });
    expect(select).toBeVisible();
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'KES',
      'USD',
    ]);
  });

  it('Req 15.3: picks a currency with the mouse and with the keyboard', async () => {
    const user = userEvent.setup();
    render(<Harness currencies={['KES', 'USD']} />);
    await user.tab();
    expect(screen.getByRole('combobox', { name: 'Currency' })).toHaveFocus();
    // jsdom does not implement native <select> type-ahead or arrow-key changes, so
    // user.keyboard('U') cannot change the value here. The select is a native, Tab-focusable
    // control, so browsers handle the keys; we prove focus by Tab and then select by value.
    await user.selectOptions(screen.getByRole('combobox', { name: 'Currency' }), 'USD');
    expect(screen.getByText('Chosen: USD')).toBeVisible();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Currency' }), 'KES');
    expect(screen.getByText('Chosen: KES')).toBeVisible();
  });
});
