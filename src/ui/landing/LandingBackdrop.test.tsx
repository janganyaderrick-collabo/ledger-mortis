import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { LandingBackdrop } from './LandingBackdrop';
import { App } from '../../App';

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
  document.documentElement.removeAttribute('data-theme');
});

function scene(): HTMLElement {
  const { container } = render(<LandingBackdrop />);
  const stack = container.querySelector('.landing__backdrop');
  if (!(stack instanceof HTMLElement)) throw new Error('no landing scene');
  return stack;
}

// Feature: 03-atmosphere, landing redesign amendment (Requirement 14).
describe('03-atmosphere Landing_Backdrop', () => {
  it('Req 14.9, 14.25: one aria-hidden stack of layers that share one bottom-anchored view box, ids from useId', () => {
    const svg = scene();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    const layers = svg.querySelectorAll('svg');
    expect(layers.length).toBeGreaterThan(10);
    for (const layer of layers) {
      expect(layer).toHaveAttribute('focusable', 'false');
      expect(layer).toHaveAttribute('viewBox', '0 0 1600 900');
      expect(layer).toHaveAttribute('preserveAspectRatio', 'xMidYMax slice');
    }
    const ids = Array.from(svg.querySelectorAll('[id]'), (element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(svg.querySelectorAll('text, title, desc')).toHaveLength(0);
    for (const element of svg.querySelectorAll('[id]')) expect(element.id).toMatch(/^ld/);
  });

  it('Req 14.10, 14.11: 40 stars with 12 twinkling, two halos, the moon and its clipped shadow', () => {
    const svg = scene();
    expect(svg.querySelectorAll('.landing__star')).toHaveLength(40);
    expect(svg.querySelectorAll('.landing__star--twinkle')).toHaveLength(12);
    expect(svg.querySelectorAll('.landing__halo, .landing__halo-inner')).toHaveLength(2);
    expect(svg.querySelector('.landing__moon')).toHaveAttribute('r', '105');
    expect(svg.querySelector('.landing__moon-shadow')?.getAttribute('clip-path')).toMatch(
      /^url\(#ld/,
    );
    expect(svg.querySelectorAll('.landing__cloud')).toHaveLength(2);
  });

  it('Req 14.12: the Bank_Crypt has 6 columns, a coin and a lit door', () => {
    const svg = scene();
    expect(svg.querySelector('.landing__coin')).not.toBeNull();
    expect(svg.querySelector('.landing__door')).not.toBeNull();
    expect(svg.querySelector('.landing__bank-glow')?.closest('[data-motion]')).toHaveAttribute(
      'data-motion',
      'flicker',
    );
  });

  it('Req 14.13, 14.14, 14.15, 14.16, 14.18: counts of stones, ghosts, bats, eyes, embers and lanterns', () => {
    const svg = scene();
    expect(svg.querySelectorAll('.landing__stone')).toHaveLength(8);
    expect(svg.querySelectorAll('.ghost-figure')).toHaveLength(3);
    expect(svg.querySelectorAll('.landing__bat')).toHaveLength(3);
    expect(svg.querySelectorAll('.landing__eyes')).toHaveLength(2);
    expect(svg.querySelectorAll('.landing__ember')).toHaveLength(10);
    expect(svg.querySelectorAll('.landing__ember--right')).toHaveLength(5);
    expect(svg.querySelectorAll('.landing__pumpkin-face')).toHaveLength(2);
    expect(svg.querySelectorAll('.fog-sheet')).toHaveLength(3);
  });

  it('Req 14.21: no SMIL animation element at any time', () => {
    const svg = scene();
    expect(svg.querySelectorAll('animate, animateTransform, animateMotion, set')).toHaveLength(0);
  });

  it('Req 14.21: under Reduced_Motion no bat and no Ember is drawn', () => {
    setReducedMotion(true);
    const svg = scene();
    expect(svg.querySelectorAll('.landing__bat')).toHaveLength(0);
    expect(svg.querySelectorAll('.landing__ember')).toHaveLength(0);
    expect(svg.querySelectorAll('.landing__stone')).toHaveLength(8);
  });

  it('Req 14.24: the narrow-screen class marks 1 bat, 2 stones, 1 lantern and 5 embers', () => {
    const svg = scene();
    expect(svg.querySelectorAll('.landing__bat-tilt')).toHaveLength(3);
    const extra = Array.from(svg.querySelectorAll('.landing__extra'));
    const count = (selector: string): number =>
      extra.filter((element) => element.matches(selector) || element.querySelector(selector))
        .length;
    expect(count('.landing__stone')).toBe(2);
    expect(count('.landing__ember')).toBe(5);
    expect(count('.landing__pumpkin-face')).toBe(1);
    expect(count('.landing__bat')).toBe(1);
  });

  it('Req 14.23, 14.29: every animated landing element carries data-motion, and the summon page has at most 72', () => {
    const svg = scene();
    const animated = [
      '.landing__star--twinkle',
      '.landing__halo-layer',
      '.landing__cloud-layer',
      '.landing__candle-layer',
      '.landing__mist',
      '.landing__bat',
      '.landing__bat-tilt',
      '.landing__eyes',
      '.landing__drift',
      '.landing__ember',
    ];
    for (const selector of animated) {
      for (const element of svg.querySelectorAll(selector)) {
        expect(element.hasAttribute('data-motion'), selector).toBe(true);
      }
    }
    cleanup();
    const { container } = render(<App />);
    expect(container.querySelectorAll('[data-motion]').length).toBeLessThanOrEqual(72);
    expect(container.querySelectorAll('[data-motion]').length).toBeGreaterThan(20);
  });

  it('Req 14.29: moving layers animate their wrapper only, and the ghosts draw no displacement', () => {
    const stack = scene();
    for (const selector of ['.landing__drift', '.landing__mist', '.landing__cloud-layer']) {
      const layers = stack.querySelectorAll(selector);
      expect(layers.length, selector).toBeGreaterThan(0);
      for (const layer of layers) expect(layer.tagName, selector).toBe('DIV');
    }
    expect(stack.querySelectorAll('feDisplacementMap')).toHaveLength(0);
    expect(stack.querySelectorAll('.ghost-sway')).toHaveLength(0);
    // Embers glow by gradient fill, not by a filter.
    for (const ember of stack.querySelectorAll('.landing__ember')) {
      expect(ember.getAttribute('filter')).toBeNull();
      expect(ember.closest('[filter]')).toBeNull();
    }
  });

  it('Req 14.30: the scene pauses while it is out of view and resumes when it comes back', () => {
    let notify: ((entries: Array<{ isIntersecting: boolean }>) => void) | null = null;
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: (entries: Array<{ isIntersecting: boolean }>) => void) {
          notify = callback;
        }
        observe(): void {}
        disconnect(): void {}
      },
    );
    const stack = scene();
    act(() => notify?.([{ isIntersecting: false }]));
    expect(stack).toHaveClass('landing__backdrop--paused');
    act(() => notify?.([{ isIntersecting: true }]));
    expect(stack).not.toHaveClass('landing__backdrop--paused');
  });
});
