import { useReducer } from 'react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { appStateReducer, initialState } from '../state/app-state';
import type { Action, AppState } from '../state/app-state';
import { GraveyardView } from './GraveyardView';

afterEach(cleanup);

type User = ReturnType<typeof userEvent.setup>;

function seanceFrom(action: Action): AppState {
  return appStateReducer(initialState(), action);
}

const CSV_STATE = seanceFrom({ type: 'load-sample', sample: 'csv' });

// 15 distinct merchants with distinct totals, so the cap of 12 applies and the order is fixed.
const MANY_NAMES = [
  'Alpha',
  'Bravo',
  'Charlie',
  'Delta',
  'Echo',
  'Foxtrot',
  'Golf',
  'Hotel',
  'India',
  'Juliet',
  'Kilo',
  'Lima',
  'Mike',
  'November',
  'Oscar',
];
const MANY_TEXT = [
  'Date,Description,Amount',
  ...MANY_NAMES.map(
    (name, index) => `2026-01-0${String((index % 9) + 1)},${name},-${String(100 + index * 7)}.00`,
  ),
].join('\n');
const MANY_STATE = seanceFrom({ type: 'summon', text: MANY_TEXT });

function Harness({ start = CSV_STATE }: { readonly start?: AppState }): ReactElement {
  const [state, dispatch] = useReducer(appStateReducer, start);
  return <GraveyardView state={state} dispatch={dispatch} />;
}

// Walks the tab order until the element has focus; fails the test if it never does.
async function tabTo(user: User, element: HTMLElement): Promise<void> {
  for (let step = 0; step < 60; step += 1) {
    if (document.activeElement === element) return;
    await user.tab();
  }
  expect(document.activeElement).toBe(element);
}

function svgOf(container: HTMLElement): SVGSVGElement {
  const svg = container.querySelector('svg');
  if (svg === null) throw new Error('no svg');
  return svg;
}

function banishButton(name: string): HTMLElement {
  return screen.getByRole('button', { name: new RegExp(`^Banish ${name},`) });
}

function bringBackButton(name: string): HTMLElement {
  return screen.getByRole('button', { name: new RegExp(`^Bring back ${name},`) });
}

