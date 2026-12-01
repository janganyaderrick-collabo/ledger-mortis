import { playGhostLaugh, seededNoise } from './ghost-laugh';
import { CREAK_SECONDS, creakSamples } from './creak';
import {
  DRONE_GAIN,
  FADE_OUT_SECONDS,
  REPEAT_GUARD_SECONDS,
  VOICE_GAIN,
  VOICE_RECIPES,
  samplesOf,
  voiceSeconds,
} from './voice-recipes';
import type { VoiceCue, VoiceRecipe, VoiceSample } from './voice-recipes';

// Plays the voices of the app with the Web Audio API. Browsers block sound until the visitor
// interacts with the page, so a cue asked for before that waits and plays at the first tap,
// click or key press. A new cue fades the current voice out, so voices never pile up. The mute
// state lives in memory only; nothing is stored and nothing is sent anywhere.

export const UNLOCK_EVENTS = ['pointerdown', 'keydown', 'touchend', 'click'] as const;

export type SampleLoader = (sample: VoiceSample, context: BaseAudioContext) => Promise<AudioBuffer>;
export type AudioContextFactory = () => AudioContext | null;

export interface VoicePlayer {
  cue(name: VoiceCue): void;
  setMuted(muted: boolean): void;
  isMuted(): boolean;
  subscribe(listener: () => void): () => void;
}

interface ActiveVoice {
  readonly bus: GainNode;
  readonly sources: AudioScheduledSourceNode[];
}

const SUPERSEDE_FADE = 0.3;
const CREAK_GAIN = 0.7;

function reverbBuffer(context: BaseAudioContext, seconds: number): AudioBuffer {
  const length = Math.max(1, Math.floor(context.sampleRate * seconds));
  const buffer = context.createBuffer(2, length, context.sampleRate);
  buffer.getChannelData(0).set(seededNoise(length, 0x6a09e667, true));
  buffer.getChannelData(1).set(seededNoise(length, 0xbb67ae85, true));
  return buffer;
}

