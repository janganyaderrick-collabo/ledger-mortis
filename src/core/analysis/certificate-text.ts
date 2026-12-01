export type GhostShareBucket = '0%' | 'under 10%' | '10% to 24%' | '25% to 49%' | '50% or more';
export type FogBucket = 'clear' | 'misty' | 'thick';

export function ghostShareBucket(ghostSharePercent: number): GhostShareBucket {
  if (ghostSharePercent <= 0) return '0%';
  if (ghostSharePercent < 10) return 'under 10%';
  if (ghostSharePercent < 25) return '10% to 24%';
  if (ghostSharePercent < 50) return '25% to 49%';
  return '50% or more';
}

export function fogLevelBucket(fogLevelPercent: number): FogBucket {
  if (fogLevelPercent < 25) return 'clear';
  if (fogLevelPercent < 75) return 'misty';
  return 'thick';
}

// Everything the Death Certificate may show. No amount, name, description or date is in here.
export interface CertificateCounts {
  readonly tombstoneCount: number;
  readonly ghostsFoundCount: number;
  readonly ghostsBanishedCount: number;
  readonly ghostShareBucket: GhostShareBucket;
  readonly fogBucket: FogBucket;
  readonly soulScore: number;
}

export const CERTIFICATE_WIDTH = 800;
export const CERTIFICATE_HEIGHT = 520;

// A standalone SVG image cannot read the page's CSS variables, so the token values from
// src/styles/tokens.css are written out here. A test compares them with tokens.css.
export const CERTIFICATE_COLOURS = {
  ink: '#0b0b14',
  fog: '#1b1b2e',
  bone: '#e8e2d0',
  ember: '#ff7a1a',
  ghost: '#7fe3d0',
} as const;

// A count is shown as 0 to 999, so it never forms a digit group of 4 or more.
function shownCount(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '0';
  return String(Math.min(Math.trunc(value), 999));
}

function shownScore(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '0';
  return String(Math.min(Math.trunc(value), 100));
}

function line(y: number, fill: string, text: string): string {
  return `<text x="400" y="${String(y)}" text-anchor="middle" font-family="serif" font-size="28" fill="${fill}">${text}</text>`;
}

// The Death Certificate as SVG text (Req 14.3, 14.4, 14.9, 14.10). Pure: no DOM, no network.
// Only the fixed words, the counts, the Soul Score and the Bucket names appear as text.
export function buildCertificateSvgText(counts: CertificateCounts): string {
  const { ink, fog, bone, ember, ghost } = CERTIFICATE_COLOURS;
  const tombstones = `Tombstones: ${shownCount(counts.tombstoneCount)}`;
  const found = `Ghosts found: ${shownCount(counts.ghostsFoundCount)}`;
  const banished = `Ghosts banished: ${shownCount(counts.ghostsBanishedCount)}`;
  const share = `Ghost share: ${counts.ghostShareBucket}`;
  const fogLine = `Fog: ${counts.fogBucket}`;
  const score = `Soul Score: ${shownScore(counts.soulScore)}`;
  const summary = [tombstones, found, banished, share, fogLine, score].join('. ');
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(CERTIFICATE_WIDTH)}" height="${String(CERTIFICATE_HEIGHT)}" role="img">`,
    '<title>Death Certificate</title>',
    `<desc>Death Certificate. ${summary}.</desc>`,
    `<rect x="0" y="0" width="${String(CERTIFICATE_WIDTH)}" height="${String(CERTIFICATE_HEIGHT)}" fill="${ink}"/>`,
    `<rect x="24" y="24" width="752" height="472" rx="16" fill="${fog}" stroke="${ember}" stroke-width="4"/>`,
    `<text x="400" y="100" text-anchor="middle" font-family="serif" font-size="48" font-weight="bold" fill="${ember}">Death Certificate</text>`,
    `<text x="400" y="145" text-anchor="middle" font-family="serif" font-size="20" fill="${bone}">This certifies that these ghosts have been dealt with.</text>`,
    line(215, bone, tombstones),
    line(260, bone, found),
    line(305, bone, banished),
    line(350, bone, share),
    line(395, bone, fogLine),
    `<text x="400" y="455" text-anchor="middle" font-family="serif" font-size="36" font-weight="bold" fill="${ghost}">${score}</text>`,
    '</svg>',
  ].join('');
}
