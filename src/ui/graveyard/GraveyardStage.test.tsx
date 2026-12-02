import { useReducer } from 'react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { appStateReducer, initialState } from '../state/app-state';
import type { AppState } from '../state/app-state';
import { GraveyardView } from './GraveyardView';
import { FIRST_RISE_SECONDS, GHOST_BOX_HEIGHT, GHOST_BOX_WIDTH } from './scene-geometry';

// Owner revision 6: the haunted graveyard. The Scene is a stage of layers, the Ghosts are layers
// of their own that rise from their graves, the moon bleeds over budget, and the Exorcism is a
// row of coffins with one Banish button each beside a soul lantern.

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(window, 'matchMedia');
});

const CSV_STATE = appStateReducer(initialState(), { type: 'load-sample', sample: 'csv' });

function Harness({ start = CSV_STATE }: { readonly start?: AppState }): ReactElement {
  const [state, dispatch] = useReducer(appStateReducer, start);
  return <GraveyardView state={state} dispatch={dispatch} />;
}

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('expected a value');
  return value;
}

function mockReducedMotion(matches: boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: matches && query.includes('reduced-motion'),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
  });
}

async function setBudget(text: string): Promise<void> {
  const user = userEvent.setup();
  const box = screen.getByRole('textbox', { name: 'Monthly budget (USD)' });
  await user.clear(box);
  await user.type(box, text);
}

function percentOf(value: string): number {
  return Number(value.replace('%', ''));
}

