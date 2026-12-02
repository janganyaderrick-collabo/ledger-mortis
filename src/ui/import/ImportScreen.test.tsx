import { useReducer } from 'react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { importText, ISSUES } from '../../core/index';
import { CSV_SAMPLE } from '../../samples/csv-sample';
import { appStateReducer, initialState } from '../state/app-state';
import { ImportScreen } from './ImportScreen';

afterEach(cleanup);

function Harness(): ReactElement {
  const [state, dispatch] = useReducer(appStateReducer, undefined, () => initialState());
  return <ImportScreen state={state} dispatch={dispatch} />;
}

const CSV_HEAD = 'Date,Description,Amount';
const CSV_WITH_BAD_ROWS = [
  CSV_HEAD,
  '2026-01-03,Crypt Cafe,-5.00',
  'not-a-date,Bad Row,-1.00',
  '2026-01-04,Raven Rides,-2.00',
  '2026-01-05,Other Bad Row,abc',
].join('\n');
const CSV_INFLOW_ONLY = [CSV_HEAD, '2026-01-15,Haunted Hollow Payroll,100.00'].join('\n');

async function paste(user: ReturnType<typeof userEvent.setup>, text: string): Promise<void> {
  await user.click(screen.getByRole('textbox', { name: 'Paste your transactions here' }));
  await user.paste(text);
}

