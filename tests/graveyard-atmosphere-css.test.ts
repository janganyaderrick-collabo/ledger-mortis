// @vitest-environment node
// Style sheets are read as text from disk: jsdom does not apply CSS and cannot simulate the
// prefers-reduced-motion media query, so these tests check the rules in the files themselves.
// Later Module 3 tasks add their style sheets to MODULE_3_SHEETS and extend this file.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const MODULE_3_SHEETS = [
  'src/ui/graveyard/Backdrop.css',
  'src/ui/graveyard/Mist.css',
  'src/ui/atmosphere/FogSheet.css',
  'src/ui/landing/LandingBackdrop.css',
  'src/ui/LandingScreen.css',
  'src/ui/landing/LandingDetails.css',
  'src/ui/import/ImportScreen.css',
  'src/ui/RealmPage.css',
  'src/ui/realm/RealmRoom.css',
  'src/ui/realm/GateEntrance.css',
  'src/ui/realm/SpiritBoard.css',
  'src/ui/realm/SeanceTable.css',
] as const;

const BASE_TOKENS = [
  '--ink',
  '--fog',
  '--bone',
  '--ember',
  '--ghost',
  '--blood',
  '--blood-text',
] as const;
const SURFACE_TOKENS = ['--surface-bg', '--surface-text'] as const;

function read(path: string): string {
  return readFileSync(resolve(repoRoot, path), 'utf8');
}

// The names of the Scene_Tokens that tokens.css defines.
const sceneTokens = Array.from(
  read('src/styles/tokens.css').matchAll(/(--scene-[a-z-]+)\s*:/g),
  (match) => match[1] ?? '',
);

// Returns the text between the braces of the first block that follows the marker.
function blockAfter(css: string, marker: string): string {
  const start = css.indexOf(marker);
  if (start === -1) return '';
  const open = css.indexOf('{', start);
  let depth = 0;
  for (let index = open; index < css.length; index += 1) {
    if (css[index] === '{') depth += 1;
    if (css[index] === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(open + 1, index);
    }
  }
  return '';
}

const REDUCED_MOTION = '@media (prefers-reduced-motion: reduce)';

function withoutReducedMotion(css: string): string {
  const block = blockAfter(css, REDUCED_MOTION);
  return block === '' ? css : css.replace(block, '');
}

// Selectors of the rules that declare an animation (outside the reduced-motion block).
function animatedSelectors(source: string): string[] {
  const css = source.replace(/\/\*[\s\S]*?\*\//g, '');
  const outside = withoutReducedMotion(css).replace(
    /@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*\s*\}/g,
    '',
  );
  const found: string[] = [];
  for (const rule of outside.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (/(^|[;\s])animation\s*:/.test(rule[2] ?? '')) {
      found.push(...(rule[1] ?? '').split(',').map((selector) => selector.trim()));
    }
  }
  return found;
}