// The Scene is heavy to render in jsdom, and typing a budget renders it once per key.
describe('03-atmosphere haunted graveyard stage', { timeout: 20000 }, () => {
  it('Req 20.2, 11.2: the stage keeps the aspect of the view box and stacks the Scene, the stones and the Ghosts as layers', () => {
    const { container } = render(<Harness />);
    const stage = must(container.querySelector<HTMLElement>('.graveyard__stage'));
    const scene = must(stage.querySelector('svg.graveyard__svg'));
    const [, , width, height] = (scene.getAttribute('viewBox') ?? '').split(' ').map(Number);
    expect(stage.style.aspectRatio.replace(/\s/g, '')).toBe(`${String(width)}/${String(height)}`);
    const stones = must(stage.querySelector('svg.graveyard__stones'));
    expect(stones.getAttribute('viewBox')).toBe(scene.getAttribute('viewBox'));
    expect(stones.querySelectorAll('.graveyard__tombstone').length).toBeGreaterThan(0);
    // The stones svg is a named group, never an unnamed image around the stones.
    expect(stones).toHaveAttribute('role', 'group');
    expect(stones).toHaveAttribute('aria-label', 'Tombstones');
    // The Scene svg holds the backdrop and the fog only: no stone, no Ghost, nothing that moves.
    expect(scene.querySelectorAll('.graveyard__tombstone, .graveyard__ghost')).toHaveLength(0);
    expect(scene.querySelectorAll('[data-motion]')).toHaveLength(0);
  });

  it('Req 12.2: the graveyard stage holds at most 100 animated elements', () => {
    const { container } = render(<Harness />);
    const stage = must(container.querySelector('.graveyard__stage'));
    const moving = stage.querySelectorAll('[data-motion]').length;
    expect(moving).toBeGreaterThan(0);
    expect(moving).toBeLessThanOrEqual(100);
  });

  it('Req 20.4, 5.1: every Ghost is an HTML layer with its Module 2 role and name, placed in percent over its own box', () => {
    const { container } = render(<Harness />);
    const spirits = Array.from(container.querySelectorAll<HTMLElement>('div.graveyard-spirit'));
    expect(spirits).toHaveLength(3);
    for (const spirit of spirits) {
      expect(spirit).toHaveAttribute('role', 'img');
      expect(spirit.getAttribute('aria-label')).toMatch(
        /^Ghost haunting .+ a month, seen \d+ months?$/,
      );
      expect(spirit.querySelectorAll('.graveyard__ghost')).toHaveLength(1);
      // 160 by 170 units of a 720 wide and 440 tall Scene.
      expect(percentOf(spirit.style.width)).toBeCloseTo((GHOST_BOX_WIDTH * 100) / 720, 1);
      expect(percentOf(spirit.style.height)).toBeCloseTo((GHOST_BOX_HEIGHT * 100) / 440, 1);
      expect(spirit.closest('svg')).toBeNull();
    }
    expect(screen.getAllByRole('img', { name: /^Ghost haunting / })).toHaveLength(3);
  });

  it('Req 20.4, 5.6, 5.9: the roam distance and lift reach the CSS in percent of the Ghost layer', () => {
    const { container } = render(<Harness />);
    const roams = Array.from(
      container.querySelectorAll<HTMLElement>('.ghost-roam[data-motion="roam"]'),
    );
    expect(roams.length).toBeGreaterThan(0);
    for (const roam of roams) {
      expect(roam.style.getPropertyValue('--roam-distance')).toMatch(/^-?\d+(\.\d)?%$/);
      expect(roam.style.getPropertyValue('--roam-lift')).toMatch(/^-\d+(\.\d)?%$/);
      expect(roam.style.getPropertyValue('--roam-period')).toMatch(/^1[2-5]s$/);
    }
  });

  it('Req 20.5: the Ghosts rise from their graves one after another, once, after the stage appears', () => {
    const { container } = render(<Harness />);
    const rises = Array.from(container.querySelectorAll<HTMLElement>('.ghost-rise'));
    expect(rises).toHaveLength(3);
    const delays = rises.map((rise) =>
      Number.parseFloat(rise.style.getPropertyValue('--rise-delay')),
    );
    expect(Math.min(...delays)).toBe(FIRST_RISE_SECONDS);
    expect(new Set(delays).size).toBe(3);
    for (const rise of rises) expect(rise).toHaveAttribute('data-motion', 'rise');
  });

  it('Req 20.6: the moon bleeds while this month is over budget, and the legend says so in words', async () => {
    const { container } = render(<Harness />);
    const stage = (): Element => must(container.querySelector('.graveyard__stage'));
    await setBudget('0.01');
    expect(stage()).toHaveClass('graveyard__stage--blood');
    expect(
      screen.getByText('It bleeds: this month spent more than your budget.'),
    ).toBeInTheDocument();
    await setBudget('99999999');
    expect(stage()).not.toHaveClass('graveyard__stage--blood');
    expect(
      screen.getByText('It stays pale while this month is within budget.'),
    ).toBeInTheDocument();
    expect(must(container.querySelector('svg.graveyard__svg desc')).textContent).toMatch(
      /moon turns red when this month is over budget/,
    );
  });

  it('Req 20.8: only a haunted grave leaks the cold grave light, inside its labelled group', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    const haunted = screen.getByLabelText(/^Gloom Gym, .*haunted by a ghost$/);
    expect(haunted.querySelectorAll('.graveyard__grave-glow')).toHaveLength(1);
    expect(must(haunted.querySelector('.graveyard__grave-glow'))).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    const quiet = screen.getByLabelText(/^Crypt Cafe, .*no ghost$/);
    expect(quiet.querySelectorAll('.graveyard__grave-glow')).toHaveLength(0);
    expect(container.querySelectorAll('.graveyard__grave-glow')).toHaveLength(3);
    await user.click(screen.getByRole('button', { name: /^Banish Gloom Gym,/ }));
    expect(container.querySelectorAll('.graveyard__grave-glow')).toHaveLength(2);
  });

  it('Req 20.9: eyes open in the trees and the vignette closes in, all aria-hidden decoration', () => {
    const { container } = render(<Harness />);
    const eyes = Array.from(container.querySelectorAll<HTMLElement>('.graveyard-eyes'));
    expect(eyes).toHaveLength(2);
    for (const pair of eyes) {
      expect(pair.closest('[aria-hidden="true"]')).not.toBeNull();
      expect(pair.querySelectorAll('.graveyard-eyes__eye')).toHaveLength(2);
      expect(Number.parseFloat(pair.style.getPropertyValue('--eyes-blink'))).toBeGreaterThanOrEqual(
        3,
      );
    }
    expect(must(container.querySelector('.graveyard-vignette'))).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  it('Req 5.10: with more than 8 Ghosts only the first 8 roam; the others stay home with their bob', () => {
    const names = ['Ash', 'Bone', 'Crow', 'Dusk', 'Elm', 'Fang', 'Grim', 'Hex', 'Iron', 'Jinx'];
    const text = [
      'Date,Description,Amount',
      ...['01', '02', '03'].flatMap((month) =>
        names.map(
          (name, index) =>
            `2026-${month}-0${String((index % 9) + 1)},${name} Club,-${String(10 + index)}.00`,
        ),
      ),
    ].join('\n');
    const state = appStateReducer(initialState(), { type: 'summon', text });
    const { container } = render(<Harness start={state} />);
    expect(screen.getByText('Ghosts haunting you: 10')).toBeInTheDocument();
    expect(container.querySelectorAll('div.graveyard-spirit')).toHaveLength(10);
    expect(container.querySelectorAll('.ghost-roam[data-motion="roam"]')).toHaveLength(8);
    expect(container.querySelectorAll('.graveyard__ghost[data-motion="bob"]')).toHaveLength(10);
    expect(container.querySelectorAll('.ghost-sway')).toHaveLength(8);
  });

  it('Req 6.9: under reduced motion a banished Ghost disappears at once, with no dissolve copy', async () => {
    mockReducedMotion(true);
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    await user.click(screen.getByRole('button', { name: /^Banish Gloom Gym,/ }));
    expect(container.querySelectorAll('div.graveyard-spirit')).toHaveLength(2);
    expect(container.querySelectorAll('.ghost-dissolve-copy')).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: /^Bring back Gloom Gym,/ }));
    expect(container.querySelectorAll('.ghost-fade-in')).toHaveLength(0);
  });

  it('Req 6.1, 6.3: without reduced motion a banished Ghost leaves an aria-hidden dissolve copy with 6 particles', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    await user.click(screen.getByRole('button', { name: /^Banish Gloom Gym,/ }));
    const copy = must(container.querySelector('.ghost-dissolve-copy'));
    expect(copy).toHaveAttribute('aria-hidden', 'true');
    expect(copy.querySelectorAll('.ghost-particle')).toHaveLength(6);
    expect(copy.closest('svg')).toBeNull();
  });

  it('Req 20.3, 11.4: under reduced motion nothing on the stage carries data-motion and no Ghost rises', () => {
    mockReducedMotion(true);
    const { container } = render(<Harness />);
    expect(container.querySelectorAll('.graveyard__stage [data-motion]')).toHaveLength(0);
    expect(container.querySelectorAll('.ghost-rise')).toHaveLength(0);
    expect(container.querySelectorAll('div.graveyard-spirit')).toHaveLength(3);
  });
});

