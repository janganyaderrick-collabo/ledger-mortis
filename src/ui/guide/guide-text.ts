import type { GuideState } from '../state/app-state';

// Req 11.2 to 11.9: the exact guide lines. Req 11.13: one module holds all of them.
export const GUIDE_LINES = {
  summon:
    "Paste your money. I won't tell anyone. Then tap Summon, or tap Try with haunted sample data.",
  importError: 'That text left me cold. Fix the lines listed below, then tap Summon again.',
  emptyResult: 'Nothing here but dust. Tap Try with haunted sample data to see a graveyard.',
  graveyardReady: 'Quiet night. Tombstones, but no ghosts. Tap Start over to paste more.',
  ghostsFoundOne: '1 ghost found. It has been haunting you for months. Tap Banish to send it away.',
  banished:
    'Banished! Your wallet just felt a chill of relief. Tap Banish on the next ghost, or Bring back to undo.',
  allBanished:
    'All ghosts banished. Your wallet is at peace. Tap Download Death Certificate to show it off, or Start over.',
} as const;

// Req 11.7: N is written as decimal digits, for N of 2 or more.
export function ghostsFoundMany(count: number): string {
  return `${String(count)} ghosts found. They have been haunting you for months. Tap Banish on a ghost to send it away.`;
}

export function ghostsFoundLine(count: number): string {
  return count === 1 ? GUIDE_LINES.ghostsFoundOne : ghostsFoundMany(count);
}

// Maps a Guide_State and the ghost count of the selected currency to the line to show.
export function guideLine(state: GuideState, ghostCount: number): string {
  switch (state) {
    case 'summon':
      return GUIDE_LINES.summon;
    case 'import-error':
      return GUIDE_LINES.importError;
    case 'empty-result':
      return GUIDE_LINES.emptyResult;
    case 'graveyard-ready':
      return GUIDE_LINES.graveyardReady;
    case 'ghosts-found':
      return ghostsFoundLine(ghostCount);
    case 'banished':
      return GUIDE_LINES.banished;
    case 'all-banished':
      return GUIDE_LINES.allBanished;
  }
}
