import { describe, expect, it } from 'vitest';
import { GUIDE_LINES, ghostsFoundLine, guideLine } from './guide-text';
import type { GuideState } from '../state/app-state';

const BUTTON_LABELS = [
  'Summon',
  'Try with haunted sample data',
  'Banish',
  'Bring back',
  'Start over',
  'Download Death Certificate',
];

const BRANDS = [
  'mpesa',
  'm-pesa',
  'safaricom',
  'paypal',
  'netflix',
  'spotify',
  'google',
  'amazon',
  'apple',
  'visa',
  'mastercard',
];

function allLines(): string[] {
  return [...Object.values(GUIDE_LINES), ghostsFoundLine(2), ghostsFoundLine(12)];
}

describe('02-graveyard guide lines, exact strings (Req 18.7)', () => {
  it('Req 11.2: summon line is exact', () => {
    expect(guideLine('summon', 0)).toBe(
      "Paste your money. I won't tell anyone. Then tap Summon, or tap Try with haunted sample data.",
    );
  });

  it('Req 11.3: import-error line is exact', () => {
    expect(guideLine('import-error', 0)).toBe(
      'That text left me cold. Fix the lines listed below, then tap Summon again.',
    );
  });

  it('Req 11.4: empty-result line is exact', () => {
    expect(guideLine('empty-result', 0)).toBe(
      'Nothing here but dust. Tap Try with haunted sample data to see a graveyard.',
    );
  });

  it('Req 11.5: graveyard-ready line is exact', () => {
    expect(guideLine('graveyard-ready', 0)).toBe(
      'Quiet night. Tombstones, but no ghosts. Tap Start over to paste more.',
    );
  });

  it('Req 11.6: ghosts-found line for one ghost is exact and singular', () => {
    expect(guideLine('ghosts-found', 1)).toBe(
      '1 ghost found. It has been haunting you for months. Tap Banish to send it away.',
    );
  });

  it('Req 11.7: ghosts-found line for N of 2 or more is exact and plural', () => {
    expect(guideLine('ghosts-found', 2)).toBe(
      '2 ghosts found. They have been haunting you for months. Tap Banish on a ghost to send it away.',
    );
    expect(guideLine('ghosts-found', 3)).toBe(
      '3 ghosts found. They have been haunting you for months. Tap Banish on a ghost to send it away.',
    );
    expect(guideLine('ghosts-found', 12)).toBe(
      '12 ghosts found. They have been haunting you for months. Tap Banish on a ghost to send it away.',
    );
  });

  it('Req 11.8: banished line is exact', () => {
    expect(guideLine('banished', 3)).toBe(
      'Banished! Your wallet just felt a chill of relief. Tap Banish on the next ghost, or Bring back to undo.',
    );
  });

  it('Req 11.9: all-banished line is exact', () => {
    expect(guideLine('all-banished', 3)).toBe(
      'All ghosts banished. Your wallet is at peace. Tap Download Death Certificate to show it off, or Start over.',
    );
  });

  it('Req 11.10: every line names an existing button label', () => {
    for (const line of allLines()) {
      expect(BUTTON_LABELS.some((label) => line.includes(label))).toBe(true);
    }
  });

  it('Req 11.11: no line has a digit group of 7 or more digits or a brand name', () => {
    for (const line of allLines()) {
      expect(line.replace(/[\s-]/gu, '')).not.toMatch(/\d{7}/u);
      for (const brand of BRANDS) {
        expect(line.toLowerCase()).not.toContain(brand);
      }
    }
  });

  it('Req 11.1: every state maps to a non-empty single line', () => {
    const states: GuideState[] = [
      'summon',
      'import-error',
      'empty-result',
      'graveyard-ready',
      'ghosts-found',
      'banished',
      'all-banished',
    ];
    for (const state of states) {
      const line = guideLine(state, 2);
      expect(line.length).toBeGreaterThan(0);
      expect(line).not.toContain('\n');
    }
  });

  it('Req 11.13: lines are constants in one module', () => {
    // Seven constants, one per Guide_State (the plural variant is a function of N).
    expect(Object.keys(GUIDE_LINES)).toHaveLength(7);
    expect(new Set(allLines()).size).toBe(allLines().length);
  });
});
