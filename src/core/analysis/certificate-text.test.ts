import { describe, expect, it } from 'vitest';
import { AA_NORMAL, contrastRatio } from '../../ui/a11y/contrast';
import {
  CERTIFICATE_COLOURS,
  buildCertificateSvgText,
  fogLevelBucket,
  ghostShareBucket,
} from './certificate-text';
import type { CertificateCounts } from './certificate-text';

describe('certificate buckets', () => {
  it('Req 14.5: ghost share bucket edges 0, 9, 10, 24, 25, 49, 50, 100', () => {
    expect(ghostShareBucket(0)).toBe('0%');
    expect(ghostShareBucket(9)).toBe('under 10%');
    expect(ghostShareBucket(10)).toBe('10% to 24%');
    expect(ghostShareBucket(24)).toBe('10% to 24%');
    expect(ghostShareBucket(25)).toBe('25% to 49%');
    expect(ghostShareBucket(49)).toBe('25% to 49%');
    expect(ghostShareBucket(50)).toBe('50% or more');
    expect(ghostShareBucket(100)).toBe('50% or more');
  });

  it('Req 14.6: fog bucket edges 24, 25, 74, 75', () => {
    expect(fogLevelBucket(0)).toBe('clear');
    expect(fogLevelBucket(24)).toBe('clear');
    expect(fogLevelBucket(25)).toBe('misty');
    expect(fogLevelBucket(74)).toBe('misty');
    expect(fogLevelBucket(75)).toBe('thick');
    expect(fogLevelBucket(100)).toBe('thick');
  });
});

const COUNTS: CertificateCounts = {
  tombstoneCount: 12,
  ghostsFoundCount: 3,
  ghostsBanishedCount: 2,
  ghostShareBucket: '10% to 24%',
  fogBucket: 'misty',
  soulScore: 88,
};

const SVG = buildCertificateSvgText(COUNTS);

describe('buildCertificateSvgText', () => {
  it('Req 14.3: shows the title, the three counts, both buckets and the Soul Score', () => {
    expect(SVG).toContain('>Death Certificate</text>');
    expect(SVG).toContain('>Tombstones: 12</text>');
    expect(SVG).toContain('>Ghosts found: 3</text>');
    expect(SVG).toContain('>Ghosts banished: 2</text>');
    expect(SVG).toContain('>Ghost share: 10% to 24%</text>');
    expect(SVG).toContain('>Fog: misty</text>');
    expect(SVG).toContain('>Soul Score: 88</text>');
  });

  it('Req 14.10: <title> and <desc> state the same items as plain text', () => {
    expect(SVG).toContain('<title>Death Certificate</title>');
    const desc = /<desc>([^<]*)<\/desc>/.exec(SVG)?.[1] ?? '';
    for (const item of [
      'Tombstones: 12',
      'Ghosts found: 3',
      'Ghosts banished: 2',
      'Ghost share: 10% to 24%',
      'Fog: misty',
      'Soul Score: 88',
    ]) {
      expect(desc).toContain(item);
    }
  });

  it('Req 14.4: no digit group of 4 or more, apart from the namespace attribute', () => {
    expect(SVG.replace(/ xmlns="[^"]*"/, '')).not.toMatch(/\d{4}/);
  });

  it('Req 14.9, 16.4: no external font, image, script or link, and only token colours', () => {
    expect(SVG).not.toMatch(/<script|<image|<link|@font-face|@import|url\(|href=/i);
    expect(SVG.replace(/ xmlns="[^"]*"/, '')).not.toMatch(/https?:/);
    const used = new Set((SVG.match(/#[0-9a-fA-F]{6}/g) ?? []).map((hex) => hex.toLowerCase()));
    const tokens = new Set(Object.values(CERTIFICATE_COLOURS));
    for (const colour of used) expect(tokens.has(colour as never)).toBe(true);
  });

  // vitest gives an empty string for tokens.css, so the file itself is compared in tests/contrast-tokens.test.ts (task 9).
  it('Req 14.9: the colours equal the token values of design-language.md', () => {
    expect(CERTIFICATE_COLOURS).toEqual({
      ink: '#0b0b14',
      fog: '#1b1b2e',
      bone: '#e8e2d0',
      ember: '#ff7a1a',
      ghost: '#7fe3d0',
    });
  });

  it('Req 14.9, 15.6: every text colour has at least 4.5:1 on the panel it sits on', () => {
    const { fog, bone, ember, ghost } = CERTIFICATE_COLOURS;
    for (const text of [bone, ember, ghost]) {
      expect(contrastRatio(text, fog)).toBeGreaterThanOrEqual(AA_NORMAL);
    }
    const fills = [...SVG.matchAll(/<text [^>]*fill="(#[0-9a-f]{6})"/g)].map((m) => m[1]);
    expect(fills.length).toBe(8);
    for (const fill of fills) {
      expect(contrastRatio(fill ?? '', fog)).toBeGreaterThanOrEqual(AA_NORMAL);
    }
  });

  it('Req 14.3: out-of-range counts are clamped and never throw', () => {
    const svg = buildCertificateSvgText({
      ...COUNTS,
      tombstoneCount: -4,
      ghostsFoundCount: Number.NaN,
      ghostsBanishedCount: 5_000_000,
      soulScore: 250,
    });
    expect(svg).toContain('Tombstones: 0<');
    expect(svg).toContain('Ghosts found: 0<');
    expect(svg).toContain('Ghosts banished: 999<');
    expect(svg).toContain('Soul Score: 100<');
  });
});