describe('02-graveyard GraveyardView SVG', () => {
  it('Req 10.1, 10.14, 15.1: draws one inline SVG with role img, aria-label, title and desc', () => {
    const { container } = render(<Harness />);
    const svg = svgOf(container);
    const view = CSV_STATE.views[0];
    expect(svg).toHaveAttribute('role', 'img');
    expect(svg).toHaveAttribute(
      'aria-label',
      expect.stringMatching(
        new RegExp(`${String(view?.tombstones.length)} tombstones, 3 ghosts, fog \\d+% of budget`),
      ),
    );
    expect(svg.querySelector('title')?.textContent).toBe(svg.getAttribute('aria-label'));
    expect(svg.querySelector('desc')?.textContent).toMatch(/Taller means more spent/);
  });

  it('Req 10.2, 18.3 (03-atmosphere Req 18.3): draws at most 12 tombstones and says how many smaller ones are not drawn', () => {
    const { container } = render(<Harness start={MANY_STATE} />);
    expect(MANY_STATE.views[0]?.tombstones).toHaveLength(15);
    expect(container.querySelectorAll('.graveyard__tombstone')).toHaveLength(12);
    expect(screen.getByText('and 3 smaller tombstones not drawn')).toBeInTheDocument();
    // The largest totals are drawn: the smallest three are not.
    expect(screen.queryByLabelText(/^Alpha,/)).toBeNull();
    expect(screen.getByLabelText(/^Oscar,/)).toBeInTheDocument();
  });

  it('Req 10.2: shows no "more tombstones" text when 12 or fewer are drawn', () => {
    render(<Harness />);
    expect(screen.queryByText(/more tombstones/)).toBeNull();
  });

  it('Req 10.6, 10.3, 10.4: the largest tombstone is the tallest and every height is in range', () => {
    const { container } = render(<Harness />);
    const heights = Array.from(container.querySelectorAll('.graveyard__stone')).map((stone) =>
      Number(stone.getAttribute('data-size')),
    );
    expect(heights.length).toBeGreaterThan(1);
    // Tombstones come ordered by total, so the heights never grow along the list.
    expect(heights[0]).toBe(160);
    for (const [index, height] of heights.entries()) {
      expect(Number.isInteger(height)).toBe(true);
      expect(height).toBeGreaterThanOrEqual(48);
      expect(height).toBeLessThanOrEqual(160);
      if (index > 0) expect(height).toBeLessThanOrEqual(heights[index - 1] ?? 0);
    }
  });

  it('Req 10.7, 15.1, 15.2: every tombstone has tabindex 0, an accessible name and an epitaph', () => {
    const { container } = render(<Harness />);
    const view = CSV_STATE.views[0];
    const groups = container.querySelectorAll('.graveyard__tombstone');
    expect(groups).toHaveLength(view?.tombstones.length ?? -1);
    for (const stone of view?.tombstones ?? []) {
      const seen = `seen ${String(stone.monthsSeen)} ${stone.monthsSeen === 1 ? 'month' : 'months'}`;
      const group = screen.getByLabelText(
        new RegExp(`^${stone.name}, ${seen}, [\\d.]+ USD spent, `),
      );
      expect(group).toHaveAttribute('tabindex', '0');
      expect(group.textContent).toContain(seen);
    }
    const ghostly = screen.getByLabelText(/^Spectral Streaming, .*haunted by a ghost$/);
    expect(ghostly.textContent).toContain('Spectral Streaming');
    expect(screen.getByLabelText(/^Crypt Cafe, .*no ghost$/)).toBeInTheDocument();
  });

  it('Req 10.7: cuts a name of more than 18 characters to 17 plus an ellipsis in the SVG text only', () => {
    const { container } = render(<Harness />);
    const texts = Array.from(container.querySelectorAll('text')).map((node) => node.textContent);
    expect(texts).toContain('Moonlight Cloud S…');
    expect(texts).not.toContain('Moonlight Cloud Storage');
    // The full name stays available in the accessible name.
    expect(screen.getByLabelText(/^Moonlight Cloud Storage, seen/)).toBeInTheDocument();
  });

  it('Req 10.8, 10.9, 15.1, 15.12 (03-atmosphere Req 5.12, 10.8): draws one named ghost per unbanished Ghost, and none once banished', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    expect(container.querySelectorAll('.graveyard__ghost')).toHaveLength(3);
    expect(
      screen.getByLabelText(/^Ghost haunting Gloom Gym: 29\.00 USD a month, seen/),
    ).toBeInTheDocument();
    await user.click(banishButton('Gloom Gym'));
    expect(container.querySelectorAll('.graveyard__ghost')).toHaveLength(2);
    // Req 10.9: the banished ghost is gone from the drawing.
    expect(screen.queryByLabelText(/^Ghost haunting Gloom Gym/)).toBeNull();
    // Req 15.12: the state is also in text, not only in the drawing.
    expect(screen.getByText('Banished')).toBeInTheDocument();
    expect(screen.getByText('Ghosts haunting you: 2')).toBeInTheDocument();
  });

  it('Req 10.10, 10.13, 15.12: fog is 0 opacity at Fog 0 and at least 0.6 at Fog 100, and the level is text', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    const budget = screen.getByRole('textbox', { name: 'Monthly budget (USD)' });
    const fogRect = (): Element => {
      const rect = container.querySelector('.graveyard__fog');
      if (rect === null) throw new Error('no fog layer');
      return rect;
    };
    await user.clear(budget);
    await user.type(budget, '99999999');
    expect(screen.getByText('Fog 0% of budget')).toBeInTheDocument();
    expect(Number(fogRect().getAttribute('fill-opacity'))).toBe(0);
    await user.clear(budget);
    await user.type(budget, '0.01');
    expect(screen.getByText('Fog 100% of budget')).toBeInTheDocument();
    expect(Number(fogRect().getAttribute('fill-opacity'))).toBeGreaterThanOrEqual(0.6);
    expect(svgOf(container)).toHaveAttribute(
      'aria-label',
      expect.stringContaining('fog 100% of budget'),
    );
  });

  it('Req 10.10, 20.2: the fog layer comes before the stones and epitaphs in the drawing', () => {
    const { container } = render(<Harness />);
    // Owner revision 6: the stones are a stage layer above the Scene svg, so the order is the
    // document order of the stage.
    const nodes = Array.from(container.querySelectorAll('.graveyard__fog, .graveyard__epitaph'));
    expect(nodes[0]?.classList.contains('graveyard__fog')).toBe(true);
    expect(nodes.length).toBeGreaterThan(1);
  });

  it('Req 10.11, 10.12: shows the budget input and its alert message for bad text', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(screen.getByRole('textbox', { name: 'Monthly budget (USD)' }), 'x');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'That budget is not a positive amount. Type a number like 500 or 500.00.',
    );
  });

  it('Req 10.13, 10.17: the text summary has counts, fog, Soul Score and the savings with the code', () => {
    render(<Harness />);
    const view = CSV_STATE.views[0];
    expect(screen.getByText(`Tombstones: ${String(view?.tombstones.length)}`)).toBeInTheDocument();
    expect(screen.getByText('Ghosts haunting you: 3')).toBeInTheDocument();
    expect(screen.getByText(/^Fog \d+% of budget$/)).toBeInTheDocument();
    expect(screen.getByText(/^Soul Score \d+$/)).toBeInTheDocument();
    expect(screen.getByText('Saved per year: 0.00 USD')).toBeInTheDocument();
  });
});

// The Import_Screen, the guide and the certificate have their own files.
describe('02-graveyard GraveyardView Banish and Bring back, with userEvent (Req 18.6)', () => {
  it('Req 12.1, 12.7, 12.8: lists one Banish button per Ghost with the yearly savings in text and name', () => {
    render(<Harness />);
    const button = banishButton('Spectral Streaming');
    expect(button).toHaveAccessibleName('Banish Spectral Streaming, saves 191.88 USD a year');
    expect(button).toHaveTextContent('Banish saves 191.88 USD a year');
    expect(banishButton('Gloom Gym')).toHaveTextContent('saves 348.00 USD a year');
    expect(banishButton('Moonlight Cloud Storage')).toHaveTextContent('saves 35.88 USD a year');
  });

  it('Req 12.2, 12.3, 12.4, 12.5, 12.6, 15.3: Banish and Bring back work by keyboard and keep focus on the same Ghost', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const scoreBefore = screen.getByText(/^Soul Score: \d+$/).textContent;

    await tabTo(user, banishButton('Spectral Streaming'));
    await user.keyboard('{Enter}');
    expect(screen.getByText('Saved per year: 191.88 USD')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByText(/^Soul Score: \d+$/).textContent).not.toBe(scoreBefore);
    expect(screen.getByText(/^Soul Score: \d+$/)).toHaveAttribute('aria-live', 'polite');
    expect(document.activeElement).toBe(bringBackButton('Spectral Streaming'));
    expect(screen.queryByRole('button', { name: /^Banish Spectral Streaming/ })).toBeNull();

    // Req 12.3: the replacing button shows "Bring back".
    expect(bringBackButton('Spectral Streaming')).toHaveTextContent(/^Bring back/);

    await user.keyboard(' ');
    expect(screen.getByText('Saved per year: 0.00 USD')).toBeInTheDocument();
    expect(screen.getByText(/^Soul Score: \d+$/).textContent).toBe(scoreBefore);
    expect(document.activeElement).toBe(banishButton('Spectral Streaming'));
  });

  it('Req 12.2, 12.5, 12.8: banishing all three Ghosts shows the sum times 12 and Soul Score 100', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(banishButton('Spectral Streaming'));
    await user.click(banishButton('Gloom Gym'));
    await user.click(banishButton('Moonlight Cloud Storage'));
    expect(screen.getByText('Saved per year: 575.76 USD')).toBeInTheDocument();
    expect(screen.getByText('Soul Score: 100')).toBeInTheDocument();
    expect(screen.getByText('Soul Score 100')).toBeInTheDocument();
    expect(screen.getByText('Ghosts haunting you: 0')).toBeInTheDocument();
  });

  it('Req 10.1, 12.1: shows a calm message and no Banish button when there is no Ghost', () => {
    const quiet = seanceFrom({
      type: 'summon',
      text: 'Date,Description,Amount\n2026-01-03,Crypt Cafe,-5.00\n2026-01-09,Raven Rides,-7.00',
    });
    render(<Harness start={quiet} />);
    expect(screen.queryByRole('button', { name: /^Banish/ })).toBeNull();
    expect(screen.getByText(/No ghosts haunt this graveyard\. Tap Start over/)).toBeInTheDocument();
  });
});

