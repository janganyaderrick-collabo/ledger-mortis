// Pure tombstone art helpers. No React, no DOM, no Date, no randomness: every value comes from the
// Shape_Hash of the Normalised_Description and from the slot rectangle of layoutTombstones.
// Other Module 3 helpers (ghost variant, ghost depth, roam plan) reuse shapeHash with other bit ranges.

export type TombstoneShape = 'rounded' | 'cross' | 'obelisk';
export type MossSide = 'left' | 'right';

const SHAPES: readonly TombstoneShape[] = ['rounded', 'cross', 'obelisk'];
const FNV_OFFSET_BASIS = 0x811c9dc5;
const FNV_PRIME = 16777619;

// Req 3.6: the engraved "RIP" appears from this Tombstone_Size on.
export const RIP_MIN_SIZE = 72;

// Req 3.3: 32-bit FNV-1a over the UTF-16 code units, as an unsigned integer.
export function shapeHash(normalisedDescription: string): number {
  let hash = FNV_OFFSET_BASIS;
  for (let index = 0; index < normalisedDescription.length; index += 1) {
    hash = Math.imul(hash ^ normalisedDescription.charCodeAt(index), FNV_PRIME) >>> 0;
  }
  return hash;
}

// Req 3.3: ["rounded", "cross", "obelisk"][Shape_Hash modulo 3].
export function tombstoneShape(normalisedDescription: string): TombstoneShape {
  return SHAPES[shapeHash(normalisedDescription) % 3] ?? 'rounded';
}

// Req 3.5: 1 + ((Shape_Hash shifted right by 3 bits) modulo 2).
export function crackCount(normalisedDescription: string): number {
  return 1 + ((shapeHash(normalisedDescription) >>> 3) % 2);
}

// Req 3.5: left when ((Shape_Hash shifted right by 5 bits) modulo 2) is 0.
export function mossSide(normalisedDescription: string): MossSide {
  return (shapeHash(normalisedDescription) >>> 5) % 2 === 0 ? 'left' : 'right';
}

export interface StoneBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

// The cross and the obelisk stand on a full-width base this tall; the two epitaph lines sit on it.
const BASE_HEIGHT = 40;
const CHAMFER = 6;
const POST_HALF = 18;
const ARM_HALF = 56;
const SHAFT_HALF = 56;
const TIP_HALF = 28;

function num(value: number): string {
  return String(Math.round(value));
}

function points(list: readonly (readonly [number, number])[]): string {
  const [first, ...rest] = list;
  if (first === undefined) return '';
  return `M${num(first[0])} ${num(first[1])} ${rest.map(([px, py]) => `L${num(px)} ${num(py)}`).join(' ')} Z`;
}

// Height of the arch of a rounded stone: a full half circle from 124 units up, a flatter arch below.
function archDepth(height: number): number {
  return Math.max(28, Math.min(80, height - 44));
}

// Height of the part above the base of a cross or an obelisk (at least 8 for the smallest stone).
function aboveBase(height: number): number {
  return Math.max(8, height - BASE_HEIGHT);
}

function crossBar(above: number): { readonly top: number; readonly thickness: number } {
  return {
    top: Math.trunc(above * 0.22),
    thickness: Math.max(6, Math.min(30, Math.trunc(above * 0.3))),
  };
}

function obeliskTip(above: number): number {
  return Math.min(28, Math.trunc(above / 2));
}

// Req 3.4: the outline of one stone inside its slot. Rounded has a half-circle top, the cross a post
// with two arms above a full-width base, the obelisk a tapered pointed top above a full-width base.
export function stoneOutline(shape: TombstoneShape, box: StoneBox): string {
  const { x, y, width, height } = box;
  const right = x + width;
  const bottom = y + height;
  const centre = x + width / 2;
  if (shape === 'rounded') {
    const arch = archDepth(height);
    return `M${num(x)} ${num(bottom)} V${num(y + arch)} A${num(width / 2)} ${num(arch)} 0 0 1 ${num(right)} ${num(y + arch)} V${num(bottom)} Z`;
  }
  const above = aboveBase(height);
  const shoulder = y + above;
  if (shape === 'cross') {
    const bar = crossBar(above);
    const barTop = y + bar.top;
    const barBottom = barTop + bar.thickness;
    return points([
      [centre - POST_HALF, y],
      [centre + POST_HALF, y],
      [centre + POST_HALF, barTop],
      [centre + ARM_HALF, barTop],
      [centre + ARM_HALF, barBottom],
      [centre + POST_HALF, barBottom],
      [centre + POST_HALF, shoulder],
      [right - CHAMFER, shoulder],
      [right, shoulder + CHAMFER],
      [right, bottom],
      [x, bottom],
      [x, shoulder + CHAMFER],
      [x + CHAMFER, shoulder],
      [centre - POST_HALF, shoulder],
      [centre - POST_HALF, barBottom],
      [centre - ARM_HALF, barBottom],
      [centre - ARM_HALF, barTop],
      [centre - POST_HALF, barTop],
    ]);
  }
  const tip = y + obeliskTip(above);
  return points([
    [centre, y],
    [centre + TIP_HALF, tip],
    [centre + SHAFT_HALF, shoulder],
    [right - CHAMFER, shoulder],
    [right, shoulder + CHAMFER],
    [right, bottom],
    [x, bottom],
    [x, shoulder + CHAMFER],
    [x + CHAMFER, shoulder],
    [centre - SHAFT_HALF, shoulder],
    [centre - TIP_HALF, tip],
  ]);
}

