import { createContext, useContext, useSyncExternalStore } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { createVoicePlayer } from './voice-engine';
import type { VoicePlayer } from './voice-engine';
import { loadBundledSample } from './sample-loader';

export function browserAudioContext(): AudioContext | null {
  return typeof window.AudioContext === 'function' ? new window.AudioContext() : null;
}

// One player for the whole app, so the mute choice holds on both pages. It creates no audio
// context until the first cue.
const APP_PLAYER: VoicePlayer = createVoicePlayer(browserAudioContext, loadBundledSample);

const VoiceContext = createContext<VoicePlayer>(APP_PLAYER);

// Tests pass a player built on a fake audio context.
export function VoiceProvider({
  player,
  children,
}: {
  readonly player: VoicePlayer;
  readonly children: ReactNode;
}): ReactElement {
  return <VoiceContext.Provider value={player}>{children}</VoiceContext.Provider>;
}

export function useVoice(): VoicePlayer {
  return useContext(VoiceContext);
}

export function useMuted(): boolean {
  const player = useVoice();
  return useSyncExternalStore(player.subscribe, player.isMuted, player.isMuted);
}
