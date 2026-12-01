import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { useLandingLaugh } from './use-landing-laugh';
import type { AudioContextFactory } from './use-landing-laugh';
import { FakeAudioContext } from './audio.testkit';
import type { FakeContextOptions } from './audio.testkit';
import { LandingScreen } from '../LandingScreen';

afterEach(cleanup);

function Laugher({ factory }: { readonly factory: AudioContextFactory }): ReactElement {
  useLandingLaugh(factory);
  return <p>landing</p>;
}

function setup(options: FakeContextOptions): {
  readonly context: FakeAudioContext;
  readonly factory: AudioContextFactory;
} {
  const context = new FakeAudioContext(options);
  return { context, factory: () => context.asAudioContext() };
}

// Resolves the pending resume() promises inside act.
async function flush(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe('03-atmosphere landing laugh', () => {
  it('Req 17.1: plays at once when the browser allows sound on load', async () => {
    const { context, factory } = setup({ startRunning: true });
    render(<Laugher factory={factory} />);
    await flush();
    expect(context.sources().length).toBeGreaterThan(0);
  });

  it('Req 17.2: waits while the browser blocks sound, then plays at the first tap or key press', async () => {
    const { context, factory } = setup({ allowResume: false });
    render(<Laugher factory={factory} />);
    await flush();
    expect(context.resumeCalls).toBe(1);
    expect(context.sources()).toHaveLength(0);
    // The visitor presses a key: the browser now lets the context start.
    context.allowResume = true;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    await flush();
    const count = context.sources().length;
    expect(count).toBeGreaterThan(0);
    // A second tap plays nothing more: the laugh plays once per visit.
    window.dispatchEvent(new Event('pointerdown'));
    await flush();
    expect(context.sources()).toHaveLength(count);
  });

  it('Req 17.3: closes the context when the laugh ends, and at once if it never played', async () => {
    const playing = setup({ startRunning: true });
    render(<Laugher factory={playing.factory} />);
    await flush();
    const tail = playing.context.sources().find((source) => source.onended !== null);
    expect(tail).toBeDefined();
    expect(playing.context.closeCalls).toBe(0);
    act(() => {
      tail?.onended?.();
    });
    expect(playing.context.closeCalls).toBe(1);
    cleanup();

    const blocked = setup({ allowResume: false });
    const { unmount } = render(<Laugher factory={blocked.factory} />);
    await flush();
    unmount();
    expect(blocked.context.closeCalls).toBe(1);
    // After leaving, a key press no longer resumes the old context.
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(blocked.context.resumeCalls).toBe(1);
  });

  it('Req 17.4: a browser without the Web Audio API shows the page in silence', () => {
    const { getByText } = render(<Laugher factory={() => null} />);
    expect(getByText('landing')).toBeInTheDocument();
  });

  it('Req 17.1, 17.5: the landing page itself starts the laugh and shows no sound control', async () => {
    const { context, factory } = setup({ startRunning: true });
    const { container } = render(<LandingScreen createAudio={factory} onEnter={() => undefined} />);
    await flush();
    expect(context.sources().length).toBeGreaterThan(0);
    expect(container.querySelectorAll('button')).toHaveLength(1);
  });
});