import { layoutTombstones } from './tombstone-layout';
import { RIP_MIN_SIZE, crackCount, tombstoneShape } from './tombstone-shape';

describe('03-atmosphere backdrop and tombstone art', () => {
  const LAYER_NAMES = ['sky', 'stars', 'moon', 'trees', 'fence', 'ground'];

  function must<T>(value: T | null | undefined): T {
    if (value === null || value === undefined) throw new Error('expected a value');
    return value;
  }

  function follows(first: Element, second: Element): boolean {
    return (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
  }

  function layers(container: HTMLElement): Element[] {
    return Array.from(svgOf(container).querySelectorAll('.graveyard__layer'));
  }

  function referenced(container: HTMLElement, value: string | null): Element {
    const id = /^url\(#([^)]+)\)$/.exec(value ?? '')?.[1];
    return must(container.querySelector(`[id="${String(id)}"]`));
  }

  function stones(container: HTMLElement): Element[] {
    return Array.from(container.querySelectorAll('.graveyard__tombstone'));
  }

  function numbers(element: Element, name: string): number {
    return Number(element.getAttribute(name));
  }

  it('Req 2.1: draws sky, stars, moon, trees, fence and ground in that order, then the fog, then the tombstones', () => {
    const { container } = render(<Harness />);
    const found = layers(container);
    const names = found.map((layer) =>
      LAYER_NAMES.find((name) => layer.classList.contains(`graveyard__layer--${name}`)),
    );
    expect(names).toEqual(LAYER_NAMES);
    for (let index = 1; index < found.length; index += 1) {
      expect(follows(must(found[index - 1]), must(found[index]))).toBe(true);
    }
    const fog = must(container.querySelector('.graveyard__fog'));
    expect(follows(must(found[found.length - 1]), fog)).toBe(true);
    expect(follows(fog, must(stones(container)[0]))).toBe(true);
  });

  it('Req 2.2: the sky is a 2-stop vertical gradient and its rectangle reaches 2000 units past the edges', () => {
    const { container } = render(<Harness />);
    const sky = must(container.querySelector('.graveyard__layer--sky rect'));
    expect(numbers(sky, 'x')).toBeLessThanOrEqual(-2000);
    expect(numbers(sky, 'y')).toBeLessThanOrEqual(-2000);
    expect(numbers(sky, 'x') + numbers(sky, 'width')).toBeGreaterThanOrEqual(720 + 2000);
    const gradient = referenced(container, sky.getAttribute('fill'));
    expect(gradient.tagName.toLowerCase()).toBe('lineargradient');
    expect(gradient.getAttribute('x1')).toBe(gradient.getAttribute('x2'));
    const stops = Array.from(gradient.querySelectorAll('stop'));
    expect(stops).toHaveLength(2);
    expect(stops[0]).toHaveClass('graveyard__stop--sky-top');
    expect(stops[1]).toHaveClass('graveyard__stop--sky-bottom');
    for (const stop of stops) expect(stop).not.toHaveAttribute('stop-color');
  });

  it('Req 2.3, 2.4, 20.3: draws exactly 40 still stars, and 12 of them twinkle through a glint layer marked with data-motion', () => {
    const { container } = render(<Harness />);
    const stars = Array.from(container.querySelectorAll('.graveyard__layer--stars circle'));
    expect(stars).toHaveLength(40);
    for (const star of stars) {
      expect([1, 2]).toContain(numbers(star, 'r'));
      expect(numbers(star, 'cy')).toBeLessThan(196);
      expect(star).not.toHaveAttribute('data-motion');
    }
    const twinkling = stars.filter((star) => star.classList.contains('graveyard__star--twinkle'));
    expect(twinkling).toHaveLength(12);
    const glints = Array.from(container.querySelectorAll('.graveyard__twinkle'));
    expect(glints).toHaveLength(12);
    for (const glint of glints) {
      expect(glint).toHaveAttribute('data-motion', 'star');
      expect(glint.closest('svg')).toBeNull();
      expect(glint.closest('[aria-hidden="true"]')).not.toBeNull();
    }
  });

  it('Req 2.5, 2.6, 20.3: draws one moon with a core of 44 or more, a glow of 120 or more in the upper right and a breathing halo layer', () => {
    const { container } = render(<Harness />);
    const moon = must(container.querySelector('.graveyard__moon'));
    const core = must(
      Array.from(moon.children).find(
        (child) => child.tagName === 'circle' && !child.classList.contains('graveyard__crater'),
      ),
    );
    expect(numbers(core, 'r')).toBeGreaterThanOrEqual(44);
    expect(numbers(core, 'cx')).toBeGreaterThanOrEqual(360);
    expect(numbers(core, 'cy')).toBeLessThanOrEqual(110);
    const halo = must(moon.querySelector('.graveyard__moon-halo'));
    // The halo in the Scene is still; a stage layer over it breathes.
    expect(halo).not.toHaveAttribute('data-motion');
    const breath = must(container.querySelector('.graveyard__moon-breath'));
    expect(breath).toHaveAttribute('data-motion', 'moon-halo');
    expect(breath.closest('svg')).toBeNull();
    const glow = must(halo.querySelector('circle'));
    expect(numbers(glow, 'r')).toBeGreaterThanOrEqual(120);
    expect(referenced(container, glow.getAttribute('fill')).tagName.toLowerCase()).toBe(
      'radialgradient',
    );
    expect(moon.querySelectorAll('.graveyard__moon-halo')).toHaveLength(1);
  });

  it('Req 2.7: draws at least 2 bare trees of 6 or more branches and a fence of 12 or more pointed pickets on 2 rails', () => {
    const { container } = render(<Harness />);
    const trees = Array.from(container.querySelectorAll('.graveyard__tree'));
    expect(trees.length).toBeGreaterThanOrEqual(2);
    for (const tree of trees) {
      expect(tree.querySelectorAll('.graveyard__branch').length).toBeGreaterThanOrEqual(6);
    }
    const pickets = Array.from(container.querySelectorAll('path.graveyard__picket'));
    expect(pickets.length).toBeGreaterThanOrEqual(12);
    for (const picket of pickets) {
      // Pointed top: the path rises to one apex between two shoulders.
      expect(picket.getAttribute('d')).toMatch(
        /^M[-\d]+ [-\d]+ V[-\d]+ L[-\d]+ [-\d]+ L[-\d]+ [-\d]+ V/,
      );
    }
    expect(container.querySelectorAll('.graveyard__rail')).toHaveLength(2);
  });

  it('Req 2.8: draws one ground strip per row, 24 units above the row bottom and 2000 units past the edges', () => {
    const { container } = render(<Harness start={MANY_STATE} />);
    const strips = Array.from(container.querySelectorAll('.graveyard__ground'));
    expect(strips).toHaveLength(3);
    [196, 416, 636].forEach((top, row) => {
      const d = must(strips[row]).getAttribute('d') ?? '';
      expect(d.startsWith(`M-2000 ${String(top)} H-40`)).toBe(true);
      expect(d).toContain(`V${String(top + 2000)}`);
      expect(d).toContain('H2720');
    });
    const ground = must(container.querySelector('.graveyard__layer--ground'));
    expect(follows(ground, must(stones(container)[0]))).toBe(true);
  });

  it('Req 2.9: draws no hard-coded colour in the markup, only fragment references to gradients and filters', () => {
    const { container } = render(<Harness />);
    const markup = svgOf(container).outerHTML.replace(/url\(#[^)]*\)/g, '');
    expect(markup).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(markup).not.toMatch(/\b(rgb|rgba|hsl|hsla)\(/);
    expect(markup).not.toMatch(/stop-color|flood-color/);
  });

  it('Req 2.12, 11.1, 11.3: every Backdrop group is aria-hidden and the Scene has one title and one desc', () => {
    const { container } = render(<Harness />);
    const found = layers(container);
    expect(found).toHaveLength(6);
    for (const layer of found) {
      expect(layer).toHaveAttribute('aria-hidden', 'true');
      expect(layer.querySelector('title, desc')).toBeNull();
    }
    expect(svgOf(container).querySelectorAll('title')).toHaveLength(1);
    expect(svgOf(container).querySelectorAll('desc')).toHaveLength(1);
  });

  it('Req 12.3: the Scene holds at most 12 filter elements after the Backdrop and the stones are drawn', () => {
    const { container } = render(<Harness start={MANY_STATE} />);
    const filters = svgOf(container).querySelectorAll('filter');
    expect(filters.length).toBeGreaterThan(0);
    expect(filters.length).toBeLessThanOrEqual(12);
  });

  it('Req 3.1, 3.2: draws each stone as one path with data-size, data-shape and the stone gradient, inside its slot', () => {
    const { container } = render(<Harness />);
    const view = must(CSV_STATE.views[0]);
    const paths = Array.from(container.querySelectorAll('path.graveyard__stone'));
    expect(paths).toHaveLength(view.tombstones.length);
    const sizes = paths.map((path) => numbers(path, 'data-size'));
    const layout = layoutTombstones(
      sizes,
      sizes.map(() => 0),
    );
    paths.forEach((path, index) => {
      const slot = must(layout.slots[index]);
      expect(['rounded', 'cross', 'obelisk']).toContain(path.getAttribute('data-shape'));
      const gradient = referenced(container, path.getAttribute('fill'));
      const stops = Array.from(gradient.querySelectorAll('stop'));
      expect(stops.map((stop) => stop.getAttribute('class'))).toEqual([
        'graveyard__stop graveyard__stop--stone-top',
        'graveyard__stop graveyard__stop--stone-bottom',
      ]);
      expect(gradient.getAttribute('y1')).toBe('0');
      expect(gradient.getAttribute('y2')).toBe('1');
      expect(gradient.getAttribute('x1')).toBe(gradient.getAttribute('x2'));
      // The bottom edge is the bottom of the slot, and no coordinate leaves the slot rectangle.
      const d = path.getAttribute('d') ?? '';
      const points = Array.from(d.matchAll(/[ML](-?\d+) (-?\d+)/g), (match) => [
        Number(match[1]),
        Number(match[2]),
      ]);
      expect(points.length).toBeGreaterThan(0);
      for (const [px, py] of points) {
        expect(px).toBeGreaterThanOrEqual(slot.x);
        expect(px).toBeLessThanOrEqual(slot.x + slot.width);
        expect(py).toBeGreaterThanOrEqual(slot.y);
        expect(py).toBeLessThanOrEqual(slot.y + slot.height);
      }
      expect(sizes[index]).toBe(slot.height);
    });
  });

  it('Req 3.3: data-shape is the Tombstone_Shape of the normalised description of that stone', () => {
    const { container } = render(<Harness />);
    const view = must(CSV_STATE.views[0]);
    const paths = Array.from(container.querySelectorAll('path.graveyard__stone'));
    view.tombstones.forEach((stone, index) => {
      expect(must(paths[index]).getAttribute('data-shape')).toBe(
        tombstoneShape(stone.normalisedDescription),
      );
    });
  });

  it('Req 3.5, 3.10: every stone has 1 or 2 cracks and one moss patch, all inside the labelled group', () => {
    const { container } = render(<Harness />);
    const view = must(CSV_STATE.views[0]);
    const groups = stones(container);
    expect(groups).toHaveLength(view.tombstones.length);
    groups.forEach((group, index) => {
      const stone = must(view.tombstones[index]);
      expect(group.querySelectorAll('.graveyard__crack')).toHaveLength(
        crackCount(stone.normalisedDescription),
      );
      expect(group.querySelectorAll('.graveyard__moss')).toHaveLength(1);
    });
  });

  it('Req 3.6: draws RIP in a text with class graveyard__rip from size 72 and never gives it the epitaph class', () => {
    const { container } = render(<Harness start={MANY_STATE} />);
    let withRip = 0;
    let without = 0;
    for (const group of stones(container)) {
      const size = numbers(must(group.querySelector('.graveyard__stone')), 'data-size');
      const rip = group.querySelectorAll('text.graveyard__rip');
      if (size >= RIP_MIN_SIZE) {
        expect(rip).toHaveLength(1);
        expect(must(rip[0]).textContent).toBe('RIP');
        expect(must(rip[0])).not.toHaveClass('graveyard__epitaph');
        withRip += 1;
      } else {
        expect(rip).toHaveLength(0);
        without += 1;
      }
    }
    expect(withRip).toBeGreaterThan(0);
    // The 12 drawn stones include small ones: the smallest size is drawn without RIP.
    expect(withRip + without).toBe(12);
  });

  it('Req 3.7: keeps the two epitaph lines above the stone, cracks, moss and RIP in the drawing order', () => {
    const { container } = render(<Harness />);
    for (const group of stones(container)) {
      const epitaphs = Array.from(group.querySelectorAll('text.graveyard__epitaph'));
      expect(epitaphs).toHaveLength(2);
      const before = [
        ...Array.from(group.querySelectorAll('.graveyard__stone')),
        ...Array.from(group.querySelectorAll('.graveyard__crack')),
        ...Array.from(group.querySelectorAll('.graveyard__moss')),
        ...Array.from(group.querySelectorAll('.graveyard__rip')),
      ];
      for (const layer of before) {
        for (const epitaph of epitaphs) expect(follows(layer, epitaph)).toBe(true);
      }
      expect(must(epitaphs[1]).textContent).toMatch(/^seen \d+ months?$/);
    }
  });

  it('Req 3.9: keeps the role, tabindex and Module 2 label of every Tombstone group', () => {
    const { container } = render(<Harness />);
    const view = must(CSV_STATE.views[0]);
    stones(container).forEach((group, index) => {
      const stone = must(view.tombstones[index]);
      expect(group).toHaveAttribute('role', 'img');
      expect(group).toHaveAttribute('tabindex', '0');
      expect(group.getAttribute('aria-label')).toMatch(
        new RegExp(
          `^${stone.name}, seen \\d+ months?, [\\d.]+ USD spent, (haunted by a ghost|no ghost)$`,
        ),
      );
    });
    expect(
      screen.getByLabelText(/^Moonlight Cloud Storage, seen \d+ months?, [\d.]+ USD spent, /),
    ).toBeInTheDocument();
  });

  it('Req 3.10, 11.1: the cracks, moss, shade and texture add no role, no name and no title', () => {
    const { container } = render(<Harness />);
    for (const group of stones(container)) {
      const art = must(group.querySelector('.graveyard__stone-art'));
      expect(art).toHaveAttribute('aria-hidden', 'true');
      expect(art.querySelectorAll('[role], [aria-label], title, desc, text')).toHaveLength(0);
      const rip = group.querySelector('.graveyard__rip');
      if (rip !== null) expect(rip).toHaveAttribute('aria-hidden', 'true');
    }
  });

  it('Req 12.12: two Scenes on one page share no id', () => {
    const first = render(<Harness />);
    const second = render(<Harness />);
    // Only the ids inside the Scene count: the Module 2 heading and inputs outside it have their own.
    const ids = [first.container, second.container].flatMap((root) =>
      Array.from(svgOf(root).querySelectorAll('[id]'), (element) => element.id),
    );
    expect(ids.length).toBeGreaterThan(10);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('Req 2.12, 3.2: keeps the Scene the first svg, its label and every Module 2 text', () => {
    const { container } = render(<Harness />);
    const svg = svgOf(container);
    expect(svg).toHaveAttribute('role', 'img');
    expect(svg).toHaveAttribute(
      'aria-label',
      expect.stringMatching(/^Graveyard with \d+ tombstones/),
    );
    expect(screen.getByText('Ghosts haunting you: 3')).toBeInTheDocument();
    expect(container.querySelectorAll('.graveyard__ghost')).toHaveLength(3);
  });
});

import { mistTable } from './mist-table';

// The Scene is heavy to render in jsdom, and these cases type budgets that re-render it.
describe('03-atmosphere real fog', { timeout: 20000 }, () => {
  // Five recurring charges over three months plus four one-off places: 9 stones in 3 rows, 5 Ghosts.
  const BIG_TEXT = [
    'Date,Description,Amount',
    ...['01', '02', '03'].flatMap((month) =>
      ['Rune', 'Sable', 'Thorn', 'Umber', 'Vesper'].map(
        (name) => `2026-${month}-05,${name} Club,-10.00`,
      ),
    ),
    ...['Wisp', 'Yarrow', 'Zephyr', 'Quill'].map(
      (name, index) => `2026-03-1${String(index)},${name} Shop,-${String(20 + index)}.00`,
    ),
  ].join('\n');
  const BIG_STATE = seanceFrom({ type: 'summon', text: BIG_TEXT });

  function must<T>(value: T | null | undefined): T {
    if (value === null || value === undefined) throw new Error('expected a value');
    return value;
  }

  function follows(first: Element, second: Element): boolean {
    return (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
  }

  function referenced(container: HTMLElement, value: string | null): Element {
    const id = /^url\(#([^)]+)\)$/.exec(value ?? '')?.[1];
    return must(container.querySelector(`[id="${String(id)}"]`));
  }

  // Owner revision 6: every mist sheet is a stage layer of its own, outside the Scene svg.
  function mistLayers(container: HTMLElement): Element[] {
    return Array.from(container.querySelectorAll('g.graveyard__mist'));
  }

  function shafts(container: HTMLElement): Element[] {
    return Array.from(container.querySelectorAll('.graveyard__shaft'));
  }

  function smil(container: HTMLElement): Element[] {
    return Array.from(container.querySelectorAll('animate, animateTransform, animateMotion'));
  }

  // The budget text (major units, two decimals) that gives about this Fog_Level for the state.
  function budgetFor(state: AppState, percent: number): string {
    const total = must(state.views[0]).latestMonthTotal;
    const minor = Math.floor((total * 100) / percent);
    return `${String(Math.floor(minor / 100))}.${String(minor % 100).padStart(2, '0')}`;
  }

  async function setBudget(user: User, text: string): Promise<void> {
    const box = screen.getByRole('textbox', { name: 'Monthly budget (USD)' });
    await user.clear(box);
    await user.type(box, text);
  }

  function numberAttr(element: Element, name: string): number {
    return Number(element.getAttribute(name));
  }

  function fogLevelOf(container: HTMLElement): number {
    return Number(must(container.querySelector('.graveyard__fog')).getAttribute('data-fog-level'));
  }

  function mockReducedMotion(matches: boolean): void {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: (query: string) => ({
        matches: matches && query.includes('reduced-motion'),
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }),
    });
  }

  afterEach(() => {
    Reflect.deleteProperty(window, 'matchMedia');
  });

  it('Req 4.7, 4.12, 13.5: the number of mist groups and their fill-opacity follow the budget, and a layer that stays is not remounted', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    expect(Number(svgOf(container).getAttribute('viewBox')?.split(' ')[3])).toBeLessThanOrEqual(
      440,
    );
    await setBudget(user, '99999999');
    expect(fogLevelOf(container)).toBe(0);
    expect(mistLayers(container)).toHaveLength(1);
    expect(mistLayers(container)[0]).toHaveAttribute('fill-opacity', '0.04');
    const first = must(mistLayers(container)[0]);

    await setBudget(user, budgetFor(CSV_STATE, 40));
    expect(mistLayers(container)).toHaveLength(3);
    await setBudget(user, '0.01');
    expect(fogLevelOf(container)).toBe(100);
    expect(mistLayers(container)).toHaveLength(5);
    expect(mistLayers(container)[4]).toHaveAttribute('fill-opacity', '0.44');
    expect(mistLayers(container)[0]).toBe(first);
    expect(first).toHaveAttribute('fill-opacity', '0.44');
  });

  it('Req 4.7, 4.8, 4.9, 4.20: every mist layer is aria-hidden, holds one sheet with its own turbulence filter, and the fog filters stay within 7', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    await setBudget(user, '0.01');
    const layers = mistLayers(container);
    expect(layers).toHaveLength(5);
    const filterIds = new Set<string>();
    layers.forEach((layer, index) => {
      expect(layer).toHaveAttribute('aria-hidden', 'true');
      expect(layer).toHaveAttribute('data-layer', String(index));
      expect(layer.querySelectorAll('filter')).toHaveLength(1);
      expect(layer.querySelectorAll('rect.fog-sheet')).toHaveLength(1);
      const sheet = must(layer.querySelector('rect.fog-sheet'));
      const filter = must(layer.querySelector('filter'));
      filterIds.add(filter.id);
      expect(sheet.getAttribute('filter')).toBe(`url(#${filter.id})`);
      // 360 units past both sides, over the lowest 55 percent of the Scene.
      expect(numberAttr(sheet, 'x')).toBe(-360);
      expect(numberAttr(sheet, 'width')).toBe(720 + 720);
      const height = Number(svgOf(container).getAttribute('viewBox')?.split(' ')[3]);
      expect(numberAttr(sheet, 'y') + numberAttr(sheet, 'height')).toBe(height);
      expect(numberAttr(sheet, 'height')).toBe(Math.round(height * 0.55));
      const noise = must(filter.querySelector('feTurbulence'));
      expect(noise).toHaveAttribute('type', 'fractalNoise');
      expect([3, 4]).toContain(numberAttr(noise, 'numOctaves'));
      expect(filter.querySelector('feColorMatrix')).toHaveAttribute('type', 'matrix');
      expect(filter.querySelector('feComposite')).toHaveAttribute('operator', 'in');
      const last = must(filter.lastElementChild);
      expect(last.tagName.toLowerCase()).toBe('fegaussianblur');
      expect(numberAttr(last, 'stdDeviation')).toBeGreaterThanOrEqual(2);
      expect(numberAttr(last, 'stdDeviation')).toBeLessThanOrEqual(4);
    });
    expect(filterIds.size).toBe(5);
    const fogFilters = container.querySelectorAll(
      '.graveyard__mist filter, .graveyard__ground-fog filter, .graveyard__shafts filter',
    );
    expect(fogFilters.length).toBeLessThanOrEqual(7);
    expect(svgOf(container).querySelectorAll('filter').length).toBeLessThanOrEqual(12);
  });

  it('Req 4.18, 20.3: no turbulence ever animates (no Churn, no SMIL); each mist sheet drifts as a stage layer of its own, and holds still under reduced motion', async () => {
    const user = userEvent.setup();
    const { container, unmount } = render(<Harness />);
    await setBudget(user, '0.01');
    expect(smil(container)).toHaveLength(0);
    mistLayers(container).forEach((layer, index) => {
      const box = must(layer.closest('div.graveyard-layer'));
      expect(box).toHaveClass(`fog-sheet--layer-${String(index)}`);
      expect(box).toHaveAttribute('data-motion', 'mist');
      expect(box).toHaveAttribute('aria-hidden', 'true');
      expect(box.querySelectorAll('svg')).toHaveLength(1);
      // The sheet itself never moves: only its layer box does.
      expect(must(layer.querySelector('rect.fog-sheet'))).not.toHaveAttribute('data-motion');
    });
    expect(svgOf(container).contains(must(mistLayers(container)[0]))).toBe(false);
    unmount();

    mockReducedMotion(true);
    const reduced = render(<Harness />);
    await setBudget(user, '0.01');
    expect(mistLayers(reduced.container)).toHaveLength(5);
    expect(smil(reduced.container)).toHaveLength(0);
    expect(reduced.container.querySelectorAll('.graveyard__stage [data-motion]')).toHaveLength(0);
  });

  it('Req 4.11, 20.7: the Module 2 fog rectangle keeps its attributes and its place before the epitaphs, and its mist rises from the ground', () => {
    const { container } = render(<Harness />);
    const fog = must(container.querySelector('rect.graveyard__fog'));
    expect(fog).toHaveAttribute('fill-opacity');
    expect(fog).toHaveAttribute('data-fog-level');
    expect(fog.getAttribute('style')).toBeNull();
    const gradient = referenced(container, fog.getAttribute('fill'));
    expect(gradient.tagName.toLowerCase()).toBe('lineargradient');
    const stops = Array.from(gradient.querySelectorAll('stop'));
    expect(stops.length).toBeGreaterThanOrEqual(2);
    for (const stop of stops) expect(stop).toHaveClass('graveyard__stop--grave-mist');
    // Clear in the sky, thickest at the ground.
    expect(stops[0]).toHaveAttribute('stop-opacity', '0');
    expect(stops[stops.length - 1]).toHaveAttribute('stop-opacity', '1');
    for (const epitaph of Array.from(container.querySelectorAll('.graveyard__epitaph'))) {
      expect(follows(fog, epitaph)).toBe(true);
    }
  });

  it('Req 2.1, 4.7, 4.13: the drawing order is ground, fog rectangle, ground fog, mist layers, then the stones and epitaphs', () => {
    const { container } = render(<Harness />);
    const ground = must(container.querySelector('.graveyard__layer--ground'));
    const fog = must(container.querySelector('.graveyard__fog'));
    const groundFog = must(container.querySelector('.graveyard__ground-fog'));
    const layers = mistLayers(container);
    expect(follows(ground, fog)).toBe(true);
    expect(follows(fog, groundFog)).toBe(true);
    expect(follows(groundFog, must(layers[0]))).toBe(true);
    layers.forEach((layer, index) => {
      if (index > 0) expect(follows(must(layers[index - 1]), layer)).toBe(true);
    });
    const stone = must(container.querySelector('.graveyard__tombstone'));
    expect(follows(must(layers[layers.length - 1]), stone)).toBe(true);
    for (const epitaph of Array.from(container.querySelectorAll('.graveyard__epitaph'))) {
      expect(follows(must(layers[layers.length - 1]), epitaph)).toBe(true);
    }
  });

  it('Req 4.13: one aria-hidden ground fog covers the lowest 70 units of every row, with a mask, one filter and horizontal streaks', () => {
    const { container } = render(<Harness start={BIG_STATE} />);
    const groundFogs = container.querySelectorAll('.graveyard__ground-fog');
    expect(groundFogs).toHaveLength(1);
    const group = must(groundFogs[0]);
    expect(group).toHaveAttribute('aria-hidden', 'true');
    const rects = Array.from(group.querySelectorAll('rect.fog-sheet'));
    expect(rects).toHaveLength(3);
    rects.forEach((rect, row) => {
      expect(numberAttr(rect, 'height')).toBe(70);
      expect(numberAttr(rect, 'y') + 70).toBe((row + 1) * 220);
      expect(rect.getAttribute('mask')).toMatch(/^url\(#.+\)$/);
    });
    expect(group.querySelectorAll('filter')).toHaveLength(1);
    expect(group.querySelectorAll('mask')).toHaveLength(1);
    const noise = must(group.querySelector('feTurbulence'));
    const [horizontal, vertical] = (noise.getAttribute('baseFrequency') ?? '')
      .split(' ')
      .map(Number);
    expect(must(vertical) / must(horizontal)).toBeGreaterThanOrEqual(3);
    const level = fogLevelOf(container);
    expect(Number(group.getAttribute('fill-opacity'))).toBe((100 + 3 * level) / 1000);
    expect(must(group.querySelector('stop')).getAttribute('stop-opacity')).toBe('0');
  });

  it('Req 4.3, 4.13: the fill-opacity of the mist and the ground fog comes from the Mist_Table at the shown Fog_Level', () => {
    const { container } = render(<Harness />);
    const level = fogLevelOf(container);
    const table = mistTable(level);
    expect(Number(must(mistLayers(container)[0]).getAttribute('fill-opacity'))).toBe(
      table.layerOpacity,
    );
    expect(
      Number(must(container.querySelector('.graveyard__ground-fog')).getAttribute('fill-opacity')),
    ).toBe(table.groundOpacity);
  });

  it('Req 4.15: shafts appear from Fog_Level 70 (2) and 90 (3), between layer 1 and layer 2, aria-hidden, with the table opacity', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    await setBudget(user, budgetFor(CSV_STATE, 65));
    expect(fogLevelOf(container)).toBeLessThan(70);
    expect(shafts(container)).toHaveLength(0);

    await setBudget(user, budgetFor(CSV_STATE, 75));
    const middle = fogLevelOf(container);
    expect(middle).toBeGreaterThanOrEqual(70);
    expect(middle).toBeLessThan(90);
    expect(shafts(container)).toHaveLength(2);

    await setBudget(user, '0.01');
    const found = shafts(container);
    expect(found).toHaveLength(3);
    // Req 20.3: the shafts breathe together, as one stage layer.
    expect(must(container.querySelector('.graveyard-layer--shafts'))).toHaveAttribute(
      'data-motion',
      'shafts',
    );
    for (const shaft of found) {
      expect(shaft).toHaveAttribute('aria-hidden', 'true');
      expect(shaft).not.toHaveAttribute('data-motion');
      expect(Number(shaft.getAttribute('fill-opacity'))).toBe(mistTable(100).shaftOpacity);
      expect(shaft.getAttribute('fill')).toMatch(/^url\(#.+\)$/);
      expect(shaft.getAttribute('filter')).toMatch(/^url\(#.+\)$/);
    }
    const layers = mistLayers(container);
    const group = must(container.querySelector('.graveyard__shafts'));
    expect(follows(must(layers[1]), group)).toBe(true);
    expect(follows(group, must(layers[2]))).toBe(true);
    expect(container.querySelectorAll('.graveyard__shafts filter')).toHaveLength(1);
  });

  it('Req 4.17: three rows with five or more roaming Ghosts use the "minimal" tier: 3 layers, 1 shaft, no echo', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness start={BIG_STATE} />);
    expect(screen.getByText('Ghosts haunting you: 5')).toBeInTheDocument();
    await setBudget(user, '0.01');
    expect(fogLevelOf(container)).toBe(100);
    expect(mistLayers(container)).toHaveLength(3);
    expect(shafts(container)).toHaveLength(1);
    expect(container.querySelectorAll('[data-motion="echo"]')).toHaveLength(0);
  });

  it('Req 4.17: three rows with no Ghost use the "reduced" tier: 4 layers and 3 shafts', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness start={MANY_STATE} />);
    expect(screen.getByText('Ghosts haunting you: 0')).toBeInTheDocument();
    await setBudget(user, '0.01');
    expect(mistLayers(container)).toHaveLength(4);
    expect(shafts(container)).toHaveLength(3);
  });

  it('Req 4.18, 11.4: under reduced motion the mist is drawn static at its table opacity, with no SMIL element', () => {
    mockReducedMotion(true);
    const { container } = render(<Harness />);
    const layers = mistLayers(container);
    expect(layers.length).toBeGreaterThan(0);
    expect(Number(must(layers[0]).getAttribute('fill-opacity'))).toBe(
      mistTable(fogLevelOf(container)).layerOpacity,
    );
    expect(smil(container)).toHaveLength(0);
  });

  it('Req 12.2, 12.12, 20.3, 20.14: the fog moves at most 7 stage layers (5 mist, ground fog, shafts) and every id of the stage is unique', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    await setBudget(user, '0.01');
    const fogMotion = container.querySelectorAll(
      '.graveyard-layer--mist[data-motion], .graveyard-layer--ground-fog[data-motion], .graveyard-layer--shafts[data-motion]',
    );
    expect(fogMotion).toHaveLength(5 + 1 + 1);
    // The Scene svg itself holds no moving element at all.
    expect(svgOf(container).querySelectorAll('[data-motion]')).toHaveLength(0);
    const ids = Array.from(
      must(container.querySelector('.graveyard__stage')).querySelectorAll('[id]'),
      (element) => element.id,
    );
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('Req 4.1, 11.1, 11.11: the fog stays text as well: the level is in the summary and the label, and the fog groups hold no title or text', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    await setBudget(user, '0.01');
    expect(screen.getByText('Fog 100% of budget')).toBeInTheDocument();
    expect(svgOf(container)).toHaveAttribute(
      'aria-label',
      expect.stringContaining('fog 100% of budget'),
    );
    const decoration = container.querySelectorAll(
      '.graveyard__mist, .graveyard__ground-fog, .graveyard__shafts',
    );
    for (const group of Array.from(decoration)) {
      expect(group.querySelector('title, desc, text')).toBeNull();
    }
  });
});
