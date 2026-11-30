import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LandingScreen } from '../LandingScreen';

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('data-theme');
});

const SAMPLE = 'Try with haunted sample data';
const PASTE = 'Paste my own transactions';

function backdrop(container: HTMLElement): Element | null {
  return container.querySelector('svg.landing__backdrop');
}

// Landing redesign: the full-screen hero, its buttons, the compact header and the scene.
describe('03-atmosphere Landing hero', () => {
  it('Req 14.1, 14.2, 10.2: greets the visitor and keeps the Module 0 heading, tagline and toggle', () => {
    render(<LandingScreen onTrySample={() => undefined} onPasteOwn={() => undefined} />);
    expect(screen.getByText('Open after dark')).toBeInTheDocument();
    expect(screen.getByText('Where your spending comes back to haunt you')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Ledger Mortis' })).toBeInTheDocument();
    expect(
      screen.getByText('Paste your transactions. Summon the ghosts of your money.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Banish the ones haunting you.')).toBeInTheDocument();
  });

  it('Req 14.1, 14.2: keeps the Lights-On toggle first in the Tab order, then the two hero buttons', async () => {
    const user = userEvent.setup();
    render(<LandingScreen onTrySample={() => undefined} onPasteOwn={() => undefined} />);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Lights-On mode' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: SAMPLE })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: PASTE })).toHaveFocus();
  });

  it('Req 14.3, 14.4: calls the sample and paste handlers from the mouse and the keyboard', async () => {
    const user = userEvent.setup();
    const onTrySample = vi.fn();
    const onPasteOwn = vi.fn();
    render(<LandingScreen onTrySample={onTrySample} onPasteOwn={onPasteOwn} />);
    await user.click(screen.getByRole('button', { name: SAMPLE }));
    expect(onTrySample).toHaveBeenCalledTimes(1);
    screen.getByRole('button', { name: PASTE }).focus();
    await user.keyboard('{Enter}');
    expect(onPasteOwn).toHaveBeenCalledTimes(1);
  });

  it('Req 14.6: the Promise_List holds the three promises', () => {
    render(<LandingScreen onTrySample={() => undefined} />);
    const items = screen.getAllByRole('listitem').map((item) => item.textContent);
    expect(items).toStrictEqual([
      'No login, no setup',
      'Nothing leaves your browser',
      'Same data, plain, in Lights-On mode',
    ]);
  });

  it('Req 14.5: the guide whisper names the button to tap next', () => {
    render(<LandingScreen onTrySample={() => undefined} onPasteOwn={() => undefined} />);
    expect(screen.getByText(/^Psst\. Tap Try with haunted sample data/)).toBeInTheDocument();
  });

  it('Req 14.1: shows no hero buttons when the page passes no handlers', () => {
    render(<LandingScreen />);
    expect(screen.queryByRole('button', { name: SAMPLE })).toBeNull();
    expect(screen.queryByRole('button', { name: PASTE })).toBeNull();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('Req 14.9: draws the scene as one aria-hidden svg with no text in it', () => {
    const { container } = render(<LandingScreen onTrySample={() => undefined} />);
    const svg = backdrop(container);
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg?.querySelectorAll('text, title, desc')).toHaveLength(0);
    expect(container.querySelectorAll('svg.landing__backdrop')).toHaveLength(1);
  });

  it('Req 14.22: removes the scene in Lights-On mode and brings it back after', async () => {
    const user = userEvent.setup();
    const { container } = render(<LandingScreen onTrySample={() => undefined} />);
    await user.click(screen.getByRole('button', { name: 'Lights-On mode' }));
    expect(backdrop(container)).toBeNull();
    expect(screen.getByRole('button', { name: SAMPLE })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Lights-On mode' }));
    expect(backdrop(container)).not.toBeNull();
  });

  it('Req 14.8, 10.1: the compact header keeps the heading, tagline and toggle but drops the scene and buttons', () => {
    const { container } = render(
      <LandingScreen compact onTrySample={() => undefined} onPasteOwn={() => undefined} />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Ledger Mortis' })).toBeInTheDocument();
    expect(
      screen.getByText('Paste your transactions. Summon the ghosts of your money.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lights-On mode' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: SAMPLE })).toBeNull();
    expect(backdrop(container)).toBeNull();
    expect(container.querySelector('main')).toHaveClass('landing--compact');
  });
});
