// @vitest-environment node
// Owner revision 6: every text pair of the haunted graveyard and the Exorcism, computed from the
// tokens of tokens.css and checked against the colours that the style sheets actually use.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AA_NORMAL, contrastRatio, parseHex } from '../src/ui/a11y/contrast';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path: string): string => readFileSync(resolve(repoRoot, path), 'utf8');
const tokensCss = read('src/styles/tokens.css');
const stageCss = read('src/ui/graveyard/GraveyardStage.css');
const altarCss = read('src/ui/graveyard/ExorcismAltar.css');
const certificateCss = read('src/ui/exorcism/DeathCertificate.css');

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

function token(name: string): Rgb {
  const text = new RegExp(`--${name}:\\s*([^;]+);`).exec(tokensCss)?.[1]?.trim() ?? '';
  if (/^#[0-9a-fA-F]{6}$/.test(text)) return parseHex(text);
  const parts = MIX.exec(text);
  if (parts?.[1] === undefined || parts[3] === undefined) throw new Error(`--${name}: ${text}`);
  return blend(token(parts[1]), Number(parts[2]) / 100, token(parts[3]));
}

function hex(colour: Rgb): string {
  const part = (value: number): string => Math.round(value).toString(16).padStart(2, '0');
  return `#${part(colour.r)}${part(colour.g)}${part(colour.b)}`;
}

const ratio = (text: Rgb, background: Rgb): number => contrastRatio(hex(text), hex(background));
const mix = (a: Rgb, percent: number, b: Rgb): Rgb => blend(a, percent / 100, b);

const ink = token('ink');
const fog = token('fog');
const bone = token('bone');
const ember = token('ember');
const ghost = token('ghost');
const bloodText = token('blood-text');

// The panels: fog 85% into ink, as in both sheets.
const panel = mix(fog, 85, ink);

describe('03-atmosphere haunted graveyard contrast', () => {
  it('Req 20.13, 11.10: the panels of the legend, the ward and the Exorcism are fog 85% into ink, with bone and ember text on them', () => {
    for (const css of [stageCss, altarCss]) {
      expect(css).toMatch(/background: color-mix\(in srgb, var\(--fog\) 85%, var\(--ink\)\);/);
    }
    expect(ratio(bone, panel)).toBeGreaterThanOrEqual(AA_NORMAL);
    // The yearly savings are ember text on the soul panel.
    expect(altarCss).toMatch(/\.exorcism__saved \{[^}]*color: var\(--ember\);/);
    expect(ratio(ember, panel)).toBeGreaterThanOrEqual(AA_NORMAL);
  });

  it('Req 20.13: the steps of the ritual: bone on fog, ink on ember for the step to do now, and the numbers', () => {
    expect(ratio(bone, fog)).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(ratio(ink, ember)).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(ratio(ink, ghost)).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(ratio(ember, ink)).toBeGreaterThanOrEqual(AA_NORMAL);
  });

  it('Req 20.13: the coffin cards: bone and ghost text at the lightest point of the wood, under the cold glow', () => {
    const wood = mix(ember, 12, fog);
    // The glow inside the coffin is ghost at 22% at its brightest.
    const glow = mix(ghost, 22, wood);
    for (const surface of [wood, glow]) {
      expect(ratio(bone, surface)).toBeGreaterThanOrEqual(AA_NORMAL);
      expect(ratio(ghost, surface)).toBeGreaterThanOrEqual(AA_NORMAL);
    }
    expect(altarCss).toMatch(/color-mix\(in srgb, var\(--ember\) 12%, var\(--fog\)\)/);
    expect(altarCss).toMatch(/color-mix\(in srgb, var\(--ghost\) 22%, transparent\)/);
  });

  it('Req 20.13: the Banish button is ink on ghost, also on hover; a banished coffin says Banished in blood-text on fog', () => {
    expect(ratio(ink, ghost)).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(ratio(ink, mix(ghost, 75, bone))).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(altarCss).toMatch(
      /\.ghost-card--banished \.ghost-card__state \{[^}]*color: var\(--blood-text\);/,
    );
    expect(ratio(bloodText, fog)).toBeGreaterThanOrEqual(AA_NORMAL);
    // Bring back: bone on the ashen coffin, also with the hover tint of bone at 10%.
    expect(ratio(bone, fog)).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(ratio(bone, mix(bone, 10, fog))).toBeGreaterThanOrEqual(AA_NORMAL);
  });

  it('Req 14.1, 20.13: the Death Certificate strip: bone on the panel, ink on the bone button and on its hover', () => {
    expect(certificateCss).toMatch(
      /background: color-mix\(in srgb, var\(--fog\) 85%, var\(--ink\)\);/,
    );
    expect(ratio(bone, panel)).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(ratio(ink, bone)).toBeGreaterThanOrEqual(AA_NORMAL);
    expect(ratio(ink, mix(bone, 85, ember))).toBeGreaterThanOrEqual(AA_NORMAL);
  });

  it('Req 3.8, 20.13: epitaphs stay bone on stone, above the mist and the vignette', () => {
    expect(ratio(bone, token('scene-stone-top'))).toBeGreaterThanOrEqual(AA_NORMAL);
    // The vignette is a stage layer below the stones, so it never darkens an epitaph.
    expect(stageCss).toMatch(/\.graveyard-vignette \{/);
  });
});
