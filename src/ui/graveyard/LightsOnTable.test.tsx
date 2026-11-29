import { readFileSync } from 'node:fs';
import { useReducer } from 'react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { formatMoney } from '../../core/index';
import { appStateReducer, initialState } from '../state/app-state';
import type { Action, AppState } from '../state/app-state';
import { GraveyardView } from './GraveyardView';
import { LightsOnTable } from './LightsOnTable';

afterEach(cleanup);

type User = ReturnType<typeof userEvent.setup>;

function seanceFrom(action: Action): AppState {
  return appStateReducer(initialState(), action);
}

const CSV_STATE = seanceFrom({ type: 'load-sample', sample: 'csv' });

// 15 distinct merchants, so the table has more rows than the 12 tombstones of the SVG.
const MANY_NAMES = [
  'Alpha',
  'Bravo',
  'Charlie',
  'Delta',
  'Echo',
  'Foxtrot',
  'Golf',
  'Hotel',
  'India',
  'Juliet',
  'Kilo',
  'Lima',
  'Mike',
  'November',
  'Oscar',
];
const MANY_TEXT = [
  'Date,Description,Amount',
  ...MANY_NAMES.map(
    (name, index) => `2026-01-0${String((index % 9) + 1)},${name},-${String(100 + index * 7)}.00`,
  ),
].join('\n');
const MANY_STATE = seanceFrom({ type: 'summon', text: MANY_TEXT });

function Harness({ start = CSV_STATE }: { readonly start?: AppState }): ReactElement {
  const [state, dispatch] = useReducer(appStateReducer, start);
  return <LightsOnTable state={state} dispatch={dispatch} />;
}

async function tabTo(user: User, element: HTMLElement): Promise<void> {
  for (let step = 0; step < 80; step += 1) {
    if (document.activeElement === element) return;
    await user.tab();
  }
  expect(document.activeElement).toBe(element);
}

function banishButton(name: string): HTMLElement {
  return screen.getByRole('button', { name: new RegExp(`^Banish ${name},`) });
}

function bringBackButton(name: string): HTMLElement {
  return screen.getByRole('button', { name: new RegExp(`^Bring back ${name},`) });
}

function rowOf(name: string): HTMLElement {
  return screen.getByRole('row', { name: new RegExp(`^${name}\\b`) });
}

function buttonNames(): string[] {
  return screen
    .queryAllByRole('button', { name: /^(Banish|Bring back) / })
    .map((button) => button.getAttribute('aria-label') ?? '')
    .sort();
}

describe('LightsOnTable structure', () => {
  it('Req 13.3, 13.4, 15.8: is a real table with a caption and five column headers with scope', () => {
    render(<Harness />);
    const table = screen.getByRole('table');
    expect(table.querySelector('caption')?.textContent).toMatch(/USD/);
    const headers = within(table).getAllByRole('columnheader');
    expect(headers.map((header) => header.textContent)).toEqual([
      'Tombstone',
      'Months seen',
      'Total spent',
      'Ghost',
      'Action',
    ]);
    for (const header of headers) expect(header).toHaveAttribute('scope', 'col');
  });

  it('Req 13.3, 13.10: shows one row for every tombstone with name, months seen and total', () => {
    render(<Harness />);
    const view = CSV_STATE.views[0];
    const body = screen.getAllByRole('rowgroup')[1];
    expect(within(body as HTMLElement).getAllByRole('row')).toHaveLength(
      view?.tombstones.length ?? -1,
    );
    for (const stone of view?.tombstones ?? []) {
      const row = rowOf(stone.name);
      const months = `${String(stone.monthsSeen)} ${stone.monthsSeen === 1 ? 'month' : 'months'}`;
      expect(within(row).getByRole('cell', { name: months })).toBeInTheDocument();
      expect(
        within(row).getByRole('cell', {
          name: `${formatMoney({ minor: stone.total, currency: 'USD' })} USD`,
        }),
      ).toBeInTheDocument();
    }
  });

  it('Req 13.3: shows all tombstones with no limit of 12', () => {
    render(<Harness start={MANY_STATE} />);
    expect(MANY_STATE.views[0]?.tombstones).toHaveLength(15);
    const body = screen.getAllByRole('rowgroup')[1];
    expect(within(body as HTMLElement).getAllByRole('row')).toHaveLength(15);
    expect(screen.queryByText(/more tombstones/)).toBeNull();
  });

  it('Req 13.5, 13.6: the Ghost cell reads "Yes, X CODE a month" or "No", and only Ghost rows have a button', () => {
    render(<Harness />);
    const spectral = rowOf('Spectral Streaming');
    expect(within(spectral).getByRole('cell', { name: 'Yes, 15.99 USD a month' })).toBeVisible();
    expect(within(spectral).getByRole('button')).toHaveAccessibleName(
      'Banish Spectral Streaming, saves 191.88 USD a year',
    );
    const cafe = rowOf('Crypt Cafe');
    const cells = within(cafe).getAllByRole('cell');
    expect(cells[2]?.textContent).toBe('No');
    expect(cells[3]?.textContent).toBe('');
    expect(within(cafe).queryByRole('button')).toBeNull();
  });
});

