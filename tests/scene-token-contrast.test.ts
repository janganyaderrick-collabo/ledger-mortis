// @vitest-environment node
// tokens.css is read as text from the repository root. The Scene_Tokens are color-mix expressions,
// so this file mixes them with a small local calculator before it checks contrast.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AA_NORMAL, contrastRatio, parseHex } from '../src/ui/a11y/contrast';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tokensCss = readFileSync(resolve(repoRoot, 'src/styles/tokens.css'), 'utf8');

const BASE_TOKENS = ['ink', 'fog', 'bone', 'ember', 'ghost', 'blood', 'blood-text'] as const;

const SCENE_TOKENS = [
  'scene-sky-top',
  'scene-sky-bottom',
  'scene-moon',
  'scene-moon-glow',
  'scene-ground',
  'scene-silhouette',
  'scene-stone-top',
  'scene-stone-bottom',
  'scene-moss',
  'scene-mist',
  'scene-cloud',
  'scene-window',
  'scene-shroud-top',
  'scene-shroud-bottom',
  'scene-socket',
  'scene-firefly',
  'scene-parchment',
  'scene-slab',
  'scene-note',
  'scene-candle',
  'scene-scrim',
  'scene-paper-edge',
  'scene-paper-stain',
  'scene-grave-mist',
  'scene-blood-moon',
  'scene-blood-glow',
  'scene-blood-sky',
  'scene-grave-glow',
] as const;

interface Rgba {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

const OPERAND = String.raw`(var\(--[a-z-]+\)|transparent)`;
const MIX = new RegExp(
  String.raw`color-mix\(in srgb,\s*${OPERAND}\s+(\d+(?:\.\d+)?)%,\s*${OPERAND}\s*\)`,
);

function declaration(name: string): string {
  const match = new RegExp(`--${name}:\\s*([^;]+);`).exec(tokensCss);
  if (match?.[1] === undefined) throw new Error(`Token --${name} not found in tokens.css`);
  return match[1].trim();
}

function operand(text: string): Rgba {
  if (text === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  const name = /var\(--([a-z-]+)\)/.exec(text)?.[1];
  if (name === undefined) throw new Error(`Cannot read operand ${text}`);
  return colourOf(name);
}

// Mixes in premultiplied sRGB, as color-mix(in srgb, ...) does.
function mix(first: Rgba, percent: number, second: Rgba): Rgba {
  const p = percent / 100;
  const alpha = first.a * p + second.a * (1 - p);
  const channel = (a: number, b: number): number =>
    alpha === 0 ? 0 : (a * first.a * p + b * second.a * (1 - p)) / alpha;
  return {
    r: channel(first.r, second.r),
    g: channel(first.g, second.g),
    b: channel(first.b, second.b),
    a: alpha,
  };
}

function colourOf(name: string): Rgba {
  const text = declaration(name);
  if (/^#[0-9a-fA-F]{6}$/.test(text)) return { ...parseHex(text), a: 1 };
  const parts = MIX.exec(text);
  if (parts?.[1] === undefined || parts[2] === undefined || parts[3] === undefined) {
    throw new Error(`--${name} is neither a hex literal nor a color-mix of two operands`);
  }
  return mix(operand(parts[1]), Number(parts[2]), operand(parts[3]));
}

function hexOf(colour: Rgba): string {
  const part = (value: number): string => Math.round(value).toString(16).padStart(2, '0');
  return `#${part(colour.r)}${part(colour.g)}${part(colour.b)}`;
}

describe('03-atmosphere scene tokens', () => {
  it('Req 2.10: every Scene_Token is a color-mix of Base_Tokens (or transparent) with no hex literal', () => {
    for (const name of SCENE_TOKENS) {
      const text = declaration(name);
      expect(text, name).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      const parts = MIX.exec(text);
      expect(parts, `${name} is not a color-mix in srgb`).not.toBeNull();
      for (const part of [parts?.[1], parts?.[3]]) {
        if (part === undefined || part === 'transparent') continue;
        const base = /var\(--([a-z-]+)\)/.exec(part)?.[1] ?? '';
        expect(BASE_TOKENS as readonly string[], `${name} uses ${part}`).toContain(base);
      }
    }
  });

  it('Req 2.10, 13.9: the local mixer follows color-mix, including a mix with transparent', () => {
    const scrim = colourOf('scene-scrim');
    const ink = colourOf('ink');
    expect(scrim.a).toBeCloseTo(0.78, 5);
    expect([scrim.r, scrim.g, scrim.b]).toEqual([ink.r, ink.g, ink.b]);
    const stoneTop = colourOf('scene-stone-top');
    const bone = colourOf('bone');
    const fog = colourOf('fog');
    expect(stoneTop.r).toBeCloseTo(0.22 * bone.r + 0.78 * fog.r, 5);
    expect(stoneTop.a).toBe(1);
  });

  it('Req 3.8: the lightest stone colour contains at most 25 percent of bone', () => {
    const percent = Number(
      /color-mix\(in srgb,\s*var\(--bone\)\s+(\d+(?:\.\d+)?)%/.exec(
        declaration('scene-stone-top'),
      )?.[1],
    );
    expect(percent).toBeGreaterThan(0);
    expect(percent).toBeLessThanOrEqual(25);
  });

  it('Req 3.8, 13.9: --bone on the lightest and the darkest stone colour is at least 4.5:1', () => {
    const bone = hexOf(colourOf('bone'));
    for (const name of ['scene-stone-top', 'scene-stone-bottom']) {
      const ratio = contrastRatio(bone, hexOf(colourOf(name)));
      expect(ratio, `--bone on --${name}`).toBeGreaterThanOrEqual(AA_NORMAL);
    }
    const top = hexOf(colourOf('scene-stone-top'));
    const bottom = hexOf(colourOf('scene-stone-bottom'));
    // The top colour is the lighter one, so it is the lowest-contrast background for bone text.
    expect(contrastRatio(bone, top)).toBeLessThan(contrastRatio(bone, bottom));
  });

  it('Req 13.9, 2.10: tokens.css still holds exactly 7 hex colour literals', () => {
    const literals = tokensCss.match(/#[0-9a-fA-F]{6}\b/g) ?? [];
    expect(literals).toHaveLength(7);
  });
});
