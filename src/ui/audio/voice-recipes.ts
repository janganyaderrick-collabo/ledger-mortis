// Pure recipes for the voices of the app. A voice is built from the two recorded laughs (bundled
// with the app, see README "Disclosures"), played slower and lower than recorded, layered, and
// sent through a crypt-sized echo and reverb over a low drone. No React, no DOM.

export type VoiceCue = 'gate' | 'enter' | 'reveal' | 'banish';
export type VoiceSample = 'gate-laugh' | 'realm-laugh';

// Durations of the bundled files, in seconds, as cut by ffmpeg (see README "Disclosures").
export const SAMPLE_SECONDS: Readonly<Record<VoiceSample, number>> = {
  'gate-laugh': 8.12,
  'realm-laugh': 2.7,
};

export interface VoiceLayer {
  readonly sample: VoiceSample;
  // Playback rate with the pitch following the speed: below 1 is slower and deeper.
  readonly rate: number;
  readonly gain: number;
  // Seconds after the start of the voice.
  readonly delay: number;
  // Stereo position from -1 (left) to 1 (right).
  readonly pan: number;
}

export interface VoiceRecipe {
  readonly layers: readonly VoiceLayer[];
  // Low-shelf boost in dB below 220 Hz, for a chest-deep voice.
  readonly lowShelfDb: number;
  readonly reverbSeconds: number;
  readonly wet: number;
  readonly echoSeconds: number;
  readonly echoFeedback: number;
  // A low synthesised drone (two detuned tones near 55 Hz) under the voice.
  readonly drone: boolean;
  // Seconds after the start at which a synthesised door creak plays, or null for none.
  readonly creakAt: number | null;
  // The voice fades out and stops here, even if a slow layer is still talking.
  readonly maxSeconds: number;
}

// The loudest gain of the voice bus; a limiter follows it.
export const VOICE_GAIN = 0.8;
export const DRONE_GAIN = 0.05;
export const FADE_OUT_SECONDS = 1.2;
// The same cue asked for again within this time is ignored, so one click never starts it twice.
export const REPEAT_GUARD_SECONDS = 1.5;

export const VOICE_RECIPES: Readonly<Record<VoiceCue, VoiceRecipe>> = {
  // The landing page: the long scary laugh, a third lower and slower, with a demon an octave
  // below it, and then the short evil laugh answering from somewhere off to the left.
  gate: {
    layers: [
      { sample: 'gate-laugh', rate: 0.78, gain: 1, delay: 0, pan: 0.15 },
      { sample: 'gate-laugh', rate: 0.6, gain: 0.38, delay: 0.15, pan: -0.15 },
      { sample: 'realm-laugh', rate: 0.7, gain: 0.45, delay: 6.8, pan: -0.7 },
    ],
    lowShelfDb: 7,
    reverbSeconds: 3.4,
    wet: 0.5,
    echoSeconds: 0.42,
    echoFeedback: 0.32,
    drone: true,
    creakAt: null,
    maxSeconds: 12,
  },
  // Entering the realm: the iron gates creak open (in time with the entrance), then the short
  // evil laugh comes out of the dark.
  enter: {
    layers: [
      { sample: 'realm-laugh', rate: 0.8, gain: 1, delay: 1.9, pan: 0 },
      { sample: 'realm-laugh', rate: 0.64, gain: 0.3, delay: 2.0, pan: 0.3 },
    ],
    lowShelfDb: 6,
    reverbSeconds: 2.8,
    wet: 0.45,
    echoSeconds: 0.33,
    echoFeedback: 0.3,
    drone: false,
    creakAt: 0.45,
    maxSeconds: 7.5,
  },
  // Owner revision 7, Req 21.6: a ghost is banished. The short laugh, sped up into a shriek that
  // flees from left to right, drowned in a long echo, gone in about two seconds.
  banish: {
    layers: [
      { sample: 'realm-laugh', rate: 1.35, gain: 0.8, delay: 0, pan: -0.45 },
      { sample: 'realm-laugh', rate: 1.7, gain: 0.32, delay: 0.12, pan: 0.55 },
    ],
    lowShelfDb: 0,
    reverbSeconds: 3.6,
    wet: 0.7,
    echoSeconds: 0.28,
    echoFeedback: 0.45,
    drone: false,
    creakAt: null,
    maxSeconds: 2.4,
  },
  // The ghosts appear in the graveyard: the long laugh, deeper still and cut shorter, with the
  // short laugh close behind it.
  reveal: {
    layers: [
      { sample: 'gate-laugh', rate: 0.66, gain: 1, delay: 0, pan: 0 },
      { sample: 'realm-laugh', rate: 0.58, gain: 0.35, delay: 1.4, pan: 0.6 },
    ],
    lowShelfDb: 8,
    reverbSeconds: 3.4,
    wet: 0.55,
    echoSeconds: 0.5,
    echoFeedback: 0.35,
    drone: true,
    creakAt: null,
    maxSeconds: 7,
  },
};

// Pure: the second at which a layer stops talking (its delay plus the slowed sample length).
export function layerEndSeconds(layer: VoiceLayer): number {
  return layer.delay + SAMPLE_SECONDS[layer.sample] / layer.rate;
}

// Pure: how long the voice sounds, from its first layer to its cut-off, without the reverb tail.
export function voiceSeconds(recipe: VoiceRecipe): number {
  const longest = Math.max(...recipe.layers.map((layer) => layerEndSeconds(layer)));
  return Math.min(longest, recipe.maxSeconds);
}

// Pure: semitones below the recording for a playback rate (12 per halving of the speed).
export function semitonesDown(rate: number): number {
  return -12 * Math.log2(rate);
}

// Pure: the samples a recipe needs, without repeats.
export function samplesOf(recipe: VoiceRecipe): readonly VoiceSample[] {
  return [...new Set(recipe.layers.map((layer) => layer.sample))];
}
