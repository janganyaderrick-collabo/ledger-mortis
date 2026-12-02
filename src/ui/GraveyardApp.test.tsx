import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { GUIDE_LINES, ghostsFoundMany } from './guide/guide-text';

type User = ReturnType<typeof userEvent.setup>;

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

const CSV_BUTTON = 'Try with haunted sample data (CSV)';
const SMS_BUTTON = 'Try with haunted sample data (Mobile-money SMS)';
const ENTER = 'Enter the realm of expenditure';

// Landing redesign: the workflow lives on the realm page, one click past the landing page.
async function enterRealm(user: User): Promise<void> {
  await user.click(screen.getByRole('button', { name: ENTER }));
}

function guideLine(): string {
  return screen.getByRole('status').textContent ?? '';
}

function banishButtons(): HTMLElement[] {
  return screen.queryAllByRole('button', { name: /^Banish / });
}

function bringBackButtons(): HTMLElement[] {
  return screen.queryAllByRole('button', { name: /^Bring back / });
}

function liveText(prefix: string): string {
  const found = screen.getAllByText(new RegExp(`^${prefix}`));
  return found[0]?.textContent ?? '';
}

function saved(): string {
  return liveText('Saved per year: ');
}

function score(): string {
  return liveText('Soul Score: ');
}

// Tabs until the focused element's accessible label or text matches. Keyboard only.
async function tabTo(user: User, label: RegExp): Promise<HTMLElement> {
  for (let step = 0; step < 60; step += 1) {
    await user.tab();
    const active = document.activeElement;
    if (active instanceof HTMLElement) {
      const text = active.getAttribute('aria-label') ?? active.textContent;
      if (label.test(text)) return active;
    }
  }
  throw new Error(`Could not reach ${String(label)} with the Tab key`);
}

