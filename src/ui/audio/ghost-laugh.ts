// The ghost laugh of the landing page, synthesised with the Web Audio API: no audio file, no
// network, no storage. The recipe below is pure data; playGhostLaugh only turns it into nodes.
//
// A laugh is a run of short "ha" syllables whose pitch falls, then one long trailing "haaa".
// Each syllable is a breathy noise burst (the "h") and a buzzing voice (the "a") shaped by three
// formant filters, plus a faint voice an octave up for a hollow, ghostly colour. A slow wobble
// bends every pitch. Everything goes through an echo and a generated reverb, then a gain capped
// at MASTER_GAIN and a limiter.

export interface Syllable {
  readonly start: number; // seconds from the start of the laugh
  readonly duration: number; // seconds
  readonly pitchHz: number; // pitch at the start of the syllable
  readonly endPitchHz: number; // pitch at the end: every syllable falls
}

// Stays under the 3 seconds after which WCAG 1.4.2 asks for a pause or stop control.
export const LAUGH_TOTAL_SECONDS = 2.8;
// The Module 3 cap for the master gain is 0.25.
export const MASTER_GAIN = 0.22;
export const REVERB_SECONDS = 1.2;
const BREATH_SECONDS = 0.06;
const SHORT_COUNT = 6;
const SHORT_STEP = 0.18;
const SHORT_LENGTH = 0.13;
const FIRST_START = 0.05;
const FIRST_PITCH = 265;
const PITCH_STEP = 14;

// Formants of an open "a" vowel: centre frequency in Hz, Q and relative gain.
export const FORMANTS: ReadonlyArray<readonly [number, number, number]> = [
  [750, 7, 1],
  [1150, 9, 0.5],
  [2500, 11, 0.18],
];

// The main voice and the faint ghost voice an octave (and a hair) above it: pitch ratio, level.
export const VOICES: ReadonlyArray<readonly [number, number]> = [
  [1, 1],
  [2.004, 0.22],
];

// Pure: the syllables of the laugh, in time order.
export function laughSyllables(): readonly Syllable[] {
  const syllables: Syllable[] = [];
  for (let index = 0; index < SHORT_COUNT; index += 1) {
    const pitch = FIRST_PITCH - index * PITCH_STEP;
    syllables.push({
      start: FIRST_START + index * SHORT_STEP,
      duration: SHORT_LENGTH,
      pitchHz: pitch,
      endPitchHz: Math.round(pitch * 0.9),
    });
  }
  const lastPitch = FIRST_PITCH - SHORT_COUNT * PITCH_STEP;
  syllables.push({
    start: FIRST_START + SHORT_COUNT * SHORT_STEP,
    duration: 0.5,
    pitchHz: lastPitch,
    endPitchHz: Math.round(lastPitch * 0.7),
  });
  return syllables;
}

// Pure: white noise in [-1, 1] from a fixed seed (xorshift32), so the same call gives the same
// samples, optionally faded out with a cubic curve (for the reverb tail).
export function seededNoise(length: number, seed: number, fade: boolean): Float32Array {
  const count = Math.max(1, Math.floor(length));
  const samples = new Float32Array(count);
  let state = seed >>> 0 || 1;
  for (let index = 0; index < count; index += 1) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    const noise = (state / 0xffffffff) * 2 - 1;
    samples[index] = fade ? noise * Math.pow(1 - index / count, 3) : noise;
  }
  return samples;
}

function buffer(
  context: BaseAudioContext,
  seconds: number,
  seeds: readonly number[],
  fade: boolean,
): AudioBuffer {
  const length = Math.max(1, Math.floor(context.sampleRate * seconds));
  const result = context.createBuffer(seeds.length, length, context.sampleRate);
  seeds.forEach((seed, channel) => {
    result.getChannelData(channel).set(seededNoise(length, seed, fade));
  });
  return result;
}

