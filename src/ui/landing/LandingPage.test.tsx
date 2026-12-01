import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';
import { pageForHash } from '../page-route';

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

const ENTER = 'Enter the realm of expenditure';

// Feature: 03-atmosphere, landing redesign amendment: two pages, the gate and the realm.
describe('03-atmosphere landing page and realm page', () => {
  it('Req 14.1, 14.22, 14.26: the gate shows the scene, the name, one button and the explanation, and no workflow', () => {
    const { container } = render(<App />);
    expect(container.querySelector('div.landing__backdrop')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: 'Ledger Mortis' })).toBeInTheDocument();
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      ENTER,
      'Mute the ghosts',
    ]);
    expect(screen.queryByRole('button', { name: 'Try with haunted sample data (CSV)' })).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(
      screen.getByRole('heading', { level: 2, name: 'How the séance works' }),
    ).toBeInTheDocument();
    for (const term of ['Tombstone size', 'Ghost', 'Fog', 'Soul Score']) {
      expect(screen.getByText(term, { selector: 'strong' })).toBeInTheDocument();
    }
    expect(
      screen.getByRole('heading', { level: 2, name: 'Your secrets stay buried' }),
    ).toBeInTheDocument();
  });

  it('Req 14.3, 17.8: the entrance button opens the realm page at #/realm with the focus on its heading', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: ENTER }));
    expect(window.location.hash).toBe('#/realm');
    expect(container.querySelector('div.landing__backdrop')).toBeNull();
    const title = screen.getByRole('heading', { level: 1, name: 'The Realm of Expenditure' });
    expect(title).toHaveFocus();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole('button', { name: 'Try with haunted sample data (CSV)' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('status')).toHaveLength(1);
  });

  it('Req 17.8, 14.28: two clicks reach the graveyard inside the fade-in wrapper', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: ENTER }));
    await user.click(screen.getByRole('button', { name: 'Try with haunted sample data (CSV)' }));
    expect(container.querySelector('.stage-enter')).toHaveTextContent('The graveyard');
    expect(screen.getByText('Ghosts haunting you: 3')).toBeInTheDocument();
  });

  it('Req 17.9: Return to the gate shows the landing page again and keeps the graveyard for later', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: ENTER }));
    await user.click(screen.getByRole('button', { name: 'Try with haunted sample data (CSV)' }));
    await user.click(screen.getByRole('button', { name: 'Return to the gate' }));
    expect(window.location.hash).toBe('');
    expect(screen.getByRole('heading', { level: 1, name: 'Ledger Mortis' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: ENTER }));
    expect(screen.getByText('Ghosts haunting you: 3')).toBeInTheDocument();
  });

  it('Req 17.8: the page follows the hash, so a shared #/realm link and the Back button work', () => {
    expect(pageForHash('#/realm')).toBe('realm');
    expect(pageForHash('')).toBe('gate');
    expect(pageForHash('#')).toBe('gate');
    expect(pageForHash('#/elsewhere')).toBe('gate');
    window.location.hash = '#/realm';
    render(<App />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'The Realm of Expenditure' }),
    ).toBeInTheDocument();
  });
});
