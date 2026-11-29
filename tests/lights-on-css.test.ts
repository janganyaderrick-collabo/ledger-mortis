// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

describe('LightsOnTable style sheet', () => {
  // Req 13.8, 15.4, 15.8: read as text, because jsdom does not apply CSS.
  const css = readFileSync(resolve(repoRoot, 'src/ui/graveyard/LightsOnTable.css'), 'utf8');

  it('Req 13.8, 15.8: uses only --surface-bg and --surface-text and no hard-coded colour', () => {
    const vars = Array.from(css.matchAll(/var\((--[a-z-]+)\)/g)).map((match) => match[1]);
    expect(vars.length).toBeGreaterThan(0);
    for (const name of vars) expect(['--surface-bg', '--surface-text']).toContain(name);
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/\b(rgb|rgba|hsl|hsla)\(/);
  });

  it('Req 15.4: does not remove the outline and loads nothing external', () => {
    expect(css).not.toMatch(/outline\s*:\s*(none|0)/);
    expect(css).not.toMatch(/url\(|@import|@font-face|https?:/);
  });
});