function loopingDurations(css: string): number[] {
  const durations: number[] = [];
  for (const declaration of css.matchAll(/(?:^|[;\s{])animation\s*:\s*([^;]+);/g)) {
    const text = declaration[1] ?? '';
    if (!/\binfinite\b/.test(text)) continue;
    const time = /(\d+(?:\.\d+)?)(ms|s)\b/.exec(text);
    if (time?.[1] === undefined) continue;
    durations.push(time[2] === 'ms' ? Number(time[1]) / 1000 : Number(time[1]));
  }
  return durations;
}

describe('03-atmosphere Module 3 style sheets', () => {
  for (const sheet of MODULE_3_SHEETS) {
    const css = read(sheet);

    it(`Req 11.4, 13.8: ${sheet} sets animation: none for every animated selector under prefers-reduced-motion`, () => {
      const selectors = animatedSelectors(css);
      if (selectors.length === 0 && !/@keyframes/.test(css)) return;
      expect(selectors.length).toBeGreaterThan(0);
      const reduced = blockAfter(css, REDUCED_MOTION);
      expect(reduced, 'missing prefers-reduced-motion block').not.toBe('');
      expect(reduced).toMatch(/animation:\s*none;/);
      for (const selector of selectors) expect(reduced, selector).toContain(selector);
    });

    it(`Req 11.6, 13.8: ${sheet} has no looping animation shorter than 3 seconds`, () => {
      for (const seconds of loopingDurations(css)) expect(seconds).toBeGreaterThanOrEqual(3);
    });

    it(`Req 2.9, 11.11, 13.8: ${sheet} has no hard-coded colour, no network text and only url(#id)`, () => {
      expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(css).not.toMatch(/\b(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch)\(/);
      expect(css).not.toMatch(/https?:|@import|@font-face/);
      expect(css).not.toMatch(/url\((?!#)/);
    });

    it(`Req 13.8: ${sheet} uses only Base_Tokens, Scene_Tokens and surface tokens`, () => {
      const names = Array.from(css.matchAll(/var\((--[a-z-]+)/g), (match) => match[1] ?? '');
      const allowed: readonly string[] = [...BASE_TOKENS, ...SURFACE_TOKENS, ...sceneTokens];
      for (const name of names) expect(allowed, name).toContain(name);
    });

    it(`Req 11.7: ${sheet} removes no outline`, () => {
      expect(css).not.toMatch(/outline\s*:\s*(none|0)\b/);
      expect(css).not.toMatch(/outline-style\s*:\s*none/);
    });
  }

  it('Req 2.4, 2.6: the star twinkle default is 4 to 9 seconds and the moon halo breathes in at least 8 seconds', () => {
    const css = read('src/ui/graveyard/Backdrop.css');
    const twinkle =
      /\.graveyard__star--twinkle\s*\{[^}]*animation:\s*graveyard-twinkle\s+(\d+)s/.exec(css);
    expect(Number(twinkle?.[1])).toBeGreaterThanOrEqual(4);
    expect(Number(twinkle?.[1])).toBeLessThanOrEqual(9);
    const halo =
      /\.graveyard__moon-halo\s*\{[^}]*animation:\s*graveyard-moon-breathe\s+(\d+)s/.exec(css);
    expect(Number(halo?.[1])).toBeGreaterThanOrEqual(8);
    // Opacity range from 0.3 to 1 for stars and 0.7 to 1 for the halo.
    expect(blockAfter(css, '@keyframes graveyard-twinkle')).toMatch(/opacity:\s*0\.3/);
    expect(blockAfter(css, '@keyframes graveyard-moon-breathe')).toMatch(/opacity:\s*0\.7/);
  });

  it('Req 2.9, 3.1, 3.5: every Scene_Token that the sheet uses is defined in tokens.css', () => {
    const css = read('src/ui/graveyard/Backdrop.css');
    const used = Array.from(css.matchAll(/var\((--scene-[a-z-]+)/g), (match) => match[1] ?? '');
    expect(used.length).toBeGreaterThan(5);
    for (const name of used) expect(sceneTokens, name).toContain(name);
  });
});

describe('03-atmosphere mist, ground fog and light shaft sheets', () => {
  const fogSheetCss = read('src/ui/atmosphere/FogSheet.css');
  const mistCss = read('src/ui/graveyard/Mist.css');

  function layerAnimation(layer: number): { keyframes: string; seconds: number } {
    const rule = new RegExp(
      `\\.fog-sheet--layer-${String(layer)}\\s*\\{[^}]*animation:\\s*(fog-drift-(?:left|right))\\s+(\\d+)s\\s+ease-in-out\\s+infinite\\s+alternate;`,
    ).exec(fogSheetCss);
    return { keyframes: rule?.[1] ?? '', seconds: Number(rule?.[2]) };
  }

  it('Req 4.10: the five mist layers drift with the periods 46, 38, 31, 25 and 19 seconds', () => {
    expect([0, 1, 2, 3, 4].map((layer) => layerAnimation(layer).seconds)).toEqual([
      46, 38, 31, 25, 19,
    ]);
  });

  it('Req 4.19: adjacent layers drift in opposite directions and each sheet scales from 1 to 1.06', () => {
    for (let layer = 1; layer <= 4; layer += 1) {
      expect(layerAnimation(layer).keyframes).not.toBe('');
      expect(layerAnimation(layer).keyframes).not.toBe(layerAnimation(layer - 1).keyframes);
    }
    for (const name of ['fog-drift-right', 'fog-drift-left']) {
      const frames = blockAfter(fogSheetCss, `@keyframes ${name}`);
      expect(frames).toMatch(/scale\(1\)/);
      expect(frames).toMatch(/scale\(1\.06\)/);
      // 120 units sideways in total and 40 units up.
      expect(frames).toMatch(/translate\(-?60px, 0\)/);
      expect(frames).toMatch(/translate\(-?60px, -40px\)/);
    }
  });

  it('Req 4.11: the Module 2 fog rectangle is recoloured with --scene-mist from Mist.css, not from GraveyardView.css', () => {
    expect(mistCss).toMatch(
      /\.graveyard__svg \.graveyard__fog\s*\{[^}]*fill:\s*var\(--scene-mist\)/,
    );
    expect(read('src/ui/graveyard/GraveyardView.css')).not.toMatch(/--scene-/);
  });

  it('Req 4.13: the ground fog drifts as one sheet with a period of 52 seconds', () => {
    expect(mistCss).toMatch(
      /\.graveyard__ground-fog\s*\{[^}]*animation:\s*graveyard-ground-drift\s+52s\s+ease-in-out\s+infinite\s+alternate;/,
    );
  });

  it('Req 4.15: the three light shafts breathe between 0.7 and 1 with the periods 13, 17 and 21 seconds', () => {
    for (const [index, seconds] of [
      [0, 13],
      [1, 17],
      [2, 21],
    ] as const) {
      expect(mistCss).toMatch(
        new RegExp(
          `\\.graveyard__shaft--${String(index)}\\s*\\{[^}]*animation:\\s*graveyard-shaft-breathe\\s+${String(seconds)}s`,
        ),
      );
    }
    const frames = blockAfter(mistCss, '@keyframes graveyard-shaft-breathe');
    expect(frames).toMatch(/opacity:\s*0\.7/);
    expect(frames).toMatch(/opacity:\s*1;/);
  });

  it('Req 4.12, 11.4: a leaving mist layer fades its fill-opacity out in 3 seconds, and the reduced-motion block stops it', () => {
    expect(mistCss).toMatch(/\.graveyard__mist\s*\{[^}]*transition:\s*fill-opacity\s+3s\s+linear;/);
    expect(mistCss).toMatch(/\.graveyard__mist\[data-calm-leaving\]\s*\{[^}]*fill-opacity:\s*0;/);
    const reduced = blockAfter(mistCss, REDUCED_MOTION);
    expect(reduced).toMatch(/\.graveyard__mist\s*\{\s*transition:\s*none;/);
  });

  it('Req 11.4, 4.18: the drift of every mist layer and of the ground fog is switched off under reduced motion', () => {
    const reduced = blockAfter(fogSheetCss, REDUCED_MOTION);
    for (let layer = 0; layer <= 4; layer += 1) {
      expect(reduced).toContain(`.fog-sheet--layer-${String(layer)}`);
    }
    expect(blockAfter(mistCss, REDUCED_MOTION)).toContain('.graveyard__ground-fog');
  });
});
