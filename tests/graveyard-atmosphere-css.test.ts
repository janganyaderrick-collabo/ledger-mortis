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
  'src/ui/graveyard/GraveyardStage.css',
  'src/ui/graveyard/ExorcismAltar.css',
  'src/ui/graveyard/RoamingGhost.css',
  'src/ui/graveyard/FadeInGhost.css',
  'src/ui/exorcism/DeathCertificate.css',
  'src/ui/guide/GhostGuide.css',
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
// Custom properties that the markup sets for timing, distance and fill level. They carry no colour.
const MARKUP_VARIABLES = [
  '--roam-period',
  '--roam-delay',
  '--roam-lag',
  '--roam-distance',
  '--roam-lift',
  '--rise-delay',
  '--dx',
  '--dy',
  '--eyes-open',
  '--eyes-blink',
  '--soul',
  '--fly-seconds',
  '--fly-delay',
  '--fly-light',
] as const;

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

    it(`Req 11.6, 13.8: ${sheet} has no looping animation shorter than 3 seconds (Req 8.3)`, () => {
      for (const seconds of loopingDurations(css)) expect(seconds).toBeGreaterThanOrEqual(3);
    });

    it(`Req 2.9, 11.11, 13.8: ${sheet} has no hard-coded colour, no network text and only url(#id)`, () => {
      expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(css).not.toMatch(/\b(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch)\(/);
      expect(css).not.toMatch(/https?:|@import|@font-face/);
      expect(css).not.toMatch(/url\((?!#)/);
    });

    it(`Req 13.8: ${sheet} uses only Base_Tokens, Scene_Tokens and surface tokens (Req 16.7)`, () => {
      const names = Array.from(css.matchAll(/var\((--[a-z-]+)/g), (match) => match[1] ?? '');
      const allowed: readonly string[] = [
        ...BASE_TOKENS,
        ...SURFACE_TOKENS,
        ...sceneTokens,
        ...MARKUP_VARIABLES,
      ];
      for (const name of names) expect(allowed, name).toContain(name);
    });

    it(`Req 11.7: ${sheet} removes no outline`, () => {
      expect(css).not.toMatch(/outline\s*:\s*(none|0)\b/);
      expect(css).not.toMatch(/outline-style\s*:\s*none/);
    });
  }

  it('Req 2.4, 2.6, 20.3: the star glints twinkle in 4 to 9 seconds and the moon halo layer breathes in at least 8 seconds', () => {
    const css = read('src/ui/graveyard/Backdrop.css');
    const twinkle = /\.graveyard__twinkle\s*\{[^}]*animation:\s*graveyard-twinkle\s+(\d+)s/.exec(
      css,
    );
    expect(Number(twinkle?.[1])).toBeGreaterThanOrEqual(4);
    expect(Number(twinkle?.[1])).toBeLessThanOrEqual(9);
    // The stars and the halo of the still Scene do not animate themselves.
    expect(css).not.toMatch(/\.graveyard__star--twinkle\s*\{[^}]*animation/);
    expect(css).not.toMatch(/\.graveyard__moon-halo\s*\{[^}]*animation/);
    const halo =
      /\.graveyard__moon-breath\s*\{[^}]*animation:\s*graveyard-moon-breathe\s+(\d+)s/.exec(css);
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

  it('Req 4.11, 20.7: the fog and the mist of the graveyard take the grave mist colour from Mist.css, and GraveyardView.css paints no fog', () => {
    expect(mistCss).toMatch(
      /\.graveyard__stop--grave-mist\s*\{[^}]*stop-color:\s*var\(--scene-grave-mist\)/,
    );
    expect(mistCss).toMatch(
      /\.graveyard__stage \.fog-sheet\s*\{[^}]*fill:\s*var\(--scene-grave-mist\)/,
    );
    const graveyardCss = read('src/ui/graveyard/GraveyardView.css');
    expect(graveyardCss).not.toMatch(/--scene-/);
    expect(graveyardCss).not.toMatch(/\.graveyard__fog\b/);
  });

  it('Req 4.13, 20.3: the ground fog layer drifts as one sheet with a period of 52 seconds', () => {
    expect(mistCss).toMatch(
      /\.graveyard-layer--ground-fog\s*\{[^}]*animation:\s*graveyard-ground-drift\s+52s\s+ease-in-out\s+infinite\s+alternate;/,
    );
    expect(mistCss).not.toMatch(/\.graveyard__ground-fog\s*\{[^}]*animation/);
  });

  it('Req 4.15, 20.3: the light shafts breathe together between 0.7 and 1, as one layer, in 17 seconds', () => {
    expect(mistCss).toMatch(
      /\.graveyard-layer--shafts\s*\{[^}]*animation:\s*graveyard-shaft-breathe\s+17s/,
    );
    expect(mistCss).not.toMatch(/\.graveyard__shaft--\d/);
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
    expect(blockAfter(mistCss, REDUCED_MOTION)).toContain('.graveyard-layer--ground-fog');
  });

  it('Req 16.11, 19.11: under reduced motion the sample glows are still and no Summon button runs a transition', () => {
    const importReduced = blockAfter(read('src/ui/import/ImportScreen.css'), REDUCED_MOTION);
    expect(importReduced).toMatch(/\.import__btn--primary\s*\{[^}]*animation:\s*none;/);
    expect(importReduced).toMatch(/\.import__btn\s*\{\s*transition:\s*none;/);
    const tableReduced = blockAfter(read('src/ui/realm/SeanceTable.css'), REDUCED_MOTION);
    expect(tableReduced).toContain('.seance-plaque--primary::after');
    expect(tableReduced).toMatch(/\.seance-plaque,\s*\.seance-seal\s*\{\s*transition:\s*none;/);
  });

  it('Req 21.5, 11.4: in the calm the eyes close, the vignette lifts to 0.55 and the halo widens to 1.7, each in 3 seconds, and at once under reduced motion', () => {
    const css = read('src/ui/graveyard/GraveyardStage.css');
    expect(css).toMatch(/\.graveyard-eyes__eye\s*\{\s*transition:\s*opacity\s+3s/);
    expect(css).toMatch(/\.graveyard__stage--calm \.graveyard-eyes__eye\s*\{\s*opacity:\s*0;/);
    expect(css).toMatch(/\.graveyard-vignette\s*\{\s*transition:\s*opacity\s+3s/);
    expect(css).toMatch(/\.graveyard__stage--calm \.graveyard-vignette\s*\{\s*opacity:\s*0\.55;/);
    expect(css).toMatch(/\.graveyard__moon-breath\s*\{\s*transition:\s*scale\s+3s/);
    expect(css).toMatch(/\.graveyard__stage--calm \.graveyard__moon-breath\s*\{\s*scale:\s*1\.7;/);
    // The calm never touches the fog or the colour of the moon: they show the budget.
    expect(css).not.toMatch(/--calm[^{]*\{[^}]*(fog|blood)/);
    expect(css).not.toMatch(/\.graveyard__stage--calm[^{]*(fog|moon-glow|blood)/);
    const reduced = blockAfter(css, REDUCED_MOTION);
    expect(reduced).toMatch(
      /\.graveyard-eyes__eye,\s*\.graveyard-vignette,\s*\.graveyard__moon-breath\s*\{\s*transition:\s*none;/,
    );
  });

  it('Req 6.2: the dissolve copy swirls up at least 40 units and turns at least 90 degrees in 1 second while its opacity only falls', () => {
    const css = read('src/ui/graveyard/FadeInGhost.css');
    const seconds = /\.ghost-dissolve\s*\{[^}]*animation:\s*ghost-dissolve\s+(\d+(?:\.\d+)?)s/.exec(
      css,
    );
    expect(Number(seconds?.[1])).toBeGreaterThanOrEqual(0.8);
    expect(Number(seconds?.[1])).toBeLessThanOrEqual(1.2);
    const frames = blockAfter(css, '@keyframes ghost-dissolve');
    const end = blockAfter(frames, '100%');
    expect(-Number(/translate\(0, (-?\d+)px\)/.exec(end)?.[1])).toBeGreaterThanOrEqual(40);
    expect(Number(/rotate\((\d+)deg\)/.exec(end)?.[1])).toBeGreaterThanOrEqual(90);
    const opacities = Array.from(frames.matchAll(/opacity:\s*([\d.]+)/g), (m) => Number(m[1]));
    expect(opacities[0]).toBe(1);
    expect(opacities[opacities.length - 1]).toBe(0);
    for (let index = 1; index < opacities.length; index += 1) {
      expect(opacities[index]).toBeLessThanOrEqual(opacities[index - 1] ?? 1);
    }
  });

  it('Req 7.1, 7.2, 21.4: the guide ghost is 96 pixels (72 on a phone) and floats 6 pixels in 4 seconds', () => {
    const css = read('src/ui/guide/GhostGuide.css');
    expect(css).toMatch(/\.ghost-guide__figure\s*\{[^}]*width:\s*96px;[^}]*height:\s*96px;/);
    expect(css).toMatch(/\.ghost-guide__figure\s*\{[^}]*animation:\s*ghost-guide-float\s+4s/);
    const phone = blockAfter(css, '@media (max-width: 640px)');
    expect(phone).toMatch(/width:\s*72px;\s*height:\s*72px;/);
    const frames = blockAfter(css, '@keyframes ghost-guide-float');
    expect(frames).toMatch(/translateY\(2px\)/);
    expect(frames).toMatch(/translateY\(-4px\)/);
  });

  it('Req 19.14, 20.3: the stage layers of the graveyard and the room animate only transform and opacity', () => {
    for (const sheet of [
      'src/ui/graveyard/Mist.css',
      'src/ui/graveyard/RoamingGhost.css',
      'src/ui/graveyard/GraveyardStage.css',
      'src/ui/graveyard/ExorcismAltar.css',
      'src/ui/atmosphere/FogSheet.css',
      'src/ui/realm/RealmRoom.css',
      'src/ui/realm/SpiritBoard.css',
    ]) {
      const css = read(sheet).replace(/\/\*[\s\S]*?\*\//g, '');
      for (const frames of css.matchAll(/@keyframes[^{]+\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) {
        const properties = Array.from(
          (frames[1] ?? '').matchAll(/([a-z-]+)\s*:/g),
          (match) => match[1] ?? '',
        );
        for (const property of properties)
          expect(['transform', 'opacity'], sheet).toContain(property);
      }
    }
  });
});
