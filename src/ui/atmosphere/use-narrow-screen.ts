import { useSyncExternalStore } from 'react';

// Req 21.7: a phone-sized viewport, where the graveyard draws 2 columns instead of 4.
export const NARROW_QUERY = '(max-width: 640px)';

function mediaList(): MediaQueryList | null {
  return typeof window.matchMedia === 'function' ? window.matchMedia(NARROW_QUERY) : null;
}

function subscribe(onChange: () => void): () => void {
  const list = mediaList();
  if (list === null) return () => undefined;
  list.addEventListener('change', onChange);
  return () => {
    list.removeEventListener('change', onChange);
  };
}

function snapshot(): boolean {
  return mediaList()?.matches ?? false;
}

// Browsers and test setups without matchMedia count as a wide screen.
export function useNarrowScreen(): boolean {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
