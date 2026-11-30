import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('data-theme');
});

// Landing redesign: the hero leads to the graveyard in one click, and the page explains itself.
describe('03-atmosphere Landing flow', () => {
  it('Req 14.3, 14.8, 10.3: one click on the hero sample button shows the graveyard and shrinks the hero', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Try with haunted sample data' }));
    expect(screen.getByText('The graveyard')).toBeInTheDocument();
    expect(screen.getByText('Ghosts haunting you: 3')).toBeInTheDocument();
    expect(container.querySelector('main')).toHaveClass('landing--compact');
    // Req 14.28: the graveyard mounts inside the one-shot fade-in wrapper.
    expect(container.querySelector('.stage-enter')).toHaveTextContent('The graveyard');
    expect(container.querySelector('svg.landing__backdrop')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'How the séance works' })).toBeNull();
    // Start over brings the full hero back.
    await user.click(screen.getByRole('button', { name: 'Start over' }));
    expect(container.querySelector('main')).toHaveClass('landing--hero');
    expect(
      screen.getByRole('button', { name: 'Try with haunted sample data' }),
    ).toBeInTheDocument();
  });

  it('Req 14.4: Paste my own transactions moves focus to the paste box', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Paste my own transactions' }));
    expect(screen.getByLabelText('Paste your transactions here')).toHaveFocus();
  });

  it('Req 14.26, 14.5: explains the steps, the meaning of each visual and the privacy pledge while summoning', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { level: 2, name: 'How the séance works' }),
    ).toBeInTheDocument();
    for (const step of ['Summon', 'Séance', 'Exorcism']) {
      expect(screen.getByRole('heading', { level: 3, name: step })).toBeInTheDocument();
    }
    expect(
      screen.getByRole('heading', { level: 2, name: 'How to read the graveyard' }),
    ).toBeInTheDocument();
    for (const term of ['Tombstone size', 'Ghost', 'Fog', 'Lights-On mode']) {
      expect(screen.getByText(term, { selector: 'strong' })).toBeInTheDocument();
    }
    expect(
      screen.getByRole('heading', { level: 2, name: 'Your secrets stay buried' }),
    ).toBeInTheDocument();
    // Still one h1 and one guide live region on the page.
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole('status')).toHaveLength(1);
  });

  it('Req 14.22: the Lights-On toggle in the hero also switches the app to the plain look', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Lights-On mode' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'lights-on');
    expect(container.querySelector('svg.landing__backdrop')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Try with haunted sample data' }));
    expect(screen.getByRole('table')).toBeInTheDocument();
  });
});
