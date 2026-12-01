import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  SAMPLE_SECONDS,
  VOICE_GAIN,
  VOICE_RECIPES,
  layerEndSeconds,
  samplesOf,
  semitonesDown,
  voiceSeconds,
} from './voice-recipes';
import type { VoiceCue } from './voice-recipes';
import { LAUGH_TOTAL_SECONDS } from './ghost-laugh';

const CUES: readonly VoiceCue[] = ['gate', 'enter', 'reveal'];

// Feature: 03-atmosphere, the ghost voices (Requirement 17, owner revision 3).
describe('03-atmosphere voice recipes', () => {
  it('Req 17.6: every layer plays slower than recorded, so every voice is deeper: at least 3 semitones', () => {
    for (const cue of CUES) {
      for (const layer of VOICE_RECIPES[cue].layers) {
        expect(layer.rate).toBeLessThan(1);
        expect(semitonesDown(layer.rate)).toBeGreaterThanOrEqual(3);
      }
    }
    // The main gate voice sits about a third lower, the demon under it close to an octave.
    expect(semitonesDown(VOICE_RECIPES.gate.layers[0]?.rate ?? 1)).toBeCloseTo(4.3, 1);
    expect(semitonesDown(VOICE_RECIPES.gate.layers[1]?.rate ?? 1)).toBeGreaterThan(8);
  });

  it('Req 17.6: the gate voice is longer than the old synthesised laugh and both voices of the app are used on each page', () => {
    expect(voiceSeconds(VOICE_RECIPES.gate)).toBeGreaterThan(3 * LAUGH_TOTAL_SECONDS);
    expect(samplesOf(VOICE_RECIPES.gate)).toEqual(['gate-laugh', 'realm-laugh']);
    const realm = new Set([...samplesOf(VOICE_RECIPES.enter), ...samplesOf(VOICE_RECIPES.reveal)]);
    expect([...realm].sort()).toEqual(['gate-laugh', 'realm-laugh']);
  });

  it('Req 17.7: gains, pans and cut-offs stay in range, and every voice ends within its maximum', () => {
    expect(VOICE_GAIN).toBeLessThanOrEqual(1);
    for (const cue of CUES) {
      const recipe = VOICE_RECIPES[cue];
      expect(voiceSeconds(recipe)).toBeLessThanOrEqual(recipe.maxSeconds);
      expect(recipe.maxSeconds).toBeLessThanOrEqual(12);
      expect(recipe.wet).toBeGreaterThan(0);
      expect(recipe.wet).toBeLessThan(1);
      expect(recipe.echoFeedback).toBeLessThan(0.5);
      for (const layer of recipe.layers) {
        expect(layer.gain).toBeGreaterThan(0);
        expect(layer.gain).toBeLessThanOrEqual(1);
        expect(Math.abs(layer.pan)).toBeLessThanOrEqual(1);
        // Every layer starts before the voice is cut off.
        expect(layer.delay).toBeLessThan(recipe.maxSeconds);
      }
    }
  });

  it('Req 17.6: property: a slower layer always talks longer, and the end is the delay plus the slowed length', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.3, max: 1, noNaN: true }),
        fc.double({ min: 0.3, max: 1, noNaN: true }),
        fc.double({ min: 0, max: 10, noNaN: true }),
        (rateA, rateB, delay) => {
          const a = { sample: 'gate-laugh' as const, rate: rateA, gain: 1, delay, pan: 0 };
          const b = { ...a, rate: rateB };
          expect(layerEndSeconds(a)).toBeCloseTo(delay + SAMPLE_SECONDS['gate-laugh'] / rateA, 9);
          if (rateA < rateB - 1e-6) expect(layerEndSeconds(a)).toBeGreaterThan(layerEndSeconds(b));
          expect(semitonesDown(rateA)).toBeGreaterThanOrEqual(0);
        },
      ),
      { numRuns: 100 },
    );
  });
});
