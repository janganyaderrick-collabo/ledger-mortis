// @vitest-environment node
// Req 12.11: the art is inline SVG and CSS drawn in code. No source file under src/ui holds an
// emoji, an icon font, an img or image element, a data: URI, or a url( that is not a fragment
// reference url(#id). The two voices are bundled by the build from src/assets/audio, not written
// into the source.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const uiRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'ui');

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return sources(full);
    return /\.(ts|tsx|css)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [full] : [];
  });
}

const files = sources(uiRoot).map((path) => ({ path, text: readFileSync(path, 'utf8') }));

describe('03-atmosphere art is drawn in code', () => {
  it('Req 12.11: the scan covers the ui source files', () => {
    expect(files.length).toBeGreaterThan(40);
  });

  it('Req 12.11: no emoji, no img or image element, no data: URI and only url(#id) references', () => {
    for (const { path, text } of files) {
      expect(text, path).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(text, path).not.toMatch(/<img\b|<image\b/);
      expect(text, path).not.toMatch(/\bdata:[a-z]+\//);
      expect(text, path).not.toMatch(/(?<![A-Za-z])url\((?!#)/);
      expect(text, path).not.toMatch(/@font-face|font-awesome|material-icons/i);
    }
  });
});