// The realm page is heavy to render in jsdom; under a full parallel run these flows need more
// than the default 5 seconds.
describe('02-graveyard GraveyardApp end to end', { timeout: 20000 }, () => {
  it('Req 9.3, 13.1, 15.11, 17.8: the landing page leads to the realm, which starts with the Summon import', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Ledger Mortis' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: CSV_BUTTON })).toBeNull();
    await enterRealm(user);
    expect(screen.getByRole('button', { name: CSV_BUTTON })).toBeInTheDocument();
    expect(screen.queryByText('The graveyard')).not.toBeInTheDocument();
    expect(guideLine()).toBe(GUIDE_LINES.summon);
    expect(document.documentElement).not.toHaveAttribute('data-theme');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getAllByRole('status')).toHaveLength(1);
  });
  it('Req 9.3, 11.7, 12.1, 12.5, 12.6, 12.7, 14.1, 14.2, 18.2 (03-atmosphere Req 18.2): CSV sample, banish, bring back, banish all, Start over', async () => {
    const user = userEvent.setup();
    render(<App />);
    await enterRealm(user);
    await user.click(screen.getByRole('button', { name: CSV_BUTTON }));

    expect(screen.getByText('The graveyard')).toBeInTheDocument();
    expect(screen.getByText('Ghosts haunting you: 3')).toBeInTheDocument();
    expect(banishButtons()).toHaveLength(3);
    expect(screen.getAllByRole('img', { name: /^Ghost haunting / })).toHaveLength(3);
    expect(guideLine()).toBe(ghostsFoundMany(3));
    expect(saved()).toBe('Saved per year: 0.00 USD');
    expect(screen.getByText(/^Soul Score \d+$/)).toBeInTheDocument();
    const startScore = score();
    expect(screen.queryByRole('button', { name: 'Download Death Certificate' })).toBeNull();

    // One ghost, with the keyboard.
    const first = banishButtons()[0];
    first?.focus();
    await user.keyboard('{Enter}');
    expect(bringBackButtons()).toHaveLength(1);
    expect(banishButtons()).toHaveLength(2);
    expect(saved()).not.toBe('Saved per year: 0.00 USD');
    expect(score()).not.toBe(startScore);
    expect(guideLine()).toBe(GUIDE_LINES.banished);
    expect(screen.getByRole('button', { name: /^Bring back / })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Download Death Certificate' })).toBeInTheDocument();
    const afterOne = saved();

    // Bring it back.
    await user.keyboard(' ');
    expect(bringBackButtons()).toHaveLength(0);
    expect(saved()).toBe('Saved per year: 0.00 USD');
    expect(score()).toBe(startScore);
    expect(guideLine()).toBe(ghostsFoundMany(3));
    expect(screen.queryByRole('button', { name: 'Download Death Certificate' })).toBeNull();

    // Banish all three: 12 times (15.99 + 29.00 + 2.99) = 575.76.
    for (const button of banishButtons()) await user.click(button);
    expect(banishButtons()).toHaveLength(0);
    expect(bringBackButtons()).toHaveLength(3);
    expect(saved()).toBe('Saved per year: 575.76 USD');
    expect(saved()).not.toBe(afterOne);
    expect(score()).toBe('Soul Score: 100');
    expect(guideLine()).toBe(GUIDE_LINES.allBanished);
    expect(screen.getByRole('button', { name: 'Download Death Certificate' })).toBeInTheDocument();

    // Start over returns to Summon.
    await user.click(screen.getByRole('button', { name: 'Start over' }));
    expect(screen.queryByText('The graveyard')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: CSV_BUTTON })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Download Death Certificate' })).toBeNull();
    expect(guideLine()).toBe(GUIDE_LINES.summon);
  });

  it('Req 9.3, 18.9: the SMS sample reaches the graveyard with three ghosts, banish and Start over', async () => {
    const user = userEvent.setup();
    render(<App />);
    await enterRealm(user);
    await user.click(screen.getByRole('button', { name: SMS_BUTTON }));
    expect(screen.getByText('Ghosts haunting you: 3')).toBeInTheDocument();
    expect(saved()).toBe('Saved per year: 0.00 KES');
    expect(guideLine()).toBe(ghostsFoundMany(3));
    for (const button of banishButtons()) await user.click(button);
    expect(score()).toBe('Soul Score: 100');
    expect(saved()).toMatch(/ KES$/);
    expect(saved()).not.toBe('Saved per year: 0.00 KES');
    expect(guideLine()).toBe(GUIDE_LINES.allBanished);
    await user.click(screen.getByRole('button', { name: 'Start over' }));
    expect(screen.getByRole('button', { name: SMS_BUTTON })).toBeInTheDocument();
  });

  it('Req 15.3, 15.4, 17.8: a keyboard-only run through the whole flow', async () => {
    const user = userEvent.setup();
    render(<App />);
    // The entrance button comes first in the Tab order of the landing page.
    await user.tab();
    expect(screen.getByRole('button', { name: ENTER })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(
      screen.getByRole('heading', { level: 1, name: 'The Realm of Expenditure' }),
    ).toHaveFocus();

    await tabTo(user, /^Try with haunted sample data \(CSV\)/);
    await user.keyboard('{Enter}');
    expect(screen.getByText('Ghosts haunting you: 3')).toBeInTheDocument();

    const banish = await tabTo(user, /^Banish /);
    await user.keyboard('{Enter}');
    expect(banish).toHaveAttribute('aria-label', expect.stringMatching(/^Bring back /));
    expect(guideLine()).toBe(GUIDE_LINES.banished);

    await tabTo(user, /^Banish /);
    await user.keyboard(' ');
    await tabTo(user, /^Banish /);
    await user.keyboard('{Enter}');
    expect(guideLine()).toBe(GUIDE_LINES.allBanished);

    await tabTo(user, /^Download Death Certificate/);
    expect(screen.getByRole('button', { name: 'Download Death Certificate' })).toHaveFocus();

    // Shift+Tab goes back; the page has no keyboard trap.
    await user.tab({ shift: true });
    expect(document.activeElement).not.toBe(document.body);

    const startOver = screen.getByRole('button', { name: 'Start over' });
    startOver.focus();
    await user.keyboard('{Enter}');
    expect(guideLine()).toBe(GUIDE_LINES.summon);
  });
});
