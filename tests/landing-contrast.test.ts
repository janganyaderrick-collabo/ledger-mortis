// @vitest-environment node
// Landing redesign: the hero text sits on an ink scrim over the moonlit scene. This file resolves
// the tokens from tokens.css, lays the scrim over the scene colours and checks the text contrast.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AA_NORMAL, contrastRatio, parseHex } from '../src/ui/a11y/contrast';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tokensCss = readFileSync(resolve(repoRoot, 'src/styles/tokens.css'), 'utf8');
const landingCss = readFileSync(resolve(repoRoot, 'src/ui/LandingScreen.css'), 'utf8');

interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

const MIX =
  /color-mix\(in srgb,\s*var\(--([a-z-]+)\)\s+(\d+(?:\.\d+)?)%,\s*var\(--([a-z-]+)\)\s*\)/;

function blend(top: Rgb, share: number, bottom: Rgb): Rgb {
  return {
    r: top.r * share + bottom.r * (1 - share),
    g: top.g * share + bottom.g * (1 - share),
    b: top.b * share + bottom.b * (1 - share),
  };
}

// Resolves a token that is a hex literal or a color-mix of two opaque tokens.
function token(name: string): Rgb {
  const text = new RegExp(`--${name}:\\s*([^;]+);`).exec(tokensCss)?.[1]?.trim() ?? '';
  if (/^#[0-9a-fA-F]{6}$/.test(text)) return parseHex(text);
  const parts = MIX.exec(text);
  if (parts?.[1] === undefined || parts[3] === undefined) {
    throw new Error(`--${name} is not an opaque mix: ${text}`);
  }
  return blend(token(parts[1]), Number(parts[2]) / 100, token(parts[3]));
}

function hex(colour: Rgb): string {
  const part = (value: number): string => Math.round(value).toString(16).padStart(2, '0');
  return `#${part(colour.r)}${part(colour.g)}${part(colour.b)}`;
}

// The lowest ink share of the scrim across the text column: the 55 percent stop.
function scrimFloor(): number {
  const rule = /\.landing--hero::before\s*\{[\s\S]*?\}/.exec(landingCss)?.[0] ?? '';
  const shares = Array.from(
    rule.matchAll(/color-mix\(in srgb, var\(--ink\) (\d+)%, transparent\)/g),
    (match) => Number(match[1]),
  );
  return Math.min(...shares) / 100;
}

const ink = token('ink');
const ground = token('scene-ground');
// Three mist sheets (fill-opacity 0.36, 0.30 and 0.24) stacked over the ground.
const mistStack = blend(
  token('scene-mist'),
  0.24,
  blend(token('scene-mist'), 0.3, blend(token('scene-mist'), 0.36, ground)),
);
const behindText: Readonly<Record<string, Rgb>> = {
  'sky top': token('scene-sky-top'),
  'sky bottom': token('scene-sky-bottom'),
  cloud: token('scene-cloud'),
  hills: blend(token('scene-silhouette'), 0.72, token('scene-sky-bottom')),
  'mist over ground': mistStack,
};

describe('landing hero contrast', () => {
  it('Req 14.19, 13.21: the scrim keeps at least 70 percent ink across the text column', () => {
    expect(scrimFloor()).toBeGreaterThanOrEqual(0.7);
  });

  it('Req 14.19, 13.21: bone, ember and ghost text reach 4.5:1 on the scrim over every scene colour behind the text', () => {
    const floor = scrimFloor();
    for (const [where, colour] of Object.entries(behindText)) {
      const background = hex(blend(ink, floor, colour));
      for (const text of ['bone', 'ember', 'ghost']) {
        const ratio = contrastRatio(hex(token(text)), background);
        expect(ratio, `--${text} over the scrim on ${where}`).toBeGreaterThanOrEqual(AA_NORMAL);
      }
    }
  });

  it('Req 14.19: bone text stays at 4.5:1 even where the moon sits behind the scrim', () => {
    const background = hex(blend(ink, scrimFloor(), token('scene-moon')));
    expect(contrastRatio(hex(token('bone')), background)).toBeGreaterThanOrEqual(AA_NORMAL);
  });

  it('Req 14.20: the hero button pairs reach 4.5:1: ink on ember, and bone on fog', () => {
    expect(contrastRatio(hex(ink), hex(token('ember')))).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(contrastRatio(hex(token('bone')), hex(token('fog')))).toBeGreaterThanOrEqual(AA_NORMAL);
  });
});

describe('Summon panel contrast', () => {
  const importCss = readFileSync(resolve(repoRoot, 'src/ui/import/ImportScreen.css'), 'utf8');

  // The share of text colour in each placeholder colour-mix of ImportScreen.css.
  function placeholderShares(): number[] {
    return Array.from(
      importCss.matchAll(
        /::placeholder\s*\{\s*color: color-mix\(in srgb, var\(--[a-z-]+\) (\d+)%/g,
      ),
      (match) => Number(match[1]) / 100,
    );
  }

  it('Req 16.2, 13.21: the placeholder example (bone mixed into ink, on ink) reaches 4.5:1', () => {
    const shares = placeholderShares();
    expect(shares.length).toBeGreaterThan(0);
    const bone = token('bone');
    for (const share of shares) {
      expect(contrastRatio(hex(blend(bone, share, ink)), hex(ink))).toBeGreaterThanOrEqual(
        AA_NORMAL,
      );
    }
  });

  it('Req 14.31: ink text in a carved pumpkin mouth reaches 4.5:1 from the edge (ember) to the candle centre', () => {
    // The mouth runs from --scene-window at the cut edge to --scene-window mixed with 45 percent
    // --bone at the centre; the flickering candle over it adds at most 40 percent of --bone.
    // Each of those is a background for ink text.
    const edge = token('scene-window');
    const centre = blend(edge, 0.55, token('bone'));
    for (const background of [
      edge,
      centre,
      blend(token('bone'), 0.4, edge),
      blend(token('bone'), 0.4, centre),
    ]) {
      expect(contrastRatio(hex(ink), hex(background))).toBeGreaterThanOrEqual(AA_NORMAL);
    }
  });

  it('Req 14.32, 14.33: text on the ghost, the cauldron, the lantern and the coffin reaches 4.5:1', () => {
    const bone = hex(token('bone'));
    // Ghost: ink on the shroud, from its top to its bottom colour.
    for (const name of ['scene-shroud-top', 'scene-shroud-bottom']) {
      expect(contrastRatio(hex(ink), hex(token(name))), name).toBeGreaterThanOrEqual(AA_NORMAL);
    }
    // Cauldron: bone and ghost text on the lightest pot colour.
    const pot = blend(token('scene-silhouette'), 0.7, token('fog'));
    expect(contrastRatio(bone, hex(pot))).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(contrastRatio(hex(token('ghost')), hex(pot))).toBeGreaterThanOrEqual(AA_NORMAL);
    // Lantern: bone and ghost text on the brightest glass colour under the text.
    const glass = blend(token('ghost'), 0.3, ink);
    expect(contrastRatio(bone, hex(glass))).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(
      contrastRatio(hex(token('ghost')), hex(blend(token('ghost'), 0.12, ink))),
    ).toBeGreaterThanOrEqual(AA_NORMAL);
    // Coffin: bone on the lighter wood colour.
    const wood = blend(token('ember'), 0.22, ink);
    expect(contrastRatio(bone, hex(wood))).toBeGreaterThanOrEqual(AA_NORMAL);
  });

  it('Req 14.3: the entrance button text reaches 4.5:1 on its warmest stone colour', () => {
    // The ember glow inside the button is at most 30 percent at the text line (it is strongest
    // at the bottom edge), over the fog at the top of the stone gradient.
    const warmest = blend(token('ember'), 0.3, token('fog'));
    expect(contrastRatio(hex(token('bone')), hex(warmest))).toBeGreaterThanOrEqual(AA_NORMAL);
  });

  it('Req 16.2, 16.4: the Summon button, the hint and the issue notes reach 4.5:1', () => {
    expect(contrastRatio(hex(ink), hex(token('ghost')))).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(contrastRatio(hex(token('ghost')), hex(token('fog')))).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(contrastRatio(hex(token('ember')), hex(token('fog')))).toBeGreaterThanOrEqual(AA_NORMAL);
  });
});