interface CrackZone {
  readonly half: number; // cracks stay this far from the centre line
  readonly top: number; // absolute y where a crack may start
  readonly bottom: number; // absolute y above the epitaph where a crack must end
}

// Cracks run only in the part of the stone above the epitaph lines, away from the outline.
function crackZone(shape: TombstoneShape, box: StoneBox): CrackZone {
  const above = aboveBase(box.height);
  if (shape === 'rounded') {
    const top = box.y + 8;
    return { half: 36, top, bottom: Math.max(top + 16, box.y + box.height - 48) };
  }
  if (shape === 'cross') {
    const top = box.y + 2;
    return { half: 10, top, bottom: Math.max(top + 6, box.y + above - 4) };
  }
  const top = box.y + obeliskTip(above) + 2;
  return { half: 20, top, bottom: Math.max(top + 6, box.y + above - 4) };
}

function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

// One zig-zag crack from (startX, top) down to bottom. The bits of the hash from `shift` on pick
// the sideways steps; the crack drifts to one side.
function crack(
  hash: number,
  shift: number,
  segments: number,
  startX: number,
  top: number,
  bottom: number,
  centre: number,
  half: number,
): string {
  const step = Math.max(1, Math.trunc((bottom - top) / segments));
  const drift = (hash >>> shift) % 2 === 0 ? 2 : -2;
  let currentX = startX;
  const parts = [`M${num(currentX)} ${num(top)}`];
  for (let index = 1; index <= segments; index += 1) {
    const jitter = ((hash >>> (shift + 3 * index)) % 9) - 4;
    currentX = clamp(currentX + jitter + drift, centre - half, centre + half);
    const nextY = index === segments ? bottom : top + index * step;
    parts.push(`L${num(currentX)} ${num(nextY)}`);
  }
  return parts.join(' ');
}

// Req 3.5: 1 or 2 crack paths per stone, deterministic from the hash, inside the stone.
export function crackPaths(
  normalisedDescription: string,
  shape: TombstoneShape,
  box: StoneBox,
): readonly string[] {
  const hash = shapeHash(normalisedDescription);
  const zone = crackZone(shape, box);
  const centre = box.x + box.width / 2;
  const first = crack(
    hash,
    7,
    4,
    centre + ((hash >>> 7) % (2 * zone.half + 1)) - zone.half,
    zone.top,
    zone.bottom,
    centre,
    zone.half,
  );
  if (crackCount(normalisedDescription) === 1) return [first];
  const midway = zone.top + Math.trunc((zone.bottom - zone.top) / 3);
  const second = crack(
    hash,
    16,
    3,
    centre + zone.half - ((hash >>> 16) % (zone.half + 1)),
    midway,
    zone.bottom,
    centre,
    zone.half,
  );
  return [first, second];
}

// Req 3.5: one moss patch hugging the lower left or lower right edge. It is at most 18 units wide
// so that it never reaches the epitaph lines in the middle of the stone.
export function mossPath(
  normalisedDescription: string,
  shape: TombstoneShape,
  box: StoneBox,
): string {
  const straight = shape === 'rounded' ? archDepth(box.height) : aboveBase(box.height);
  const patch = Math.max(8, Math.min(30, box.height - straight));
  const bottom = box.y + box.height;
  const top = bottom - patch;
  const left = mossSide(normalisedDescription) === 'left';
  const edge = left ? box.x : box.x + box.width;
  const dir = left ? 1 : -1;
  const at = (offset: number, share: number): string =>
    `${num(edge + dir * offset)} ${num(top + Math.trunc(patch * share))}`;
  return [
    `M${num(edge)} ${num(top)}`,
    `Q${at(14, 0.2)} ${at(11, 0.45)}`,
    `Q${at(18, 0.7)} ${at(9, 1)}`,
    `L${num(edge)} ${num(bottom)}`,
    'Z',
  ].join(' ');
}

// Req 3.6: where the engraved "RIP" sits: centred, in the upper part of the stone and always
// above the first epitaph line (which starts 36 units above the bottom edge).
export function ripPosition(shape: TombstoneShape, box: StoneBox): Point {
  const centre = box.x + box.width / 2;
  const limit = box.y + box.height - 44;
  const above = aboveBase(box.height);
  if (shape === 'rounded') {
    return {
      x: centre,
      y: Math.min(limit, box.y + 28 + Math.trunc((box.height - RIP_MIN_SIZE) * 0.45)),
    };
  }
  if (shape === 'cross') {
    const bar = crossBar(above);
    return { x: centre, y: Math.min(limit, box.y + bar.top + bar.thickness + 16) };
  }
  return { x: centre, y: Math.min(limit, box.y + obeliskTip(above) + 22) };
}