describe('LightsOnTable texts and actions', () => {
  it('Req 13.7, 10.13, 12.5: shows the budget input, fog, Soul Score and savings with the same texts', () => {
    render(<Harness />);
    expect(screen.getByRole('textbox', { name: 'Monthly budget (USD)' })).toBeInTheDocument();
    expect(screen.getByText(/^Fog \d+% of budget$/)).toBeInTheDocument();
    expect(screen.getByText(/^Soul Score \d+$/)).toBeInTheDocument();
    expect(screen.getByText('Ghosts haunting you: 3')).toBeInTheDocument();
    expect(screen.getByText('Saved per year: 0.00 USD')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByText(/^Soul Score: \d+$/)).toHaveAttribute('aria-live', 'polite');
  });

  it('Req 12.2, 12.4, 12.5, 12.6, 13.5, 15.3: Banish and Bring back work by keyboard and update the texts', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const scoreBefore = screen.getByText(/^Soul Score: \d+$/).textContent;

    await tabTo(user, banishButton('Spectral Streaming'));
    await user.keyboard('{Enter}');
    expect(screen.getByText('Saved per year: 191.88 USD')).toBeInTheDocument();
    expect(screen.getByText(/^Soul Score: \d+$/).textContent).not.toBe(scoreBefore);
    expect(document.activeElement).toBe(bringBackButton('Spectral Streaming'));
    expect(bringBackButton('Spectral Streaming')).toHaveTextContent(/^Bring back/);
    // Req 13.5: the Ghost cell still names the amount while the Ghost is banished.
    expect(
      within(rowOf('Spectral Streaming')).getByRole('cell', { name: 'Yes, 15.99 USD a month' }),
    ).toBeVisible();

    await user.keyboard(' ');
    expect(screen.getByText('Saved per year: 0.00 USD')).toBeInTheDocument();
    expect(screen.getByText(/^Soul Score: \d+$/).textContent).toBe(scoreBefore);
    expect(document.activeElement).toBe(banishButton('Spectral Streaming'));
  });

  it('Req 12.2, 12.5: banishing all three Ghosts gives the sum times 12 and Soul Score 100', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(banishButton('Spectral Streaming'));
    await user.click(banishButton('Gloom Gym'));
    await user.click(banishButton('Moonlight Cloud Storage'));
    expect(screen.getByText('Saved per year: 575.76 USD')).toBeInTheDocument();
    expect(screen.getByText('Soul Score: 100')).toBeInTheDocument();
    expect(screen.getByText('Soul Score 100')).toBeInTheDocument();
  });

  it('Req 15.3: every control is reachable with the Tab key alone', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await tabTo(user, screen.getByRole('textbox', { name: 'Monthly budget (USD)' }));
    for (const name of ['Spectral Streaming', 'Gloom Gym', 'Moonlight Cloud Storage']) {
      await tabTo(user, banishButton(name));
    }
  });
});

describe('LightsOnTable and GraveyardView show the same data', () => {
  it('Req 13.10: the Ghosts with buttons are the same set, and every tombstone appears, for the sample', () => {
    const { unmount } = render(<GraveyardView state={CSV_STATE} dispatch={() => undefined} />);
    const graveyardButtons = buttonNames();
    expect(graveyardButtons).toHaveLength(3);
    unmount();

    render(<LightsOnTable state={CSV_STATE} dispatch={() => undefined} />);
    expect(buttonNames()).toEqual(graveyardButtons);
    for (const stone of CSV_STATE.views[0]?.tombstones ?? []) {
      expect(screen.getByRole('rowheader', { name: stone.name })).toBeInTheDocument();
    }
  });

  it('Req 13.2: GraveyardView shows the table instead of the SVG when Lights-On is on', () => {
    const lit = appStateReducer(CSV_STATE, { type: 'toggle-lights-on' });
    const { container } = render(<GraveyardView state={lit} dispatch={() => undefined} />);
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeNull();
  });
});

describe('LightsOnTable style sheet', () => {
  // Req 13.8, 15.4, 15.8: read as text, because jsdom does not apply CSS.
  const css = readFileSync('src/ui/graveyard/LightsOnTable.css', 'utf8');

  it('Req 13.8, 15.8: uses only --surface-bg and --surface-text and no hard-coded colour', () => {
    const vars = Array.from(css.matchAll(/var\((--[a-z-]+)\)/g)).map((match) => match[1]);
    expect(vars.length).toBeGreaterThan(0);
    for (const name of vars) expect(['--surface-bg', '--surface-text']).toContain(name);
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/\b(rgb|rgba|hsl|hsla)\(/);
  });

  it('Req 15.4: does not remove the outline and loads nothing external', () => {
    expect(css).not.toMatch(/outline\s*:\s*(none|0)/);
    expect(css).not.toMatch(/url\(|@import|@font-face|https?:/);
  });
});
