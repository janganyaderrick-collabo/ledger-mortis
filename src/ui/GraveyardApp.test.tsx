import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { GUIDE_LINES, ghostsFoundMany } from './guide/guide-text';

type User = ReturnType<typeof userEvent.setup>;

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('data-theme');
});

const CSV_BUTTON = 'Try with haunted sample data (CSV)';
const SMS_BUTTON = 'Try with haunted sample data (Mobile-money SMS)';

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

describe('GraveyardApp end to end', () => {
  it('Req 8.15, 9.3, 13.1: the first screen is the landing shell with the Summon import', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Ledger Mortis' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: CSV_BUTTON })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lights-On mode' })).toBeInTheDocument();
    expect(screen.queryByText('The graveyard')).not.toBeInTheDocument();
    expect(guideLine()).toBe(GUIDE_LINES.summon);
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole('status')).toHaveLength(1);
  });

  it('Req 9.3, 11.7, 12.1, 12.5, 12.6, 12.7, 14.1, 14.2: CSV sample, banish, bring back, banish all, Start over', async () => {
    const user = userEvent.setup();
    render(<App />);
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

  it('Req 8.15, 13.2, 13.4, 13.5, 13.10: Lights-On shows the same ghosts in a table and sets data-theme', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: CSV_BUTTON }));
    const svgNames = banishButtons().map((button) => button.getAttribute('aria-label'));

    await user.click(screen.getByRole('button', { name: 'Lights-On mode' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'lights-on');
    expect(screen.getByRole('button', { name: 'Lights-On mode' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const table = screen.getByRole('table');
    const tableNames = within(table)
      .getAllByRole('button', { name: /^Banish / })
      .map((button) => button.getAttribute('aria-label'));
    expect(tableNames).toHaveLength(3);
    expect([...tableNames].sort()).toStrictEqual([...svgNames].sort());
    expect(screen.queryByRole('img', { name: /^Graveyard with / })).toBeNull();

    await user.click(within(table).getAllByRole('button', { name: /^Banish / })[0] as HTMLElement);
    expect(screen.getByRole('button', { name: 'Download Death Certificate' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Lights-On mode' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByRole('img', { name: /^Graveyard with / })).toBeInTheDocument();
    expect(bringBackButtons()).toHaveLength(1);

    // Lights-On survives Start over.
    await user.click(screen.getByRole('button', { name: 'Lights-On mode' }));
    await user.click(screen.getByRole('button', { name: 'Start over' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'lights-on');
    expect(screen.getByRole('button', { name: CSV_BUTTON })).toBeInTheDocument();
  });

  it('Req 9.3, 18.9: the SMS sample reaches the graveyard with three ghosts, banish and Start over', async () => {
    const user = userEvent.setup();
    render(<App />);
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

  it('Req 15.3, 15.4, 8.15: a keyboard-only run through the whole flow', async () => {
    const user = userEvent.setup();
    render(<App />);
    // The Lights-On toggle comes first in the Tab order.
    await tabTo(user, /^Lights-On mode/);
    await user.keyboard('{Enter}');
    expect(document.documentElement).toHaveAttribute('data-theme', 'lights-on');
    await user.keyboard(' ');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');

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
