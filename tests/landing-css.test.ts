// @vitest-environment node
// Landing redesign amendment: the hero size rules of LandingScreen.css, read as text from disk
// because jsdom does not apply CSS.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(resolve(repoRoot, 'src/ui/LandingScreen.css'), 'utf8');

function rule(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start === -1) return '';
  return css.slice(start, css.indexOf('}', start));
}

function largestRem(text: string): number {
  return Math.max(...Array.from(text.matchAll(/(\d+(?:\.\d+)?)rem/g), (match) => Number(match[1])));
}

describe('03-atmosphere landing hero rules', () => {
  it('Req 14.1, 10.1: the hero fills the viewport with a 100vh fallback, then 100svh', () => {
    const hero = rule('.landing--hero');
    expect(hero).toMatch(/min-height: 100vh;\s*min-height: 100svh;/);
    expect(largestRem(rule('.landing__copy'))).toBeLessThanOrEqual(54);
  });

  it('Req 14.7, 10.1: the h1 is a local serif stack, at most 7.5rem, and the tagline at most 42rem wide', () => {
    const title = rule('.landing__title');
    expect(title).toMatch(/font-size: clamp\(3\.25rem, 10vw, 7\.5rem\)/);
    expect(title).toMatch(/Palatino/);
    expect(title).toMatch(/serif;/);
    expect(css).not.toMatch(/@font-face|@import|url\(/);
    expect(rule('.landing__tagline')).toMatch(/max-width: 42rem/);
  });

  it('Req 14.7: the title glow breathes over 8 seconds in the dark theme', () => {
    expect(css).toMatch(/animation: landing-title-breathe 8s ease-in-out infinite alternate;/);
  });

  it('Req 14.8, 10.1: the Compact_Header h1 is at most 2.25rem and sets no min-height', () => {
    const compactTitle = rule('.landing--compact .landing__title');
    expect(largestRem(compactTitle)).toBeLessThanOrEqual(2.25);
    expect(css).not.toMatch(/\.landing--compact\s*\{[^}]*min-height/);
  });

  it('Req 14.28: the stage fade-in lasts 0.6 seconds, runs once and stops under reduced motion', () => {
    expect(css).toMatch(/\.stage-enter \{\s*animation: stage-enter 0\.6s ease-out;\s*\}/);
    const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduced).toContain('.stage-enter');
  });
});
