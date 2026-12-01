import { useEffect } from 'react';
import { playGhostLaugh } from './ghost-laugh';

// Browsers block sound until the visitor interacts with the page (the autoplay policy). So the
// laugh is tried at once when the landing page mounts, and if the browser keeps the context
// suspended, it plays at the first tap, click or key press instead. It plays once per visit to
// the landing page and is never stored.
export const UNLOCK_EVENTS = ['pointerdown', 'keydown', 'touchend', 'click'] as const;

export type AudioContextFactory = () => AudioContext | null;

export function browserAudioContext(): AudioContext | null {
  return typeof window.AudioContext === 'function' ? new window.AudioContext() : null;
}

export function useLandingLaugh(createContext: AudioContextFactory = browserAudioContext): void {
  useEffect(() => {
    const created = createContext();
    if (created === null) return undefined;
    const context: AudioContext = created;
    let played = false;
    let closed = false;

    const close = (): void => {
      if (closed) return;
      closed = true;
      context.close().catch(() => undefined);
    };
    const removeUnlock = (): void => {
      for (const name of UNLOCK_EVENTS) window.removeEventListener(name, unlock);
    };
    const play = (): void => {
      if (played || closed || context.state !== 'running') return;
      played = true;
      removeUnlock();
      // The context is closed when the laugh is over, even if the page has changed by then.
      playGhostLaugh(context).tail.onended = close;
    };
    function unlock(): void {
      context.resume().then(play, () => undefined);
    }

    for (const name of UNLOCK_EVENTS) window.addEventListener(name, unlock);
    if (context.state === 'running') play();
    else unlock();

    return () => {
      removeUnlock();
      if (!played) close();
    };
  }, [createContext]);
}
