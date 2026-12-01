// @vitest-environment node
// Owner revision 5: every text pair of the seance room, computed from the tokens of tokens.css.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AA_LARGE_UI, AA_NORMAL, contrastRatio, parseHex } from '../src/ui/a11y/contrast';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tokensCss = readFileSync(resolve(repoRoot, 'src/styles/tokens.css'), 'utf8');
const tableCss = readFileSync(resolve(repoRoot, 'src/ui/realm/SeanceTable.css'), 'utf8');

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

const ink = token('ink');
const bone = token('bone');
const ember = token('ember');
const blood = token('blood');
const mix = (a: Rgb, percent: number, b: Rgb): Rgb => blend(a, percent / 100, b);

describe('03-atmosphere seance room contrast', () => {
  it('Req 19.10: ink text on the ledger pages, from the centre to the darkest edge', () => {
    const centre = mix(bone, 92, ember);
    const edge = mix(bone, 70, ember);
    for (const page of [centre, edge]) {
      expect(contrastRatio(hex(ink), hex(page))).toBeGreaterThanOrEqual(AA_NORMAL);
    }
    // The placeholder: ink mixed into bone, on the darkest edge of the page.
    const share = Number(
      /::placeholder\s*\{\s*color: color-mix\(in srgb, var\(--ink\) (\d+)%, var\(--bone\)\)/.exec(
        tableCss,
      )?.[1],
    );
    expect(share).toBeGreaterThan(0);
    expect(contrastRatio(hex(mix(ink, share, bone)), hex(edge))).toBeGreaterThanOrEqual(AA_NORMAL);
  });

  it('Req 19.10: ink text on the brass plaques and on the torn scrap', () => {
    for (const plate of [mix(ember, 40, bone), mix(ember, 55, bone), mix(bone, 88, ember)]) {
      expect(contrastRatio(hex(ink), hex(plate))).toBeGreaterThanOrEqual(AA_NORMAL);
    }
  });

  it('Req 19.10: the Summon seal is large text: bone on the wax reaches 3:1 at its lightest', () => {
    const lightest = mix(blood, 80, ember);
    expect(contrastRatio(hex(bone), hex(lightest))).toBeGreaterThanOrEqual(AA_LARGE_UI);
    expect(contrastRatio(hex(bone), hex(blood))).toBeGreaterThanOrEqual(AA_LARGE_UI);
    // The seal text is uppercase serif at 1.4rem and bold: large text by WCAG.
    expect(tableCss).toMatch(/\.seance-seal \{[^}]*font-size: 1\.4rem;[^}]*font-weight: 700;/);
  });

  it('Req 19.10: the title and the lede in bone on the darkest room under them', () => {
    // The room behind the text is at most the lighter floorboard colour.
    const floor = mix(ember, 13, ink);
    expect(contrastRatio(hex(bone), hex(floor))).toBeGreaterThanOrEqual(AA_NORMAL);
  });
});
