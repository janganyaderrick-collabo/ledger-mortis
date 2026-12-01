import { useReducer } from 'react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { appStateReducer, initialState } from '../state/app-state';
import { GUIDE_LINES } from '../guide/guide-text';
import { SeanceTable, BOARD_MESSAGE } from './SeanceTable';
import { RealmRoom } from './RealmRoom';
import { GateEntrance } from './GateEntrance';

function setReducedMotion(reduce: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    (query: string): MediaQueryList =>
      ({
        matches: reduce && query.includes('prefers-reduced-motion'),
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }) as MediaQueryList,
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function Table(): ReactElement {
  const [state, dispatch] = useReducer(appStateReducer, undefined, () => initialState());
  return <SeanceTable state={state} dispatch={dispatch} />;
}

const CSV = 'Try with haunted sample data (CSV)';
const SMS = 'Try with haunted sample data (Mobile-money SMS)';

// Feature: 03-atmosphere, owner revision 5: the seance room of the realm page (Requirement 19).
describe('03-atmosphere seance table', () => {
  it('Req 19.1, 19.9: the Summon controls keep their Module 2 names, roles and order', () => {
    render(<Table />);
    expect(screen.getByRole('heading', { level: 2, name: 'Summon' })).toBeInTheDocument();
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent(GUIDE_LINES.summon);
    const buttons = screen.getAllByRole('button').map((button) => button.textContent);
    expect(buttons).toEqual([CSV, SMS, 'Summon']);
    const csv = screen.getByRole('button', { name: CSV });
    const sms = screen.getByRole('button', { name: SMS });
    expect(Number.parseInt(csv.style.minHeight, 10)).toBeGreaterThan(
      Number.parseInt(sms.style.minHeight, 10),
    );
    const ledger = screen.getByRole('textbox', { name: 'Paste your transactions here' });
    expect(ledger).toHaveAccessibleDescription(
      'A bank CSV with Date, Description and Amount columns, or mobile-money SMS messages, one per line. It never leaves this page.',
    );
    expect(ledger.getAttribute('placeholder')).toMatch(/^Date,Description,Amount\n/);
  });

  it('Req 19.3, 19.4: the board spells its message, hidden from assistive technology except one sentence', () => {
    const { container } = render(<Table />);
    const board = container.querySelector('.spirit-board');
    expect(board?.querySelector('svg.spirit-board__art')).toHaveAttribute('aria-hidden', 'true');
    expect(board?.querySelector('svg.spirit-board__planchette')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    const message = board?.querySelector('.spirit-board__message');
    expect(message).toHaveAttribute('aria-hidden', 'true');
    expect(message?.textContent).toBe(BOARD_MESSAGE);
    expect(screen.getByText('The spirit board spells: feed me your receipts.')).toBeInTheDocument();
    // Each burned letter waits for the planchette: the delays rise along the message.
    const delays = Array.from(
      board?.querySelectorAll<HTMLElement>('.spirit-board__burn') ?? [],
      (letter) => Number.parseFloat(letter.style.animationDelay),
    );
    expect(delays).toHaveLength(18);
    for (let index = 1; index < delays.length; index += 1) {
      expect(delays[index] ?? 0).toBeGreaterThan(delays[index - 1] ?? 0);
    }
  });

  it('Req 19.5: the planchette answers YES for a ledger it can read and NO for one it cannot', async () => {
    const user = userEvent.setup();
    const { container } = render(<Table />);
    const board = (): Element | null => container.querySelector('.spirit-board');
    expect(board()).toHaveAttribute('data-answer', 'listening');
    const ledger = screen.getByRole('textbox', { name: 'Paste your transactions here' });
    await user.click(ledger);
    await user.paste('Date,Description,Amount\n2026-01-03,Crypt Cafe,-5.00');
    expect(board()).toHaveAttribute('data-answer', 'yes');
    expect(screen.getByText('Detected format: CSV')).toBeInTheDocument();
    expect(board()).toHaveClass('spirit-board--answered');
    await user.clear(ledger);
    await user.type(ledger, 'the dead do not pay');
    expect(board()).toHaveAttribute('data-answer', 'no');
    expect(screen.getByText('Format not recognised')).toBeInTheDocument();
  });

  it('Req 19.9: the wax seal summons, and lines that cannot be read land on a torn scrap', async () => {
    const user = userEvent.setup();
    render(<Table />);
    await user.click(screen.getByRole('textbox', { name: 'Paste your transactions here' }));
    await user.paste('Date,Description,Amount\nnot-a-date,Bad,-1.00');
    await user.click(screen.getByRole('button', { name: 'Summon' }));
    expect(screen.getByRole('heading', { level: 3, name: 'Lines I could not read' })).toHaveClass(
      'seance-scrap__title',
    );
    expect(screen.getByRole('status')).toHaveTextContent(GUIDE_LINES.importError);
  });

  it('Req 19.11: under reduced motion the letters show at once and the planchette rests', () => {
    setReducedMotion(true);
    const { container } = render(<Table />);
    for (const letter of container.querySelectorAll<HTMLElement>('.spirit-board__burn')) {
      expect(letter.style.animationDelay).toBe('');
    }
    expect(container.querySelector<HTMLElement>('.spirit-board__drift')?.style.transform).toBe(
      'translate(50%, 58.5%)',
    );
  });
});

describe('03-atmosphere seance room', () => {
  it('Req 19.6, 19.7, 19.14: one aria-hidden fixed room with the chalk circle, five candles and four pairs of eyes', () => {
    const { container } = render(<RealmRoom possessed={false} />);
    const room = container.querySelector('.realm-room');
    expect(room).toHaveAttribute('aria-hidden', 'true');
    expect(room?.querySelectorAll('.realm-room__flame')).toHaveLength(5);
    expect(room?.querySelectorAll('[data-eye]')).toHaveLength(4);
    expect(room?.querySelectorAll('.realm-eye__pupil')).toHaveLength(8);
    expect(room?.querySelectorAll('.realm-room__rune')).toHaveLength(28);
    expect(room?.querySelectorAll('text, title, desc, button, a, input')).toHaveLength(0);
    // Every full-room layer shares the view box of the room. Owner revision 6: the flames and the
    // pairs of eyes are small boxes of their own, placed in percent of a frame of that shape.
    for (const layer of room?.querySelectorAll('svg.realm-room__svg') ?? []) {
      expect(layer).toHaveAttribute('viewBox', '0 0 1600 900');
    }
    for (const flame of room?.querySelectorAll<HTMLElement>('.realm-room__flame') ?? []) {
      expect(flame.tagName.toLowerCase()).toBe('span');
      expect(flame.parentElement).toHaveClass('realm-room__frame');
      expect(flame.style.left).toMatch(/%$/);
    }
    for (const pair of room?.querySelectorAll<HTMLElement>('[data-eye]') ?? []) {
      expect(pair.parentElement).toHaveClass('realm-room__frame');
      expect(pair.querySelectorAll('svg')).toHaveLength(1);
    }
    // Candles light one after another, and the eyes open one after another, after the gates.
    const ignites = Array.from(
      room?.querySelectorAll<HTMLElement>('.realm-room__flame') ?? [],
      (flame) => Number.parseFloat(flame.style.animationDelay.split(',')[1] ?? ''),
    );
    expect(ignites[0]).toBeGreaterThanOrEqual(2);
    const opens = Array.from(room?.querySelectorAll<HTMLElement>('.realm-eye') ?? [], (eye) =>
      Number.parseFloat(eye.style.animationDelay.split(',')[1] ?? ''),
    );
    expect(opens).toEqual([...opens].sort((a, b) => a - b));
    expect(opens[0]).toBeGreaterThanOrEqual(4);
  });

  it('Req 19.8: the pupils turn towards the pointer, and stay still under reduced motion', () => {
    const { container, unmount } = render(<RealmRoom possessed={false} />);
    act(() => {
      fireEvent.pointerMove(window, { clientX: 400, clientY: 300 });
    });
    const pupil = container.querySelector<SVGElement>('.realm-eye__pupil');
    expect(pupil?.style.transform).toMatch(/^translate\(\d/);
    unmount();
    setReducedMotion(true);
    const still = render(<RealmRoom possessed={false} />);
    act(() => {
      fireEvent.pointerMove(window, { clientX: 400, clientY: 300 });
    });
    expect(still.container.querySelector<SVGElement>('.realm-eye__pupil')?.style.transform).toBe(
      '',
    );
  });

  it('Req 19.12: when the spirits answer, the room is possessed', () => {
    const { container, rerender } = render(<RealmRoom possessed={false} />);
    expect(container.querySelector('.realm-room')).not.toHaveClass('realm-room--possessed');
    rerender(<RealmRoom possessed />);
    expect(container.querySelector('.realm-room')).toHaveClass('realm-room--possessed');
  });
});

describe('03-atmosphere gate entrance', () => {
  it('Req 19.2: two gates, a padlock, a flare and darkness, hidden from assistive technology, gone after it plays', () => {
    const { container } = render(<GateEntrance />);
    const gate = container.querySelector('.gate-entrance');
    expect(gate).toHaveAttribute('aria-hidden', 'true');
    expect(gate?.querySelectorAll('.gate-entrance__door')).toHaveLength(2);
    expect(gate?.querySelector('.gate-entrance__padlock')).not.toBeNull();
    expect(gate?.querySelector('.gate-entrance__flare')).not.toBeNull();
    expect(gate?.querySelectorAll('button, a, input, [tabindex]')).toHaveLength(0);
    const dark = gate?.querySelector('.gate-entrance__dark');
    if (dark === null || dark === undefined) throw new Error('no darkness');
    // React listens for the prefixed name when the environment has no AnimationEvent.
    act(() => {
      fireEvent.animationEnd(dark);
      fireEvent(dark, new Event('webkitAnimationEnd', { bubbles: true }));
    });
    expect(container.querySelector('.gate-entrance')).toBeNull();
  });

  it('Req 19.11: the gate entrance is not drawn under reduced motion', () => {
    setReducedMotion(true);
    const { container } = render(<GateEntrance />);
    expect(container.querySelector('.gate-entrance')).toBeNull();
  });
});
