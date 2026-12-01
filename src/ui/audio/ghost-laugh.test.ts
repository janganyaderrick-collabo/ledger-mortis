import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  FORMANTS,
  LAUGH_TOTAL_SECONDS,
  MASTER_GAIN,
  VOICES,
  laughSyllables,
  playGhostLaugh,
  seededNoise,
} from './ghost-laugh';
import { FakeAudioContext, FakeNode } from './audio.testkit';

// Feature: 03-atmosphere, the synthesised laugh that stands in when the recordings cannot be decoded (Requirement 17.12).
describe('03-atmosphere ghost laugh recipe', () => {
  it('Req 17.12: six short falling "ha" syllables and one long trailing one, in time order', () => {
    const syllables = laughSyllables();
    expect(syllables).toHaveLength(7);
    for (let index = 1; index < syllables.length; index += 1) {
      const previous = syllables[index - 1];
      const current = syllables[index];
      if (previous === undefined || current === undefined) throw new Error('missing syllable');
      expect(current.start).toBeGreaterThanOrEqual(previous.start + previous.duration);
      expect(current.pitchHz).toBeLessThan(previous.pitchHz);
    }
    for (const syllable of syllables) expect(syllable.endPitchHz).toBeLessThan(syllable.pitchHz);
    const last = syllables[syllables.length - 1];
    expect(last?.duration).toBeGreaterThan(syllables[0]?.duration ?? 0);
  });

  it('Req 17.12: the laugh and its tail end within 3 seconds', () => {
    expect(LAUGH_TOTAL_SECONDS).toBeLessThan(3);
    for (const syllable of laughSyllables()) {
      expect(syllable.start + syllable.duration).toBeLessThan(LAUGH_TOTAL_SECONDS - 1);
    }
  });

  it('Req 17.12: property: seeded noise is deterministic, bounded and the faded tail ends near silence', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 600 }),
        fc.integer(),
        fc.boolean(),
        (length, seed, fade) => {
          const first = seededNoise(length, seed, fade);
          const second = seededNoise(length, seed, fade);
          expect(second.every((value, index) => value === first[index])).toBe(true);
          expect(first).toHaveLength(length);
          for (const value of first) expect(Math.abs(value)).toBeLessThanOrEqual(1);
          if (fade && length > 100) {
            expect(Math.abs(first[length - 1] ?? 1)).toBeLessThan(0.001);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it('Req 17.12: playing builds the graph with a master gain of at most 0.25 behind a limiter', () => {
    const context = new FakeAudioContext({ startRunning: true });
    const handle = playGhostLaugh(context.asAudioContext(), 1);
    expect(MASTER_GAIN).toBeLessThanOrEqual(0.25);
    const compressors = context.nodes.filter((node) => node.kind === 'compressor');
    expect(compressors).toHaveLength(1);
    expect(compressors[0]?.outputs).toContain(context.destination);
    // Only the limiter reaches the speakers.
    const toSpeakers = context.nodes.filter((node) => node.outputs.includes(context.destination));
    expect(toSpeakers).toHaveLength(1);
    // The master gain feeds the limiter and never rises above MASTER_GAIN; no gain stage boosts.
    const gains = context.nodes.filter(
      (node): node is typeof node & { gain: { events: Array<{ value: number }> } } =>
        node.kind === 'gain',
    );
    const master = gains.find((node) => node.outputs.includes(compressors[0]));
    expect(master).toBeDefined();
    const masterValues = master?.gain.events.map((event) => event.value) ?? [];
    expect(Math.max(...masterValues)).toBe(MASTER_GAIN);
    // Gains on the sound path (not the wobble depth, which feeds a frequency in Hz) never boost.
    for (const node of gains.filter((gain) =>
      gain.outputs.every((out) => out instanceof FakeNode),
    )) {
      for (const event of node.gain.events) expect(event.value).toBeLessThanOrEqual(1);
    }
    expect(handle.end).toBeCloseTo(1 + LAUGH_TOTAL_SECONDS, 6);
  });

  it('Req 17.12: every source starts and stops inside the laugh, and the tail stops last', () => {
    const context = new FakeAudioContext({ startRunning: true });
    const handle = playGhostLaugh(context.asAudioContext(), 2);
    const sources = context.sources();
    // 7 syllables with 2 voices and 1 breath each, plus the wobble.
    expect(sources).toHaveLength(7 * (VOICES.length + 1) + 1);
    for (const source of sources) {
      expect(source.startTime).not.toBeNull();
      expect(source.startTime ?? -1).toBeGreaterThanOrEqual(2);
      expect(source.stopTime ?? Infinity).toBeLessThanOrEqual(handle.end);
    }
    expect(handle.tail.stop).toBeDefined();
    expect((handle.tail as unknown as { stopTime: number }).stopTime).toBe(handle.end);
    expect(context.nodes.filter((node) => node.kind === 'biquad')).toHaveLength(FORMANTS.length);
  });

  it('Req 17.12: the source code uses no audio file, no network and no storage', () => {
    // The laugh is synthesised: no URL, no fetch and no storage appear in the module (the network
    // scan test checks the whole of src/ui as well).
    expect(String(playGhostLaugh)).not.toMatch(/fetch|https?:|localStorage|\.mp3|\.wav|\.ogg/);
  });
});
