import { useReducer } from 'react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VoiceProvider } from '../audio/voice';
import type { VoicePlayer } from '../audio/voice-engine';
import { VOICE_RECIPES, voiceSeconds } from '../audio/voice-recipes';
import type { VoiceCue } from '../audio/voice-recipes';
import { GhostGuide } from '../guide/GhostGuide';
import { appStateReducer, initialState } from '../state/app-state';
import type { AppState } from '../state/app-state';
import { FIREFLY_COUNT } from './calm-plan';
import { GraveyardView } from './GraveyardView';

// Owner revision 7: the calm ending, the banish voice, the guide ghost and the phone layout.

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(window, 'matchMedia');
});

const CSV_STATE = appStateReducer(initialState(), { type: 'load-sample', sample: 'csv' });

interface FakePlayer extends VoicePlayer {
  readonly cues: VoiceCue[];
}

function fakePlayer(): FakePlayer {
  const cues: VoiceCue[] = [];
  return {
    cues,
    cue: (name) => {
      cues.push(name);
    },
    setMuted: () => undefined,
    isMuted: () => false,
    subscribe: () => () => undefined,
  };
}

function Harness({
  start = CSV_STATE,
  player = fakePlayer(),
}: {
  readonly start?: AppState;
  readonly player?: VoicePlayer;
}): ReactElement {
  const [state, dispatch] = useReducer(appStateReducer, start);
  return (
    <VoiceProvider player={player}>
      <GraveyardView state={state} dispatch={dispatch} />
    </VoiceProvider>
  );
}

function mockMedia(matching: (query: string) => boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: matching(query),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
  });
}

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('expected a value');
  return value;
}

async function banishAll(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  for (const button of screen.getAllByRole('button', { name: /^Banish / })) {
    await user.click(button);
  }
}

describe('03-atmosphere calm ending', { timeout: 20000 }, () => {
  it('Req 21.1, 21.2: banishing every ghost calms the stage and 12 aria-hidden fireflies rise', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    const stage = (): Element => must(container.querySelector('.graveyard__stage'));
    expect(stage()).not.toHaveClass('graveyard__stage--calm');
    expect(container.querySelector('.graveyard-fireflies')).toBeNull();
    await banishAll(user);
    expect(stage()).toHaveClass('graveyard__stage--calm');
    const flies = Array.from(container.querySelectorAll<HTMLElement>('.graveyard-firefly'));
    expect(flies).toHaveLength(FIREFLY_COUNT);
    expect(must(container.querySelector('.graveyard-fireflies'))).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    for (const fly of flies) {
      expect(fly).toHaveAttribute('data-motion', 'firefly');
      expect(fly.style.getPropertyValue('--fly-seconds')).toMatch(/^(9|1[0-5])s$/);
      expect(fly.closest('svg')).toBeNull();
    }
    // The text equivalent of the calm scene is the guide line and the full Soul Score.
    expect(screen.getByText('Soul Score: 100')).toBeInTheDocument();
  });

  it('Req 21.1: bringing one ghost back ends the calm at once and the fireflies leave', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    await banishAll(user);
    await user.click(screen.getByRole('button', { name: /^Bring back Gloom Gym,/ }));
    expect(must(container.querySelector('.graveyard__stage'))).not.toHaveClass(
      'graveyard__stage--calm',
    );
    expect(container.querySelectorAll('.graveyard-firefly')).toHaveLength(0);
  });

  it('Req 21.3: the calm keeps the data: the fog level, its opacity and the blood moon stay as they were', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    const fog = (): Element => must(container.querySelector('rect.graveyard__fog'));
    const before = [fog().getAttribute('data-fog-level'), fog().getAttribute('fill-opacity')];
    const blood = must(container.querySelector('.graveyard__stage')).classList.contains(
      'graveyard__stage--blood',
    );
    await banishAll(user);
    expect([fog().getAttribute('data-fog-level'), fog().getAttribute('fill-opacity')]).toEqual(
      before,
    );
    expect(
      must(container.querySelector('.graveyard__stage')).classList.contains(
        'graveyard__stage--blood',
      ),
    ).toBe(blood);
  });

  it('Req 21.3, 11.4: under reduced motion the fireflies hold still with no data-motion', async () => {
    mockMedia((query) => query.includes('reduced-motion'));
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    await banishAll(user);
    const flies = container.querySelectorAll('.graveyard-firefly');
    expect(flies).toHaveLength(FIREFLY_COUNT);
    expect(container.querySelectorAll('.graveyard__stage [data-motion]')).toHaveLength(0);
  });

  it('Req 21.1: a graveyard with no ghosts never calms', () => {
    const quiet = appStateReducer(initialState(), {
      type: 'summon',
      text: 'Date,Description,Amount\n2026-01-03,Crypt Cafe,-5.00',
    });
    const { container } = render(<Harness start={quiet} />);
    expect(container.querySelector('.graveyard__stage--calm')).toBeNull();
  });
});

