// @vitest-environment node
// Steering (graveyard.md, parsing.md): no brand names in UI text or samples. This scan reads every
// source file under src/ui and src/samples, except tests and testkits (they name the words as data).
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const BRANDS: readonly RegExp[] = [/\bkiro(ween)?\b/i, /\bm-?pesa\b/i, /\bsafaricom\b/i];

function sourceFiles(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...sourceFiles(full));
    else if (/\.(tsx?|css)$/.test(entry.name) && !/\.(test\.tsx?|testkit\.ts)$/.test(entry.name)) {
      found.push(full);
    }
  }
  return found;
}

const files = [
  ...sourceFiles(resolve(repoRoot, 'src/ui')),
  ...sourceFiles(resolve(repoRoot, 'src/samples')),
];

describe('no brand names in the app', () => {
  it('Req 14.27: scans the UI and sample sources', () => {
    expect(files.some((file) => file.endsWith('LandingScreen.tsx'))).toBe(true);
    expect(files.some((file) => file.endsWith('csv-sample.ts'))).toBe(true);
  });

  it('Req 14.27, 12.10: no UI or sample source names a brand', () => {
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      for (const brand of BRANDS)
        expect(brand.test(text), `${file} matches ${String(brand)}`).toBe(false);
    }
  });
});
