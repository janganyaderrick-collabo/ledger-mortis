// @vitest-environment node
// Exclusion rule: every .ts and .tsx file under src/ui and src/core/analysis is scanned, except
// test files (*.test.ts, *.test.tsx, *.property.test.ts) and testkits (*.testkit.ts), because
// those name the forbidden words as data. This scan test itself lives in tests/, outside the scan.
// The only URL allowed is the SVG namespace "http://www.w3.org/2000/svg".
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

function sourceFiles(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...sourceFiles(full));
    } else if (
      /\.tsx?$/.test(entry.name) &&
      !/\.test\.tsx?$/.test(entry.name) &&
      !/\.testkit\.ts$/.test(entry.name)
    ) {
      found.push(full);
    }
  }
  return found;
}

const FORBIDDEN: ReadonlyArray<readonly [string, RegExp]> = [
  ['fetch', /\bfetch\b/],
  ['XMLHttpRequest', /\bXMLHttpRequest\b/],
  ['WebSocket', /\bWebSocket\b/],
  ['EventSource', /\bEventSource\b/],
  ['sendBeacon', /\bsendBeacon\b/],
  ['localStorage', /\blocalStorage\b/],
  ['sessionStorage', /\bsessionStorage\b/],
  ['indexedDB', /\bindexedDB\b/],
  ['document.cookie', /\bdocument\.cookie\b/],
  ['external URL', /https?:\/\//],
];

function violations(text: string): string[] {
  const cleaned = text.split(SVG_NAMESPACE).join('');
  return FORBIDDEN.filter(([, pattern]) => pattern.test(cleaned)).map(([name]) => name);
}

const files = [
  ...sourceFiles(resolve(repoRoot, 'src/ui')),
  ...sourceFiles(resolve(repoRoot, 'src/core/analysis')),
];

describe('network and storage scan', () => {
  it('Req 16.1: the scan covers source files', () => {
    expect(files.length).toBeGreaterThan(10);
    expect(files.some((file) => file.endsWith('GraveyardView.tsx'))).toBe(true);
    expect(files.some((file) => file.endsWith('recurring.ts'))).toBe(true);
    expect(files.some((file) => file.endsWith('.test.tsx'))).toBe(false);
  });

  it('Req 16.1, 16.2, 16.3, 16.4, 16.9: no network, storage, cookie or external URL in src/ui and src/core/analysis', () => {
    for (const file of files) {
      expect(violations(readFileSync(file, 'utf8')), file).toStrictEqual([]);
    }
  });

  it('Req 16.4: the detector flags forbidden words and lets only the SVG namespace through', () => {
    expect(violations(`const a = "${SVG_NAMESPACE}";`)).toStrictEqual([]);
    expect(violations('fetch("x")')).toStrictEqual(['fetch']);
    expect(violations('window.localStorage')).toStrictEqual(['localStorage']);
    expect(violations('"https://example.test/a"')).toStrictEqual(['external URL']);
    expect(violations('"http://www.w3.org/1999/xhtml"')).toStrictEqual(['external URL']);
  });
});