export function createVoicePlayer(
  createContext: AudioContextFactory,
  loadSample: SampleLoader,
): VoicePlayer {
  let context: AudioContext | null = null;
  let unavailable = false;
  let muted = false;
  let pending: VoiceCue | null = null;
  let active: ActiveVoice | null = null;
  let lastCue: { readonly name: VoiceCue; readonly at: number } | null = null;
  const buffers = new Map<VoiceSample, Promise<AudioBuffer | null>>();
  const listeners = new Set<() => void>();

  function audio(): AudioContext | null {
    if (context !== null || unavailable) return context;
    context = createContext();
    if (context === null) {
      unavailable = true;
      return null;
    }
    for (const name of UNLOCK_EVENTS) window.addEventListener(name, unlock);
    return context;
  }

  function stopListening(): void {
    for (const name of UNLOCK_EVENTS) window.removeEventListener(name, unlock);
  }

  function unlock(): void {
    const live = context;
    if (live === null) return;
    live.resume().then(
      () => {
        if (live.state !== 'running') return;
        stopListening();
        const waiting = pending;
        pending = null;
        if (waiting !== null && !muted) start(live, waiting);
      },
      () => undefined,
    );
  }

  function buffer(live: AudioContext, sample: VoiceSample): Promise<AudioBuffer | null> {
    let loading = buffers.get(sample);
    if (loading === undefined) {
      loading = loadSample(sample, live).then(
        (decoded) => decoded,
        () => null,
      );
      buffers.set(sample, loading);
    }
    return loading;
  }

  function fadeOut(voice: ActiveVoice, live: AudioContext, seconds: number): void {
    const now = live.currentTime;
    voice.bus.gain.cancelScheduledValues(now);
    voice.bus.gain.setValueAtTime(voice.bus.gain.value, now);
    voice.bus.gain.linearRampToValueAtTime(0, now + seconds);
    for (const source of voice.sources) source.stop(now + seconds + 0.05);
  }

  function start(live: AudioContext, name: VoiceCue): void {
    const recipe = VOICE_RECIPES[name];
    if (active !== null) fadeOut(active, live, SUPERSEDE_FADE);
    active = null;
    lastCue = { name, at: live.currentTime };
    const wanted = lastCue;
    Promise.all(samplesOf(recipe).map((sample) => buffer(live, sample))).then(
      (loaded) => {
        // A newer cue or a mute arrived while the samples were decoding.
        if (lastCue !== wanted || muted) return;
        const decoded = new Map<VoiceSample, AudioBuffer>();
        samplesOf(recipe).forEach((sample, index) => {
          const value = loaded[index];
          if (value !== null && value !== undefined) decoded.set(sample, value);
        });
        if (decoded.size === 0) {
          // The browser could not decode the recordings: the synthesised laugh stands in.
          playGhostLaugh(live);
          return;
        }
        active = schedule(live, recipe, decoded);
      },
      () => undefined,
    );
  }

  function schedule(
    live: AudioContext,
    recipe: VoiceRecipe,
    decoded: ReadonlyMap<VoiceSample, AudioBuffer>,
  ): ActiveVoice {
    const at = live.currentTime + 0.02;
    const length = voiceSeconds(recipe);
    const end = at + length;
    const tail = end + recipe.reverbSeconds;

    // Output: bus -> low shelf -> dry and (echo -> reverb) -> limiter -> speakers.
    const bus = live.createGain();
    bus.gain.setValueAtTime(VOICE_GAIN, at);
    bus.gain.setValueAtTime(VOICE_GAIN, end - FADE_OUT_SECONDS);
    bus.gain.linearRampToValueAtTime(0, end);
    const shelf = live.createBiquadFilter();
    shelf.type = 'lowshelf';
    shelf.frequency.setValueAtTime(220, at);
    shelf.gain.setValueAtTime(recipe.lowShelfDb, at);
    bus.connect(shelf);

    const limiter = live.createDynamicsCompressor();
    limiter.threshold.setValueAtTime(-8, at);
    limiter.ratio.setValueAtTime(12, at);
    limiter.connect(live.destination);

    const dry = live.createGain();
    dry.gain.setValueAtTime(1 - recipe.wet / 2, at);
    shelf.connect(dry);
    dry.connect(limiter);

    const echo = live.createDelay(2);
    echo.delayTime.setValueAtTime(recipe.echoSeconds, at);
    const feedback = live.createGain();
    feedback.gain.setValueAtTime(recipe.echoFeedback, at);
    echo.connect(feedback);
    feedback.connect(echo);
    const reverb = live.createConvolver();
    reverb.buffer = reverbBuffer(live, recipe.reverbSeconds);
    const wet = live.createGain();
    wet.gain.setValueAtTime(recipe.wet, at);
    shelf.connect(echo);
    shelf.connect(reverb);
    echo.connect(reverb);
    reverb.connect(wet);
    wet.connect(limiter);

    const sources: AudioScheduledSourceNode[] = [];
    for (const layer of recipe.layers) {
      const sample = decoded.get(layer.sample);
      if (sample === undefined) continue;
      const source = live.createBufferSource();
      source.buffer = sample;
      source.playbackRate.setValueAtTime(layer.rate, at);
      const level = live.createGain();
      level.gain.setValueAtTime(layer.gain, at);
      const panner = live.createStereoPanner();
      panner.pan.setValueAtTime(layer.pan, at);
      source.connect(level);
      level.connect(panner);
      panner.connect(bus);
      source.start(at + layer.delay);
      source.stop(end);
      sources.push(source);
    }

    if (recipe.creakAt !== null) {
      // The gates: a synthesised creak through a resonant band, like old iron on a hinge.
      const creak = live.createBufferSource();
      const samples = creakSamples(live.sampleRate, 0x1b873593);
      const creakBuffer = live.createBuffer(1, samples.length, live.sampleRate);
      creakBuffer.getChannelData(0).set(samples);
      creak.buffer = creakBuffer;
      const band = live.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.setValueAtTime(1300, at);
      band.Q.setValueAtTime(3, at);
      const creakLevel = live.createGain();
      creakLevel.gain.setValueAtTime(CREAK_GAIN, at);
      creak.connect(band);
      band.connect(creakLevel);
      creakLevel.connect(bus);
      creak.start(at + recipe.creakAt);
      creak.stop(at + recipe.creakAt + CREAK_SECONDS);
      sources.push(creak);
    }

    if (recipe.drone) {
      // Two low tones a hair apart beat slowly against each other: the crypt breathes.
      const droneLevel = live.createGain();
      droneLevel.gain.setValueAtTime(0, at);
      droneLevel.gain.linearRampToValueAtTime(DRONE_GAIN, at + 1.5);
      droneLevel.gain.setValueAtTime(DRONE_GAIN, end - FADE_OUT_SECONDS);
      droneLevel.gain.linearRampToValueAtTime(0, end);
      droneLevel.connect(bus);
      for (const frequency of [55, 55.7]) {
        const tone = live.createOscillator();
        tone.type = 'sine';
        tone.frequency.setValueAtTime(frequency, at);
        tone.connect(droneLevel);
        tone.start(at);
        tone.stop(end);
        sources.push(tone);
      }
    }

    // A silent keeper source stops last; when it ends, the voice is over.
    const keeper = live.createOscillator();
    const silent = live.createGain();
    silent.gain.setValueAtTime(0, at);
    keeper.connect(silent);
    silent.connect(live.destination);
    keeper.start(at);
    keeper.stop(tail);
    sources.push(keeper);
    const voice: ActiveVoice = { bus, sources };
    keeper.onended = () => {
      if (active === voice) active = null;
    };
    return voice;
  }

  function notify(): void {
    for (const listener of listeners) listener();
  }

  return {
    cue(name) {
      if (muted) return;
      const live = audio();
      if (live === null) return;
      if (
        lastCue !== null &&
        lastCue.name === name &&
        live.currentTime - lastCue.at < REPEAT_GUARD_SECONDS &&
        live.state === 'running'
      ) {
        return;
      }
      if (live.state === 'running') {
        start(live, name);
        return;
      }
      pending = name;
      unlock();
    },
    setMuted(next) {
      if (muted === next) return;
      muted = next;
      if (muted) {
        pending = null;
        if (active !== null && context !== null) fadeOut(active, context, 0.2);
        active = null;
        lastCue = null;
      }
      notify();
    },
    isMuted() {
      return muted;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
