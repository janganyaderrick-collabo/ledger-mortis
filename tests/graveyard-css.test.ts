// @vitest-environment node
// The style sheet is read as text from disk: jsdom does not apply CSS, and it cannot simulate
// the prefers-reduced-motion media query, so these tests check the rules in the file itself.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const graveyardCss = readFileSync(resolve(repoRoot, 'src/ui/graveyard/GraveyardView.css'), 'utf8');

describe('GraveyardView style sheet', () => {
  it('Req 10.16, 15.5: animates ghosts and disables the animation under prefers-reduced-motion', () => {
    expect(graveyardCss).toMatch(/\.graveyard__ghost\s*\{[^}]*animation:\s*graveyard-ghost-float/);
    const block = /@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?\})\s*\}/.exec(
      graveyardCss,
    );
    expect(block).not.toBeNull();
    expect(block?.[1]).toMatch(/\.graveyard__ghost\s*\{\s*animation:\s*none;\s*\}/);
    // The only motion is a small vertical move.
    expect(graveyardCss).toMatch(/translateY\(-4px\)/);
    expect(graveyardCss).not.toMatch(/translateX|rotate|scale\(/);
  });

  it('Req 10.15, 16.4: uses no hard-coded colour, no external resource and no outline removal', () => {
    expect(graveyardCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(graveyardCss).not.toMatch(/\b(rgb|rgba|hsl|hsla)\(/);
    expect(graveyardCss).not.toMatch(/url\(|@import|@font-face|https?:/);
    // Req 15.4: no style removes the outline of a focusable element.
    expect(graveyardCss).not.toMatch(/outline\s*:\s*(none|0)/);
  });

  it('Req 10.15, 15.7: colours come from tokens only and --blood is not used', () => {
    const vars = Array.from(graveyardCss.matchAll(/var\((--[a-z-]+)\)/g)).map((match) => match[1]);
    const allowed = ['--ink', '--fog', '--bone', '--ghost', '--surface-bg', '--surface-text'];
    expect(vars.length).toBeGreaterThan(0);
    for (const name of vars) expect(allowed).toContain(name);
  });
});
