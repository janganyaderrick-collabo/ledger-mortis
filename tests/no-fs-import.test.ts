// @vitest-environment node
// Req 12.1, 12.8: the app runs only in the browser. No file under src imports the Node file system
// or path modules; only the repository tests in tests/ read files from disk.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const srcRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src');

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return sources(full);
    return /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

describe('no Node modules in the browser code', () => {
  it('Req 12.1, 12.8, 13.10: no file under src imports fs, path or child_process', () => {
    const files = sources(srcRoot);
    expect(files.length).toBeGreaterThan(100);
    for (const file of files) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(
        /from\s+['"](node:)?(fs|path|child_process)(\/[a-z]+)?['"]/,
      );
    }
  });
});