export interface LaughHandle {
  // The context time at which the sound has fully ended.
  readonly end: number;
  // The last source to stop; its `onended` fires when the laugh is over.
  readonly tail: AudioScheduledSourceNode;
}

// Plays the laugh once, starting at `at` (context time).
export function playGhostLaugh(
  context: BaseAudioContext,
  at: number = context.currentTime,
): LaughHandle {
  const end = at + LAUGH_TOTAL_SECONDS;

  // Output: voice bus -> dry and (echo -> reverb) -> master -> limiter -> speakers.
  const master = context.createGain();
  master.gain.setValueAtTime(MASTER_GAIN, at);
  master.gain.setValueAtTime(MASTER_GAIN, end - 0.35);
  master.gain.linearRampToValueAtTime(0, end);
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.setValueAtTime(-10, at);
  limiter.ratio.setValueAtTime(12, at);
  master.connect(limiter);
  limiter.connect(context.destination);

  const bus = context.createGain();
  const dry = context.createGain();
  dry.gain.setValueAtTime(0.65, at);
  bus.connect(dry);
  dry.connect(master);

  const echo = context.createDelay(1);
  echo.delayTime.setValueAtTime(0.23, at);
  const feedback = context.createGain();
  feedback.gain.setValueAtTime(0.28, at);
  echo.connect(feedback);
  feedback.connect(echo);
  const reverb = context.createConvolver();
  reverb.buffer = buffer(context, REVERB_SECONDS, [0x9e3779b9, 0x2545f491], true);
  const wet = context.createGain();
  wet.gain.setValueAtTime(0.55, at);
  bus.connect(echo);
  bus.connect(reverb);
  echo.connect(reverb);
  reverb.connect(wet);
  wet.connect(master);

  // The vowel: three formant band-pass filters in parallel.
  const vowel = context.createGain();
  for (const [frequency, q, gain] of FORMANTS) {
    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.setValueAtTime(frequency, at);
    band.Q.setValueAtTime(q, at);
    const level = context.createGain();
    level.gain.setValueAtTime(gain, at);
    vowel.connect(band);
    band.connect(level);
    level.connect(bus);
  }

  // A slow wobble on every voice: the ghost cannot hold its pitch.
  const wobble = context.createOscillator();
  wobble.type = 'sine';
  wobble.frequency.setValueAtTime(5.5, at);
  const wobbleDepth = context.createGain();
  wobbleDepth.gain.setValueAtTime(7, at);
  wobble.connect(wobbleDepth);

  const breathNoise = buffer(context, BREATH_SECONDS, [0x5eed], false);
  for (const syllable of laughSyllables()) {
    const start = at + syllable.start;
    const stop = start + syllable.duration;
    for (const [ratio, level] of VOICES) {
      const voice = context.createOscillator();
      voice.type = 'sawtooth';
      voice.frequency.setValueAtTime(syllable.pitchHz * ratio, start);
      voice.frequency.exponentialRampToValueAtTime(syllable.endPitchHz * ratio, stop);
      wobbleDepth.connect(voice.frequency);
      const envelope = context.createGain();
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(level, start + 0.018);
      envelope.gain.setTargetAtTime(0, start + syllable.duration * 0.45, syllable.duration / 4);
      voice.connect(envelope);
      envelope.connect(vowel);
      voice.start(start);
      voice.stop(stop + 0.08);
    }
    // The breathy "h" at the start of the syllable.
    const breath = context.createBufferSource();
    breath.buffer = breathNoise;
    const breathLevel = context.createGain();
    breathLevel.gain.setValueAtTime(0.35, start);
    breathLevel.gain.linearRampToValueAtTime(0, start + BREATH_SECONDS);
    breath.connect(breathLevel);
    breathLevel.connect(vowel);
    breath.start(start);
    breath.stop(start + BREATH_SECONDS);
  }
  wobble.start(at);
  wobble.stop(end);
  return { end, tail: wobble };
}
