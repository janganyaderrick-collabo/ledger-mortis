import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SoundToggle } from './SoundToggle';
import { VoiceProvider } from './voice';
import { createVoicePlayer } from './voice-engine';
import { FakeAudioContext } from './audio.testkit';
import { LandingScreen } from '../LandingScreen';

afterEach(cleanup);

function fakePlayer() {
  const context = new FakeAudioContext({ startRunning: true });
  const player = createVoicePlayer(
    () => context.asAudioContext(),
    () => Promise.resolve({ duration: 8 } as unknown as AudioBuffer),
  );
  return { context, player };
}

describe('03-atmosphere sound control', () => {
  it('Req 17.11: a real toggle button with a fixed name and aria-pressed for the mute state', async () => {
    const user = userEvent.setup();
    const { player } = fakePlayer();
    render(
      <VoiceProvider player={player}>
        <SoundToggle />
      </VoiceProvider>,
    );
    const button = screen.getByRole('button', { name: 'Mute the ghosts' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    await user.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(player.isMuted()).toBe(true);
    button.focus();
    await user.keyboard(' ');
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('Req 17.1, 14.6: the landing page cues the gate voice when it opens', async () => {
    const { context, player } = fakePlayer();
    render(
      <VoiceProvider player={player}>
        <LandingScreen onEnter={() => undefined} />
      </VoiceProvider>,
    );
    for (let index = 0; index < 20; index += 1) await Promise.resolve();
    expect(context.sources().some((source) => source.kind === 'buffer-source')).toBe(true);
    expect(screen.getByRole('button', { name: 'Mute the ghosts' })).toBeInTheDocument();
  });
});
