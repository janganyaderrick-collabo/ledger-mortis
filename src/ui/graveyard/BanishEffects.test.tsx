import { useReducer } from 'react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';
import { buildCertificateSvgText } from '../../core/analysis/certificate-text';
import { contrastRatio } from '../a11y/contrast';
import { GhostGuide } from '../guide/GhostGuide';
import { guideLine } from '../guide/guide-text';
import { LandingScreen } from '../LandingScreen';
import { appStateReducer, initialState } from '../state/app-state';
import { GraveyardView } from './GraveyardView';

// The Banish effects of spec 03 (dissolve copies, fade-in, instant numbers) and the rules of the
// two pages that no other file names: one dark theme, no status line on the gate, the realm header.
afterEach(() => {
  cleanup();
  window.location.hash = '';
  Reflect.deleteProperty(window, 'matchMedia');
});

const CSV_STATE = appStateReducer(initialState(), { type: 'load-sample', sample: 'csv' });

function Harness(): ReactElement {
  const [state, dispatch] = useReducer(appStateReducer, CSV_STATE);
  return <GraveyardView state={state} dispatch={dispatch} />;
}

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('expected a value');
  return value;
}

// jsdom has no AnimationEvent, so React listens for the prefixed name; fire both.
function endAnimation(element: Element): void {
  fireEvent.animationEnd(element);
  fireEvent(element, new Event('webkitAnimationEnd', { bubbles: true }));
}

const banish = (name: string): HTMLElement =>
  screen.getByRole('button', { name: new RegExp(`^Banish ${name},`) });
const bringBack = (name: string): HTMLElement =>
  screen.getByRole('button', { name: new RegExp(`^Bring back ${name},`) });

describe('03-atmosphere banish effects', () => {
  it('Req 6.4: a dissolve copy leaves when its own animation ends, not when a particle ends', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    await user.click(banish('Gloom Gym'));
    const copy = must(container.querySelector('.ghost-dissolve-copy'));
    endAnimation(must(copy.querySelector('.ghost-particle')));
    expect(container.querySelectorAll('.ghost-dissolve-copy')).toHaveLength(1);
    endAnimation(must(copy.querySelector('.ghost-dissolve')));
    expect(container.querySelectorAll('.ghost-dissolve-copy')).toHaveLength(0);
  });

  it('Req 6.5: at most 3 dissolve copies play at once, also after a fourth banish', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    await user.click(banish('Gloom Gym'));
    await user.click(banish('Spectral Streaming'));
    await user.click(banish('Moonlight Cloud Storage'));
    expect(container.querySelectorAll('.ghost-dissolve-copy')).toHaveLength(3);
    await user.click(bringBack('Gloom Gym'));
    await user.click(banish('Gloom Gym'));
    expect(container.querySelectorAll('.ghost-dissolve-copy')).toHaveLength(3);
  });

  it('Req 6.6: a ghost that is brought back fades in once, and the fade ends with its animation', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(banish('Gloom Gym'));
    await user.click(bringBack('Gloom Gym'));
    const ghost = screen.getByRole('img', { name: /^Ghost haunting Gloom Gym/ });
    expect(ghost).toHaveClass('ghost-fade-in');
    endAnimation(ghost);
    expect(screen.getByRole('img', { name: /^Ghost haunting Gloom Gym/ })).not.toHaveClass(
      'ghost-fade-in',
    );
  });

  it('Req 6.7, 10.8: Banish changes the saving at once, while the dissolve still plays, and the Module 2 controls keep their names', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    expect(screen.getByText('Saved per year: 0.00 USD')).toBeInTheDocument();
    await user.click(banish('Gloom Gym'));
    expect(container.querySelector('.ghost-dissolve-copy')).not.toBeNull();
    expect(screen.getByText('Saved per year: 348.00 USD')).toBeInTheDocument();
    expect(bringBack('Gloom Gym')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Monthly budget (USD)' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Banish / })).toHaveLength(2);
  });

  it('Req 4.14, 5.4: every roaming ghost carries one mist pocket inside its roam wrapper, and the bob is a wrapper of its own', () => {
    const { container } = render(<Harness />);
    const spirits = Array.from(container.querySelectorAll('div.graveyard-spirit'));
    expect(spirits).toHaveLength(3);
    for (const spirit of spirits) {
      const pockets = spirit.querySelectorAll('.graveyard__ghost ellipse.ghost-pocket');
      expect(pockets).toHaveLength(1);
      const pocket = must(pockets[0]);
      expect(pocket).toHaveAttribute('rx', '70');
      expect(pocket).toHaveAttribute('ry', '40');
      expect(pocket.getAttribute('fill')).toMatch(/^url\(#.+-pocket\)$/);
      const bob = must(pocket.closest('.graveyard__ghost'));
      const roam = must(bob.closest('.ghost-roam'));
      expect(roam).not.toBe(bob);
    }
  });

  it('Req 10.5: the backdrop ground reaches 2000 units past both sides of the view box', () => {
    const { container } = render(<Harness />);
    const scene = must(container.querySelector('svg.graveyard__svg'));
    const width = Number((scene.getAttribute('viewBox') ?? '').split(' ')[2]);
    const paths = Array.from(
      scene.querySelectorAll('path'),
      (path) => path.getAttribute('d') ?? '',
    );
    expect(
      paths.some((d) => d.startsWith('M-2000 ') && d.includes(`H${String(width + 2000)}`)),
    ).toBe(true);
  });
});

describe('03-atmosphere guide, pages and certificate', () => {
  it('Req 7.3: the guide keeps one status line with the exact Module 2 text for each state', () => {
    for (const [state, count] of [
      ['summon', 0],
      ['ghosts-found', 3],
      ['all-banished', 3],
    ] as const) {
      const { unmount } = render(<GhostGuide guideState={state} ghostCount={count} />);
      expect(screen.getAllByRole('status')).toHaveLength(1);
      expect(screen.getByRole('status')).toHaveTextContent(guideLine(state, count));
      unmount();
    }
  });

  it('Req 7.7: the guide line is bone on fog, a pair of at least 4.5:1', () => {
    const { container } = render(<GhostGuide guideState="summon" ghostCount={0} />);
    const panel = must(container.querySelector<HTMLElement>('.ghost-guide'));
    expect(panel.style.color).toBe('var(--bone)');
    expect(panel.style.backgroundColor).toBe('var(--fog)');
    expect(contrastRatio('#E8E2D0', '#1B1B2E')).toBeGreaterThanOrEqual(4.5);
  });

  it('Req 1.1: the app has one dark theme and never sets data-theme', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(document.documentElement).not.toHaveAttribute('data-theme');
    await user.click(screen.getByRole('button', { name: 'Enter the realm of expenditure' }));
    expect(document.documentElement).not.toHaveAttribute('data-theme');
  });

  it('Req 14.5, 14.8, 10.2: the gate has no status line and shows the full hero; the realm shows its own header', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: 'Ledger Mortis' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Enter the realm of expenditure' }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'The Realm of Expenditure' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: 'Ledger Mortis' })).toBeNull();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('Req 14.5: the gate on its own renders no status line', () => {
    render(<LandingScreen />);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('Req 12.9: the Death Certificate holds no backdrop, mist, ghost art or sound', () => {
    const svg = buildCertificateSvgText({
      tombstoneCount: 6,
      ghostsFoundCount: 3,
      ghostsBanishedCount: 3,
      ghostShareBucket: '10% to 24%',
      fogBucket: 'thick',
      soulScore: 100,
    });
    expect(svg).not.toMatch(/feTurbulence|filter|mist|ghost-figure|graveyard|<audio|<image|url\(/i);
  });
});
