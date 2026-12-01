import { useReducer } from 'react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { appStateReducer, initialState } from '../state/app-state';
import type { Action, AppState } from '../state/app-state';
import { GraveyardView } from './GraveyardView';

afterEach(cleanup);

type User = ReturnType<typeof userEvent.setup>;

function seanceFrom(action: Action): AppState {
  return appStateReducer(initialState(), action);
}

const CSV_STATE = seanceFrom({ type: 'load-sample', sample: 'csv' });

// 15 distinct merchants with distinct totals, so the cap of 12 applies and the order is fixed.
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
  return <GraveyardView state={state} dispatch={dispatch} />;
}

// Walks the tab order until the element has focus; fails the test if it never does.
async function tabTo(user: User, element: HTMLElement): Promise<void> {
  for (let step = 0; step < 60; step += 1) {
    if (document.activeElement === element) return;
    await user.tab();
  }
  expect(document.activeElement).toBe(element);
}

function svgOf(container: HTMLElement): SVGSVGElement {
  const svg = container.querySelector('svg');
  if (svg === null) throw new Error('no svg');
  return svg;
}

function banishButton(name: string): HTMLElement {
  return screen.getByRole('button', { name: new RegExp(`^Banish ${name},`) });
}

function bringBackButton(name: string): HTMLElement {
  return screen.getByRole('button', { name: new RegExp(`^Bring back ${name},`) });
}

