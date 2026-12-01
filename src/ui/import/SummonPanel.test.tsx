import { useReducer } from 'react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { appStateReducer, initialState } from '../state/app-state';
import { ImportScreen } from './ImportScreen';
import { App } from '../../App';

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

function Harness(): ReactElement {
  const [state, dispatch] = useReducer(appStateReducer, undefined, () => initialState());
  return <ImportScreen state={state} dispatch={dispatch} />;
}

const CSV = 'Try with haunted sample data (CSV)';
const SMS = 'Try with haunted sample data (Mobile-money SMS)';

// Feature: 03-atmosphere, landing redesign amendment (Requirement 16, Summon_Panel).
describe('03-atmosphere Summon_Panel', () => {
  it('Req 16.2, 16.12: styled by class names, with the Module 2 inline heights kept', () => {
    const { container } = render(<Harness />);
    expect(container.querySelector('section')).toHaveClass('import');
    const csv = screen.getByRole('button', { name: CSV });
    const sms = screen.getByRole('button', { name: SMS });
    const summon = screen.getByRole('button', { name: 'Summon' });
    expect(csv).toHaveClass('import__btn', 'import__btn--primary');
    expect(sms).toHaveClass('import__btn', 'import__btn--quiet');
    expect(summon).toHaveClass('import__btn', 'import__btn--summon');
    expect(csv.style.minHeight).toBe('64px');
    expect(sms.style.minHeight).toBe('44px');
    expect(summon.style.minHeight).toBe('44px');
    // No inline colour on the panel's own elements: colours come from ImportScreen.css. The
    // Ghost_Guide keeps its Module 2 inline pair until task 6 restyles it.
    const own = Array.from(container.querySelectorAll<HTMLElement>('*')).filter(
      (element) => element.closest('.import__guide') === null,
    );
    expect(own.length).toBeGreaterThan(10);
    for (const element of own) {
      expect(element.style.color).toBe('');
      expect(element.style.backgroundColor).toBe('');
    }
  });

  it('Req 16.2: the textarea has a fictional example placeholder and a linked hint', () => {
    render(<Harness />);
    const box = screen.getByRole('textbox', { name: 'Paste your transactions here' });
    expect(box.getAttribute('placeholder')).toMatch(/^Date,Description,Amount\n/);
    expect(box).toHaveAccessibleDescription(
      'A bank CSV with Date, Description and Amount columns, or mobile-money SMS messages, one per line. It never leaves this page.',
    );
    expect(screen.getByText('or paste your own')).toBeInTheDocument();
  });

  it('Req 16.4: the issues list shows each unread line as a note', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    await user.click(screen.getByRole('textbox', { name: 'Paste your transactions here' }));
    await user.paste('Date,Description,Amount\n2026-01-03,Crypt Cafe,-5.00\nnot-a-date,Bad,-1.00');
    await user.click(screen.getByRole('button', { name: 'Summon' }));
    expect(screen.getByRole('heading', { level: 3, name: 'Lines I could not read' })).toHaveClass(
      'import__issues-title',
    );
    const notes = container.querySelectorAll('li.import__issue');
    expect(notes).toHaveLength(1);
    expect(notes[0]?.querySelector('code')).not.toBeNull();
  });

  it('Req 16.2, 19.1: the realm shows the seance table while summoning, and the import summary after', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Enter the realm of expenditure' }));
    expect(container.querySelector('section.seance-table')).not.toBeNull();
    await user.click(screen.getByRole('button', { name: CSV }));
    expect(container.querySelector('section.seance-table')).toBeNull();
    expect(container.querySelector('.realm__import section.import')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Start over' })).toHaveClass(
      'import__btn--start-over',
    );
  });
});