describe('03-atmosphere banish voice', { timeout: 20000 }, () => {
  it('Req 21.6: each banish cues the banish voice once, and a bring back cues nothing', async () => {
    const user = userEvent.setup();
    const player = fakePlayer();
    render(<Harness player={player} />);
    expect(player.cues).toEqual([]);
    await user.click(screen.getByRole('button', { name: /^Banish Gloom Gym,/ }));
    expect(player.cues).toEqual(['banish']);
    await user.click(screen.getByRole('button', { name: /^Bring back Gloom Gym,/ }));
    expect(player.cues).toEqual(['banish']);
    await user.click(screen.getByRole('button', { name: /^Banish Spectral Streaming,/ }));
    expect(player.cues).toEqual(['banish', 'banish']);
  });

  it('Req 21.6: the banish voice is the short laugh sped up into a shriek, panned left to right and cut at 2.4 seconds', () => {
    const recipe = VOICE_RECIPES.banish;
    expect(recipe.layers.map((layer) => layer.rate)).toEqual([1.35, 1.7]);
    for (const layer of recipe.layers) {
      expect(layer.sample).toBe('realm-laugh');
      expect(layer.gain).toBeLessThanOrEqual(1);
    }
    const [first, second] = recipe.layers;
    expect(first?.pan).toBeLessThan(0);
    expect(second?.pan).toBeGreaterThan(0);
    expect(recipe.reverbSeconds).toBe(3.6);
    expect(recipe.maxSeconds).toBe(2.4);
    expect(voiceSeconds(recipe)).toBeLessThanOrEqual(2.4);
    expect(recipe.drone).toBe(false);
  });
});

describe('03-atmosphere guide ghost', () => {
  it('Req 7.1, 7.4, 7.5, 21.4: the guide is one aria-hidden svg with the spectre, two dark sockets and a mouth, outside the status line', () => {
    const { container } = render(<GhostGuide guideState="summon" ghostCount={0} />);
    const svgs = container.querySelectorAll('svg');
    expect(svgs).toHaveLength(1);
    const svg = must(svgs[0]);
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveClass('ghost-guide__figure');
    expect(svg).toHaveAttribute('data-motion', 'float');
    expect(svg.querySelector('.ghost-figure--spectre')).not.toBeNull();
    expect(svg.querySelectorAll('.ghost-socket')).toHaveLength(2);
    expect(svg.querySelector('.ghost-mouth')).not.toBeNull();
    expect(screen.getByRole('status').querySelector('svg')).toBeNull();
  });

  it('Req 7.2, 11.4: the guide floats, and holds still under reduced motion', () => {
    mockMedia((query) => query.includes('reduced-motion'));
    const { container } = render(<GhostGuide guideState="summon" ghostCount={0} />);
    expect(must(container.querySelector('svg'))).not.toHaveAttribute('data-motion');
    expect(container.querySelector('[data-motion]')).toBeNull();
  });

  it('Req 12.12: two guides on one page share no id', () => {
    const { container } = render(
      <>
        <GhostGuide guideState="summon" ghostCount={0} />
        <GhostGuide guideState="summon" ghostCount={0} />
      </>,
    );
    const ids = Array.from(container.querySelectorAll('[id]'), (element) => element.id);
    expect(ids.length).toBeGreaterThan(4);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('03-atmosphere phone layout', { timeout: 20000 }, () => {
  it('Req 21.7: on a phone the graveyard draws 2 columns, so the Scene is 360 units wide and its stones keep their size', () => {
    mockMedia((query) => query.includes('max-width: 640px'));
    const { container } = render(<Harness />);
    const svg = must(container.querySelector('svg.graveyard__svg'));
    const [, , width, height] = (svg.getAttribute('viewBox') ?? '').split(' ').map(Number);
    expect(width).toBe(360);
    // Six stones in two columns: three rows of 220 units.
    expect(height).toBe(660);
    const stones = container.querySelectorAll('.graveyard__tombstone');
    expect(stones).toHaveLength(6);
    expect(must(container.querySelector('svg.graveyard__stones'))).toHaveAttribute(
      'viewBox',
      svg.getAttribute('viewBox'),
    );
    // The right tree and its watcher follow the right edge of the narrow Scene.
    const trees = container.querySelectorAll('.graveyard__tree');
    expect(trees[1]).toHaveAttribute('transform', 'translate(-360 0)');
    expect(screen.getAllByRole('img', { name: /^Ghost haunting / })).toHaveLength(3);
  });

  it('Req 21.7: on a wide screen the graveyard keeps its 4 columns', () => {
    const { container } = render(<Harness />);
    const viewBox = must(container.querySelector('svg.graveyard__svg')).getAttribute('viewBox');
    expect(viewBox?.split(' ')[2]).toBe('720');
  });
});