describe('GraveyardView SVG', () => {
  it('Req 10.1, 10.14, 15.1: draws one inline SVG with role img, aria-label, title and desc', () => {
    const { container } = render(<Harness />);
    const svg = svgOf(container);
    const view = CSV_STATE.views[0];
    expect(svg).toHaveAttribute('role', 'img');
    expect(svg).toHaveAttribute(
      'aria-label',
      expect.stringMatching(
        new RegExp(`${String(view?.tombstones.length)} tombstones, 3 ghosts, fog \\d+% of budget`),
      ),
    );
    expect(svg.querySelector('title')?.textContent).toBe(svg.getAttribute('aria-label'));
    expect(svg.querySelector('desc')?.textContent).toMatch(/Taller means more spent/);
  });

  it('Req 10.2: draws at most 12 tombstones and says how many are left for Lights-On mode', () => {
    const { container } = render(<Harness start={MANY_STATE} />);
    expect(MANY_STATE.views[0]?.tombstones).toHaveLength(15);
    expect(container.querySelectorAll('.graveyard__tombstone')).toHaveLength(12);
    expect(screen.getByText('and 3 more tombstones in Lights-On mode')).toBeInTheDocument();
    // The largest totals are drawn: the smallest three are not.
    expect(screen.queryByLabelText(/^Alpha,/)).toBeNull();
    expect(screen.getByLabelText(/^Oscar,/)).toBeInTheDocument();
  });

  it('Req 10.2: shows no "more tombstones" text when 12 or fewer are drawn', () => {
    render(<Harness />);
    expect(screen.queryByText(/more tombstones/)).toBeNull();
  });

  it('Req 10.6, 10.3, 10.4: the largest tombstone is the tallest and every height is in range', () => {
    const { container } = render(<Harness />);
    const heights = Array.from(container.querySelectorAll('.graveyard__stone')).map((stone) =>
      Number(stone.getAttribute('data-size')),
    );
    expect(heights.length).toBeGreaterThan(1);
    // Tombstones come ordered by total, so the heights never grow along the list.
    expect(heights[0]).toBe(160);
    for (const [index, height] of heights.entries()) {
      expect(Number.isInteger(height)).toBe(true);
      expect(height).toBeGreaterThanOrEqual(48);
      expect(height).toBeLessThanOrEqual(160);
      if (index > 0) expect(height).toBeLessThanOrEqual(heights[index - 1] ?? 0);
    }
  });

  it('Req 10.7, 15.1, 15.2: every tombstone has tabindex 0, an accessible name and an epitaph', () => {
    const { container } = render(<Harness />);
    const view = CSV_STATE.views[0];
    const groups = container.querySelectorAll('.graveyard__tombstone');
    expect(groups).toHaveLength(view?.tombstones.length ?? -1);
    for (const stone of view?.tombstones ?? []) {
      const seen = `seen ${String(stone.monthsSeen)} ${stone.monthsSeen === 1 ? 'month' : 'months'}`;
      const group = screen.getByLabelText(
        new RegExp(`^${stone.name}, ${seen}, [\\d.]+ USD spent, `),
      );
      expect(group).toHaveAttribute('tabindex', '0');
      expect(group.textContent).toContain(seen);
    }
    const ghostly = screen.getByLabelText(/^Spectral Streaming, .*haunted by a ghost$/);
    expect(ghostly.textContent).toContain('Spectral Streaming');
    expect(screen.getByLabelText(/^Crypt Cafe, .*no ghost$/)).toBeInTheDocument();
  });

  it('Req 10.7: cuts a name of more than 18 characters to 17 plus an ellipsis in the SVG text only', () => {
    const { container } = render(<Harness />);
    const texts = Array.from(container.querySelectorAll('text')).map((node) => node.textContent);
    expect(texts).toContain('Moonlight Cloud S…');
    expect(texts).not.toContain('Moonlight Cloud Storage');
    // The full name stays available in the accessible name.
    expect(screen.getByLabelText(/^Moonlight Cloud Storage, seen/)).toBeInTheDocument();
  });

  it('Req 10.8, 15.1, 15.12: draws one named ghost per unbanished Ghost, and none once banished', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    expect(container.querySelectorAll('.graveyard__ghost')).toHaveLength(3);
    expect(
      screen.getByLabelText(/^Ghost haunting Gloom Gym: 29\.00 USD a month, seen/),
    ).toBeInTheDocument();
    await user.click(banishButton('Gloom Gym'));
    expect(container.querySelectorAll('.graveyard__ghost')).toHaveLength(2);
    // Req 10.9: the banished ghost is gone from the drawing.
    expect(screen.queryByLabelText(/^Ghost haunting Gloom Gym/)).toBeNull();
    // Req 15.12: the state is also in text, not only in the drawing.
    expect(screen.getByText('Banished')).toBeInTheDocument();
    expect(screen.getByText('Ghosts haunting you: 2')).toBeInTheDocument();
  });

  it('Req 10.10, 10.13, 15.12: fog is 0 opacity at Fog 0 and at least 0.6 at Fog 100, and the level is text', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    const budget = screen.getByRole('textbox', { name: 'Monthly budget (USD)' });
    const fogRect = (): Element => {
      const rect = container.querySelector('.graveyard__fog');
      if (rect === null) throw new Error('no fog layer');
      return rect;
    };
    await user.clear(budget);
    await user.type(budget, '99999999');
    expect(screen.getByText('Fog 0% of budget')).toBeInTheDocument();
    expect(Number(fogRect().getAttribute('fill-opacity'))).toBe(0);
    await user.clear(budget);
    await user.type(budget, '0.01');
    expect(screen.getByText('Fog 100% of budget')).toBeInTheDocument();
    expect(Number(fogRect().getAttribute('fill-opacity'))).toBeGreaterThanOrEqual(0.6);
    expect(svgOf(container)).toHaveAttribute(
      'aria-label',
      expect.stringContaining('fog 100% of budget'),
    );
  });

  it('Req 10.10: the fog layer comes before the stones and epitaphs in the drawing', () => {
    const { container } = render(<Harness />);
    const nodes = Array.from(
      svgOf(container).querySelectorAll('.graveyard__fog, .graveyard__epitaph'),
    );
    expect(nodes[0]?.classList.contains('graveyard__fog')).toBe(true);
    expect(nodes.length).toBeGreaterThan(1);
  });

  it('Req 10.11, 10.12: shows the budget input and its alert message for bad text', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(screen.getByRole('textbox', { name: 'Monthly budget (USD)' }), 'x');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'That budget is not a positive amount. Type a number like 500 or 500.00.',
    );
  });

  it('Req 10.13, 10.17: the text summary has counts, fog, Soul Score and the savings with the code', () => {
    render(<Harness />);
    const view = CSV_STATE.views[0];
    expect(screen.getByText(`Tombstones: ${String(view?.tombstones.length)}`)).toBeInTheDocument();
    expect(screen.getByText('Ghosts haunting you: 3')).toBeInTheDocument();
    expect(screen.getByText(/^Fog \d+% of budget$/)).toBeInTheDocument();
    expect(screen.getByText(/^Soul Score \d+$/)).toBeInTheDocument();
    expect(screen.getByText('Saved per year: 0.00 USD')).toBeInTheDocument();
  });
});

