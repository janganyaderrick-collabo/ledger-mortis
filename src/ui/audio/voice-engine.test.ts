import { describe, expect, it } from 'vitest';
import { createVoicePlayer } from './voice-engine';
import type { SampleLoader } from './voice-engine';
import { VOICE_RECIPES } from './voice-recipes';
import { FakeAudioContext, FakeNode } from './audio.testkit';
import type { FakeContextOptions } from './audio.testkit';
import { dataUrlBytes } from './sample-loader';

const fakeBuffer = (): AudioBuffer => ({ duration: 8 }) as unknown as AudioBuffer;
const okLoader: SampleLoader = () => Promise.resolve(fakeBuffer());
const failingLoader: SampleLoader = () => Promise.reject(new Error('cannot decode'));

function setup(options: FakeContextOptions, loader: SampleLoader = okLoader) {
  const context = new FakeAudioContext(options);
  let created = 0;
  const player = createVoicePlayer(() => {
    created += 1;
    return context.asAudioContext();
  }, loader);
  return { context, player, created: () => created };
}

async function flush(): Promise<void> {
  for (let index = 0; index < 20; index += 1) await Promise.resolve();
}

// The sources that play a decoded recording (the creak plays a generated buffer instead).
function sampleSources(context: FakeAudioContext) {
  return context
    .sources()
    .filter(
      (source) =>
        source.kind === 'buffer-source' &&
        (source.buffer as { duration?: number } | null)?.duration === 8,
    );
}

describe('03-atmosphere voice engine', () => {
  it('Req 17.3: the visit uses one audio context, made on the first cue, and decodes each recording once', async () => {
    const context = new FakeAudioContext({ startRunning: true });
    let created = 0;
    const loads: string[] = [];
    const player = createVoicePlayer(
      () => {
        created += 1;
        return context.asAudioContext();
      },
      (sample) => {
        loads.push(sample);
        return Promise.resolve(fakeBuffer());
      },
    );
    expect(created).toBe(0);
    for (const cue of ['gate', 'enter', 'reveal', 'banish', 'gate', 'banish'] as const) {
      player.cue(cue);
      await flush();
    }
    expect(created).toBe(1);
    expect([...loads].sort()).toEqual(['gate-laugh', 'realm-laugh']);
  });

  it('Req 17.1, 17.7: with sound allowed, a cue schedules every layer at its slowed rate', async () => {
    const { context, player } = setup({ startRunning: true });
    player.cue('gate');
    await flush();
    const sources = sampleSources(context);
    const recipe = VOICE_RECIPES.gate;
    expect(sources).toHaveLength(recipe.layers.length);
    expect(sources.map((source) => source.playbackRate.value)).toEqual(
      recipe.layers.map((layer) => layer.rate),
    );
    // The drone: two low tones near 55 Hz.
    const tones = context.sources().filter((source) => source.frequency.value > 50);
    expect(tones.map((tone) => tone.frequency.value)).toEqual([55, 55.7]);
  });

  it('Req 17.2: a cue waits while the browser blocks sound, then plays at the first gesture', async () => {
    const { context, player } = setup({ allowResume: false });
    player.cue('gate');
    await flush();
    expect(context.resumeCalls).toBe(1);
    expect(sampleSources(context)).toHaveLength(0);
    context.allowResume = true;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    await flush();
    expect(sampleSources(context)).toHaveLength(VOICE_RECIPES.gate.layers.length);
  });

  it('Req 17.2: while blocked, the latest cue wins (entering the realm replaces the gate laugh)', async () => {
    const { context, player } = setup({ allowResume: false });
    player.cue('gate');
    player.cue('enter');
    context.allowResume = true;
    window.dispatchEvent(new Event('pointerdown'));
    await flush();
    expect(sampleSources(context)).toHaveLength(VOICE_RECIPES.enter.layers.length);
  });

  it('Req 17.10: the same cue twice in a row plays once, and a new cue fades the current voice out', async () => {
    const { context, player } = setup({ startRunning: true });
    player.cue('gate');
    player.cue('gate');
    await flush();
    const first = sampleSources(context);
    expect(first).toHaveLength(VOICE_RECIPES.gate.layers.length);
    context.currentTime = 2;
    player.cue('reveal');
    await flush();
    // The gate layers got an earlier stop: 0.3 seconds of fade from the time of the new cue.
    for (const source of first) expect(source.stopCalls.at(-1)).toBeCloseTo(2.35, 6);
    expect(sampleSources(context)).toHaveLength(first.length + VOICE_RECIPES.reveal.layers.length);
  });

  it('Req 17.11: muting silences the current voice, skips new cues and tells subscribers', async () => {
    const { context, player } = setup({ startRunning: true });
    let calls = 0;
    const unsubscribe = player.subscribe(() => {
      calls += 1;
    });
    player.cue('gate');
    await flush();
    const playing = sampleSources(context);
    player.setMuted(true);
    expect(player.isMuted()).toBe(true);
    expect(calls).toBe(1);
    for (const source of playing) expect(source.stopCalls.length).toBe(2);
    player.cue('enter');
    await flush();
    expect(sampleSources(context)).toHaveLength(playing.length);
    player.setMuted(false);
    player.cue('enter');
    await flush();
    expect(sampleSources(context)).toHaveLength(playing.length + VOICE_RECIPES.enter.layers.length);
    unsubscribe();
    player.setMuted(true);
    expect(calls).toBe(2);
  });

  it('Req 17.12: when the recordings cannot be decoded, the synthesised laugh stands in', async () => {
    const { context, player } = setup({ startRunning: true }, failingLoader);
    player.cue('gate');
    await flush();
    expect(sampleSources(context)).toHaveLength(0);
    expect(context.sources().length).toBeGreaterThan(0);
    expect(
      context.nodes.filter((node) => node.kind === 'biquad' && node instanceof FakeNode),
    ).not.toHaveLength(0);
    expect(context.sources().some((source) => source.type === 'sawtooth')).toBe(true);
  });

  it('Req 17.4: a browser without the Web Audio API stays silent with no error, and asks only once', () => {
    let asked = 0;
    const player = createVoicePlayer(() => {
      asked += 1;
      return null;
    }, okLoader);
    expect(() => {
      player.cue('gate');
      player.cue('enter');
    }).not.toThrow();
    expect(asked).toBe(1);
  });

  it('Req 17.7: only the limiter and a silent keeper reach the speakers, and a muted player creates no context', async () => {
    const { context, player } = setup({ startRunning: true });
    player.cue('enter');
    await flush();
    const toSpeakers = context.nodes.filter((node) => node.outputs.includes(context.destination));
    expect(toSpeakers.map((node) => node.kind).sort()).toEqual(['compressor', 'gain']);
    const muted = setup({ startRunning: true });
    muted.player.setMuted(true);
    muted.player.cue('gate');
    expect(muted.created()).toBe(0);
  });

  it('Req 17.7: the bundled data is decoded from base64 without any request', () => {
    const bytes = new Uint8Array(dataUrlBytes(`data:audio/mpeg;base64,${btoa('ID3')}`));
    expect(Array.from(bytes)).toEqual([73, 68, 51]);
  });
});
