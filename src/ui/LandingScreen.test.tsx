import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LandingScreen } from './LandingScreen';

afterEach(cleanup);

const ENTER = 'Enter the realm of expenditure';

// Feature: 00-foundation, Task 6.3, amended by the 03-atmosphere landing redesign: the landing
// screen shows the name and one entrance button; the Lights-On toggle and the tagline are gone.
describe('03-atmosphere LandingScreen', () => {
  it('Req 14.1, 10.2 (00-foundation Req 9.1, 9.7): renders the heading and the eyebrow', () => {
    render(<LandingScreen />);
    expect(screen.getByRole('heading', { level: 1, name: 'Ledger Mortis' })).toBeInTheDocument();
    expect(screen.getByText('Your bank statement, haunted')).toBeInTheDocument();
  });

  it('Req 14.1, 14.3, 14.6: shows two controls, the entrance button first and then the sound control', () => {
    render(<LandingScreen onEnter={() => undefined} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(2);
    expect(buttons[0]).toHaveAccessibleName(ENTER);
    expect(buttons[0]).toHaveAttribute('type', 'button');
    expect(buttons[1]).toHaveAccessibleName('Mute the ghosts');
  });

  it('Req 14.1: shows only the sound control without onEnter', () => {
    render(<LandingScreen />);
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Mute the ghosts',
    ]);
  });

  it('Req 14.3: the entrance is the first stop of the Tab key and works with Enter and Space', async () => {
    const user = userEvent.setup();
    const onEnter = vi.fn();
    render(<LandingScreen onEnter={onEnter} />);
    await user.tab();
    expect(screen.getByRole('button', { name: ENTER })).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onEnter).toHaveBeenCalledTimes(2);
  });

  it('Req 14.2, 18.1: has no Lights-On toggle, no tagline and no theme attribute', () => {
    render(<LandingScreen onEnter={() => undefined} />);
    expect(screen.queryByRole('button', { name: /Lights-On/ })).toBeNull();
    expect(
      screen.queryByText('Paste your transactions. Summon the ghosts of your money.'),
    ).toBeNull();
    expect(document.documentElement).not.toHaveAttribute('data-theme');
  });

  it('Req 14.3: the bats of the entrance button are hidden from assistive technology', () => {
    render(<LandingScreen onEnter={() => undefined} />);
    const button = screen.getByRole('button', { name: ENTER });
    const bats = button.querySelectorAll('svg');
    expect(bats).toHaveLength(2);
    for (const bat of bats) expect(bat).toHaveAttribute('aria-hidden', 'true');
  });
});
