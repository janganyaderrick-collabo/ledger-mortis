import type { SampleLoader } from './voice-engine';
import type { VoiceSample } from './voice-recipes';

// The recordings are bundled with the app as inline data (Vite "?inline"), each in its own
// chunk that loads on the first voice cue. So no audio request goes anywhere, and the samples
// can be decoded once and scheduled to the exact sample.
const SAMPLE_MODULES: Readonly<Record<VoiceSample, () => Promise<{ default: string }>>> = {
  'gate-laugh': () => import('../../assets/audio/gate-laugh.mp3?inline'),
  'realm-laugh': () => import('../../assets/audio/realm-laugh.mp3?inline'),
};

// Pure: the bytes of a base64 data URL (everything after the first comma is base64).
export function dataUrlBytes(dataUrl: string): ArrayBuffer {
  const comma = dataUrl.indexOf(',');
  const text = atob(comma === -1 ? dataUrl : dataUrl.slice(comma + 1));
  const bytes = new Uint8Array(text.length);
  for (let index = 0; index < text.length; index += 1) bytes[index] = text.charCodeAt(index);
  return bytes.buffer;
}

export const loadBundledSample: SampleLoader = async (sample, context) => {
  const module = await SAMPLE_MODULES[sample]();
  return context.decodeAudioData(dataUrlBytes(module.default));
};
