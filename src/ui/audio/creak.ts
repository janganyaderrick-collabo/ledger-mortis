// A synthesised door creak, for the gates of the realm. A creak is stick-slip friction: a train
// of tiny clicks whose rate rises as the door starts to move and falls as it slows, each click
// ringing for a few milliseconds. Pure: the same sample rate and seed give the same samples.

export const CREAK_SECONDS = 1.6;

// Pure: the creak as samples in [-1, 1].
export function creakSamples(sampleRate: number, seed: number): Float32Array {
  const rate = Math.max(1000, Math.floor(sampleRate));
  const length = Math.floor(rate * CREAK_SECONDS);
  const samples = new Float32Array(length);
  let state = seed >>> 0 || 1;
  const next = (): number => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0xffffffff;
  };
  const ring = Math.floor(rate * 0.006);
  let time = 0.02;
  while (time < CREAK_SECONDS - 0.05) {
    const progress = time / CREAK_SECONDS;
    // The click rate swells from 30 to 95 per second and back, and wavers.
    const clicksPerSecond = 30 + 65 * Math.sin(progress * Math.PI) * (0.8 + 0.4 * next());
    const strength = Math.sin(progress * Math.PI) * (0.55 + 0.45 * next());
    const start = Math.floor(time * rate);
    for (let index = 0; index < ring && start + index < length; index += 1) {
      const t = index / rate;
      const decay = Math.exp(-index / (ring / 4));
      const tone = Math.sin(2 * Math.PI * 1150 * t) * 0.7 + Math.sin(2 * Math.PI * 2380 * t) * 0.3;
      const value = (samples[start + index] ?? 0) + tone * decay * strength;
      samples[start + index] = Math.max(-1, Math.min(1, value));
    }
    time += 1 / clicksPerSecond;
  }
  return samples;
}
