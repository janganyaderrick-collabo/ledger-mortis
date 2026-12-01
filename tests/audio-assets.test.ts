// @vitest-environment node
// Owner revision 3: the two bundled recordings are disclosed, small and loaded as inline data.
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path: string): string => readFileSync(resolve(repoRoot, path), 'utf8');

describe('03-atmosphere bundled voices', () => {
  it('Req 17.13: both recordings exist and stay small', () => {
    for (const file of ['gate-laugh.mp3', 'realm-laugh.mp3']) {
      const size = statSync(resolve(repoRoot, 'src/assets/audio', file)).size;
      expect(size, file).toBeGreaterThan(10_000);
      expect(size, file).toBeLessThan(150_000);
    }
  });

  it('Req 17.13: the source, author, id and licence of each recording are disclosed', () => {
    const licence = read('src/assets/audio/LICENSE-AUDIO.md');
    const readme = read('README.md');
    for (const fact of [
      '377526',
      '89423',
      'oliper18',
      'freesound_community',
      'Pixabay Content License',
    ]) {
      expect(licence, fact).toContain(fact);
      expect(readme, fact).toContain(fact);
    }
    expect(licence).toMatch(/not covered by the MIT license/);
  });

  it('Req 17.13: the recordings load as inline data, with no audio request and no network API', () => {
    const loader = read('src/ui/audio/sample-loader.ts');
    expect(loader).toMatch(/gate-laugh\.mp3\?inline/);
    expect(loader).toMatch(/realm-laugh\.mp3\?inline/);
    for (const file of ['sample-loader.ts', 'voice-engine.ts', 'voice.tsx']) {
      const text = read(`src/ui/audio/${file}`);
      expect(text, file).not.toMatch(/\bfetch\b|XMLHttpRequest|new Audio\(|https?:/);
    }
  });
});
