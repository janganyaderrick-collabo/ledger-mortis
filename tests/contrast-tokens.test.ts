// @vitest-environment node
// tokens.css is read as text from the repository root: vitest gives an empty string for CSS imports.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CERTIFICATE_COLOURS } from '../src/core/analysis/certificate-text';
import { AA_NORMAL, contrastRatio } from '../src/ui/a11y/contrast';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tokensCss = readFileSync(resolve(repoRoot, 'src/styles/tokens.css'), 'utf8');

function token(name: string): string {
  const match = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`).exec(tokensCss);
  if (match?.[1] === undefined) throw new Error(`Token --${name} not found in tokens.css`);
  return match[1];
}

// Every text and background pair that the UI draws (Req 15.6).
const PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['bone', 'ink'],
  ['bone', 'fog'],
  ['ghost', 'ink'],
  ['ghost', 'fog'],
  ['ember', 'ink'],
  ['ember', 'fog'],
  ['blood-text', 'ink'],
  ['blood-text', 'fog'],
  ['ink', 'bone'],
];

describe('tokens.css contrast and certificate colours', () => {
  it.each(PAIRS)('Req 15.6: %s on %s is at least 4.5:1', (text, background) => {
    const ratio = contrastRatio(token(text), token(background));
    expect(ratio, `${text} on ${background}`).toBeGreaterThanOrEqual(AA_NORMAL);
  });

  it('Req 15.6, 15.7: the Lights-On surface pair is bone and ink as in tokens.css', () => {
    expect(tokensCss).toMatch(/--surface-bg:\s*var\(--ink\)/);
    expect(tokensCss).toMatch(/--surface-text:\s*var\(--bone\)/);
    expect(tokensCss).toMatch(
      /\[data-theme='lights-on'\][^{]*\{[^}]*--surface-bg:\s*var\(--bone\)/,
    );
  });

  it('Req 14.9, 15.7: the five hard-coded certificate colours equal the tokens', () => {
    for (const name of ['ink', 'fog', 'bone', 'ember', 'ghost'] as const) {
      expect(CERTIFICATE_COLOURS[name].toLowerCase()).toBe(token(name).toLowerCase());
    }
    expect(Object.keys(CERTIFICATE_COLOURS)).toHaveLength(5);
  });

  it('Req 15.7: --blood is not used for text colour in the Module 2 style sheets', () => {
    for (const file of [
      'src/ui/graveyard/GraveyardView.css',
      'src/ui/graveyard/LightsOnTable.css',
    ]) {
      const css = readFileSync(resolve(repoRoot, file), 'utf8');
      expect(css, file).not.toMatch(/(^|[;{\s])color\s*:\s*var\(--blood\)/);
    }
  });
});