describe('02-graveyard ImportScreen', () => {
  it('Req 9.1, 15.9: shows a labelled paste box, Summon and both sample buttons, no file input', () => {
    const { container } = render(<Harness />);
    expect(screen.getByRole('textbox', { name: 'Paste your transactions here' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Summon' })).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Try with haunted sample data (CSV)' }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Try with haunted sample data (Mobile-money SMS)' }),
    ).toBeVisible();
    // Req 9.10
    expect(container.querySelector('input[type="file"]')).toBeNull();
  });

  it('Req 9.2: the CSV sample button is the first and largest button', () => {
    render(<Harness />);
    const buttons = screen.getAllByRole('button');
    expect(buttons[0]).toHaveAccessibleName('Try with haunted sample data (CSV)');
    const size = (button: HTMLElement): number => parseInt(button.style.minHeight, 10);
    for (const other of buttons.slice(1)) {
      expect(size(buttons[0] as HTMLElement)).toBeGreaterThan(size(other));
    }
  });

  it('Req 11.2, 15.10: shows the summon guide line before any import', () => {
    render(<Harness />);
    expect(screen.getByRole('status')).toHaveTextContent(
      "Paste your money. I won't tell anyone. Then tap Summon, or tap Try with haunted sample data.",
    );
  });

  it('Req 9.3: the CSV sample button imports and shows the three ghosts without a further click', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Try with haunted sample data (CSV)' }));
    expect(screen.getByRole('status')).toHaveTextContent('3 ghosts found.');
    expect(screen.getByRole('button', { name: 'Start over' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Summon' })).toBeNull();
  });

  it('Req 9.3: the SMS sample button imports and shows ghosts without a further click', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(
      screen.getByRole('button', { name: 'Try with haunted sample data (Mobile-money SMS)' }),
    );
    expect(screen.getByRole('status')).toHaveTextContent(/ghosts? found\./);
    expect(screen.getByRole('button', { name: 'Start over' })).toBeVisible();
  });

  it('Req 9.3, 9.4: pasting CSV shows the detected format, and Summon imports it', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await paste(user, CSV_SAMPLE);
    expect(screen.getByText('Detected format: CSV')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Summon' }));
    expect(screen.getByRole('status')).toHaveTextContent('3 ghosts found.');
  });

  it('Req 9.4: shows the Mobile-money SMS and unrecognised format texts', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await paste(
      user,
      'MRT01QXZ9K Confirmed. Ksh5,420.00 paid to Hollow Hill Grocers on 3/1/26 at 6:42 PM. New balance is Ksh94,580.00.',
    );
    expect(screen.getByText('Detected format: Mobile-money SMS')).toBeVisible();
    await user.clear(screen.getByRole('textbox', { name: 'Paste your transactions here' }));
    await paste(user, 'just some words');
    expect(screen.getByText('Format not recognised')).toBeVisible();
  });

  it('Req 9.5: shows no format line for empty or whitespace-only text', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    expect(screen.queryByText(/Detected format|Format not recognised/)).toBeNull();
    await paste(user, '   \n  ');
    expect(screen.queryByText(/Detected format|Format not recognised/)).toBeNull();
  });

  it('Req 9.6, 9.7, 16.6: lists the issues in input order with exact messages above the graveyard state', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await paste(user, CSV_WITH_BAD_ROWS);
    await user.click(screen.getByRole('button', { name: 'Summon' }));
    const expected = importText(CSV_WITH_BAD_ROWS, { format: 'auto' }).issues;
    expect(expected.length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('heading', { name: 'Lines I could not read' })).toBeVisible();
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items).toHaveLength(expected.length);
    expected.forEach((issue, index) => {
      const text = items[index]?.textContent ?? '';
      expect(text).toContain(`Line ${String(issue.line)}: ${issue.message}`);
      expect(text).toContain(issue.excerpt);
    });
    expect(items[0]?.textContent).toContain(ISSUES.invalidDate);
    // Req 9.7: Transactions were imported, so the graveyard stage is shown with the issues.
    expect(screen.getByRole('button', { name: 'Start over' })).toBeVisible();
  });

  it('Req 9.9, 11.3: an invalid paste with no Transaction shows the import-error guide and the issue', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await paste(user, 'hello there');
    await user.click(screen.getByRole('button', { name: 'Summon' }));
    expect(screen.getByRole('status')).toHaveTextContent(
      'That text left me cold. Fix the lines listed below, then tap Summon again.',
    );
    const expected = importText('hello there', { format: 'auto' }).issues;
    expect(expected.length).toBeGreaterThan(0);
    const first = expected[0];
    expect(screen.getByRole('listitem')).toHaveTextContent(
      `Line ${String(first?.line)}: ${first?.message}`,
    );
    expect(screen.getByRole('button', { name: 'Summon' })).toBeVisible();
  });

  it('Req 9.8, 11.4: Transactions without an Outflow stay on Summon with the empty-result guide', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await paste(user, CSV_INFLOW_ONLY);
    await user.click(screen.getByRole('button', { name: 'Summon' }));
    expect(screen.getByRole('status')).toHaveTextContent(
      'Nothing here but dust. Tap Try with haunted sample data to see a graveyard.',
    );
    expect(screen.getByRole('button', { name: 'Summon' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Start over' })).toBeNull();
  });

  it('Req 9.14: editing the text keeps the issues list of the last import', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await paste(user, 'hello there');
    await user.click(screen.getByRole('button', { name: 'Summon' }));
    const before = screen.getByRole('list').textContent;
    await paste(user, ' more words');
    expect(screen.getByRole('list').textContent).toBe(before);
    expect(screen.getByRole('status')).toHaveTextContent('That text left me cold.');
  });

  it('Req 9.12: Start over clears the text and returns to the Summon controls', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Try with haunted sample data (CSV)' }));
    await user.click(screen.getByRole('button', { name: 'Start over' }));
    expect(screen.getByRole('textbox', { name: 'Paste your transactions here' })).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Summon' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Lines I could not read' })).toBeNull();
  });

  it('Req 15.3: Tab visits the controls in a logical order', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();
    expect(
      screen.getByRole('button', { name: 'Try with haunted sample data (CSV)' }),
    ).toHaveFocus();
    await user.tab();
    expect(
      screen.getByRole('button', { name: 'Try with haunted sample data (Mobile-money SMS)' }),
    ).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('textbox', { name: 'Paste your transactions here' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Summon' })).toHaveFocus();
  });

  it('Req 15.3: Enter activates a sample button', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    screen.getByRole('button', { name: 'Try with haunted sample data (CSV)' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent('3 ghosts found.');
  });

  it('Req 15.3: Space activates Summon and then Start over', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await paste(user, CSV_SAMPLE);
    screen.getByRole('button', { name: 'Summon' }).focus();
    await user.keyboard(' ');
    expect(screen.getByRole('status')).toHaveTextContent('3 ghosts found.');
    screen.getByRole('button', { name: 'Start over' }).focus();
    await user.keyboard(' ');
    expect(screen.getByRole('button', { name: 'Summon' })).toBeVisible();
  });

  it('Req 15.4: no control sets an outline style', () => {
    const { container } = render(<Harness />);
    for (const element of container.querySelectorAll<HTMLElement>('*')) {
      expect(element.style.outline).toBe('');
    }
  });
});