describe('GraveyardView Banish and Bring back', () => {
  it('Req 12.1, 12.7, 12.8: lists one Banish button per Ghost with the yearly savings in text and name', () => {
    render(<Harness />);
    const button = banishButton('Spectral Streaming');
    expect(button).toHaveAccessibleName('Banish Spectral Streaming, saves 191.88 USD a year');
    expect(button).toHaveTextContent('Banish saves 191.88 USD a year');
    expect(banishButton('Gloom Gym')).toHaveTextContent('saves 348.00 USD a year');
    expect(banishButton('Moonlight Cloud Storage')).toHaveTextContent('saves 35.88 USD a year');
  });

  it('Req 12.2, 12.4, 12.5, 12.6, 15.3: Banish and Bring back work by keyboard and keep focus on the same Ghost', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const scoreBefore = screen.getByText(/^Soul Score: \d+$/).textContent;

    await tabTo(user, banishButton('Spectral Streaming'));
    await user.keyboard('{Enter}');
    expect(screen.getByText('Saved per year: 191.88 USD')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByText(/^Soul Score: \d+$/).textContent).not.toBe(scoreBefore);
    expect(screen.getByText(/^Soul Score: \d+$/)).toHaveAttribute('aria-live', 'polite');
    expect(document.activeElement).toBe(bringBackButton('Spectral Streaming'));
    expect(screen.queryByRole('button', { name: /^Banish Spectral Streaming/ })).toBeNull();

    // Req 12.3: the replacing button shows "Bring back".
    expect(bringBackButton('Spectral Streaming')).toHaveTextContent(/^Bring back/);

    await user.keyboard(' ');
    expect(screen.getByText('Saved per year: 0.00 USD')).toBeInTheDocument();
    expect(screen.getByText(/^Soul Score: \d+$/).textContent).toBe(scoreBefore);
    expect(document.activeElement).toBe(banishButton('Spectral Streaming'));
  });

  it('Req 12.2, 12.5, 12.8: banishing all three Ghosts shows the sum times 12 and Soul Score 100', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(banishButton('Spectral Streaming'));
    await user.click(banishButton('Gloom Gym'));
    await user.click(banishButton('Moonlight Cloud Storage'));
    expect(screen.getByText('Saved per year: 575.76 USD')).toBeInTheDocument();
    expect(screen.getByText('Soul Score: 100')).toBeInTheDocument();
    expect(screen.getByText('Soul Score 100')).toBeInTheDocument();
    expect(screen.getByText('Ghosts haunting you: 0')).toBeInTheDocument();
  });

  it('Req 10.1, 12.1: shows a calm message and no Banish button when there is no Ghost', () => {
    const quiet = seanceFrom({
      type: 'summon',
      text: 'Date,Description,Amount\n2026-01-03,Crypt Cafe,-5.00\n2026-01-09,Raven Rides,-7.00',
    });
    render(<Harness start={quiet} />);
    expect(screen.queryByRole('button', { name: /^Banish/ })).toBeNull();
    expect(screen.getByText(/No ghosts haunt this graveyard\. Tap Start over/)).toBeInTheDocument();
  });
});
