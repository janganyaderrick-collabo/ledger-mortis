// @vitest-environment node
// Landing redesign amendment: the hero size rules of LandingScreen.css and the fade-in of
// RealmPage.css, read as text from disk because jsdom does not apply CSS.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(resolve(repoRoot, 'src/ui/LandingScreen.css'), 'utf8');
const realmCss = readFileSync(resolve(repoRoot, 'src/ui/RealmPage.css'), 'utf8');

function rule(source: string, selector: string): string {
  const start = source.indexOf(`${selector} {`);
  if (start === -1) return '';
  return source.slice(start, source.indexOf('}', start));
}

function largestRem(text: string): number {
  return Math.max(...Array.from(text.matchAll(/(\d+(?:\.\d+)?)rem/g), (match) => Number(match[1])));
}

describe('03-atmosphere landing and realm rules', () => {
  it('Req 14.1, 10.1: the hero fills the viewport with a 100vh fallback, then 100svh', () => {
    expect(rule(css, '.landing--hero')).toMatch(/min-height: 100vh;\s*min-height: 100svh;/);
    expect(largestRem(rule(css, '.landing__copy'))).toBeLessThanOrEqual(54);
  });

  it('Req 14.7, 10.1: the h1 is a local serif stack of at most 7.5rem whose glow breathes over 8 seconds', () => {
    const title = rule(css, '.landing__title');
    expect(title).toMatch(/font-size: clamp\(3\.25rem, 10vw, 7\.5rem\)/);
    expect(title).toMatch(/Palatino/);
    // The glow breathes on the aura behind the title, by opacity only (no repaint of the text).
    expect(rule(css, '.landing__aura')).toMatch(
      /animation: landing-title-breathe 8s ease-in-out infinite alternate;/,
    );
    expect(css).not.toMatch(/@font-face|@import|url\(/);
  });

  it('Req 14.3: the entrance button is a framed, glowing plaque that keeps the focus outline free', () => {
    const button = rule(css, '.landing__enter');
    expect(button).toMatch(/border: 2px solid var\(--ember\)/);
    expect(button).toMatch(/text-transform: uppercase/);
    expect(button).toMatch(/min-height: 64px/);
    expect(rule(css, '.landing__enter::after')).toMatch(
      /animation: landing-door-glow 4s ease-in-out infinite alternate;/,
    );
    expect(css).not.toMatch(/outline\s*:/);
  });

  it('Req 18.1: no style sheet rule depends on a Lights-On theme', () => {
    expect(css).not.toMatch(/data-theme|lights-on/);
    expect(realmCss).not.toMatch(/data-theme|lights-on/);
  });

  it('Req 14.28, 19.12: the graveyard rises once, 0.9 seconds after a 0.5 second shudder, and not under reduced motion', () => {
    expect(realmCss).toMatch(
      /\.stage-enter \{\s*animation: stage-enter 0\.9s ease-out 0\.5s backwards;\s*\}/,
    );
    const reduced = realmCss.slice(realmCss.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduced).toContain('.stage-enter');
  });

  it('Req 18.4: the Module 0 and Module 2 specs carry the Lights-On removal note', () => {
    for (const spec of ['00-foundation', '02-graveyard']) {
      const text = readFileSync(resolve(repoRoot, `.kiro/specs/${spec}/requirements.md`), 'utf8');
      expect(text, spec).toMatch(/## Amendment \(Kiroween landing redesign, owner revision 2\)/);
      expect(text, spec).toMatch(/Lights-On/);
    }
  });
});