describe('03-atmosphere graveyard workflow', { timeout: 20000 }, () => {
  it('Req 20.1: the steps of the ritual show Banish as the step to do now until every ghost is banished', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const rite = screen.getByRole('list', { name: 'The ritual' });
    const steps = within(rite).getAllByRole('listitem');
    expect(steps.map((step) => step.textContent)).toEqual([
      '1Summoned',
      '2Read the graves',
      '3Banish the ghosts',
    ]);
    expect(steps[2]).toHaveAttribute('aria-current', 'step');
    for (const button of screen.getAllByRole('button', { name: /^Banish / })) {
      await user.click(button);
    }
    for (const step of within(rite).getAllByRole('listitem')) {
      expect(step).not.toHaveAttribute('aria-current');
    }
  });

  it('Req 20.10: the legend names every visual and the money it stands for', () => {
    render(<Harness />);
    const legend = screen.getByLabelText('How to read the graveyard');
    expect(legend.tagName.toLowerCase()).toBe('dl');
    const terms = Array.from(must(legend).querySelectorAll('dt'), (term) => term.textContent);
    expect(terms).toEqual(['Tombstone', 'Ghost', 'Fog', 'Moon']);
    expect(screen.getByText(/the taller the stone, the more you spent/i)).toBeInTheDocument();
    expect(screen.getByText(/came back three months or more/)).toBeInTheDocument();
    expect(
      screen.getByText(/^How much of this month's budget is gone\. Tonight: \d+%\.$/),
    ).toBeInTheDocument();
    for (const icon of Array.from(must(legend).querySelectorAll('svg'))) {
      expect(icon).toHaveAttribute('aria-hidden', 'true');
    }
  });

  it('Req 20.11, 12.1, 12.3: one coffin card per Ghost with a hidden portrait, its monthly cost and one Banish button', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const cards = within(screen.getByRole('list', { name: 'Ghosts' })).getAllByRole('listitem');
    expect(cards).toHaveLength(3);
    for (const card of cards) {
      expect(card).toHaveClass('ghost-card');
      expect(must(card.querySelector('.ghost-card__portrait'))).toHaveAttribute(
        'aria-hidden',
        'true',
      );
      expect(within(card).getAllByRole('button')).toHaveLength(1);
      expect(card.textContent).toMatch(/[\d.]+ USD a month/);
    }
    const gym = must(cards.find((card) => card.textContent?.includes('Gloom Gym')));
    expect(gym.textContent).toContain('29.00 USD a month');
    expect(within(gym).getByText('Haunting')).toBeInTheDocument();
    await user.click(within(gym).getByRole('button', { name: /^Banish Gloom Gym,/ }));
    expect(gym).toHaveClass('ghost-card--banished');
    expect(within(gym).getByText('Banished')).toBeInTheDocument();
    expect(within(gym).getByRole('button', { name: /^Bring back Gloom Gym,/ })).toHaveFocus();
  });

  it('Req 20.12: the soul lantern fills with the Soul Score, and the score and savings stay live text', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    const lantern = (): HTMLElement => must(container.querySelector<HTMLElement>('.soul-lantern'));
    expect(lantern()).toHaveAttribute('aria-hidden', 'true');
    const score = Number(/\d+/.exec(screen.getByText(/^Soul Score: \d+$/).textContent ?? '')?.[0]);
    expect(Number(lantern().style.getPropertyValue('--soul'))).toBe(score / 100);
    for (const button of screen.getAllByRole('button', { name: /^Banish / })) {
      await user.click(button);
    }
    expect(screen.getByText('Soul Score: 100')).toHaveAttribute('aria-live', 'polite');
    expect(lantern().style.getPropertyValue('--soul')).toBe('1');
    expect(screen.getByText('Saved per year: 575.76 USD')).toHaveAttribute('aria-live', 'polite');
  });
});
