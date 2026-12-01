import { useSyncExternalStore } from 'react';

// The two pages of the app. The landing page ("gate") has no hash; the workflow page ("realm")
// lives at "#/realm". A hash works on any static host and keeps the browser Back button working.
export type Page = 'gate' | 'realm';

const REALM_HASH = '#/realm';
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener('hashchange', onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('hashchange', onChange);
  };
}

// Pure: the page for a location hash.
export function pageForHash(hash: string): Page {
  return hash === REALM_HASH ? 'realm' : 'gate';
}

function snapshot(): Page {
  return pageForHash(window.location.hash);
}

// Moves to a page: sets the hash (one history entry) and tells subscribers at once, so the page
// changes in the same event, not one task later.
export function goTo(page: Page): void {
  window.location.hash = page === 'realm' ? REALM_HASH : '';
  notify();
}

export function usePage(): Page {
  return useSyncExternalStore(subscribe, snapshot, () => 'gate');
}
