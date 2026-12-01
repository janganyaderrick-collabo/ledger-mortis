// Pure drawing helpers for the séance room: the chalk summoning circle, its runes, the cobwebs,
// the floorboards and where a watching eye looks. No React, no DOM, no randomness.

export interface Point {
  readonly x: number;
  readonly y: number;
}

const round = (value: number): number => Math.round(value * 10) / 10;

function polar(cx: number, cy: number, r: number, degrees: number): Point {
  const radians = (degrees * Math.PI) / 180;
  return { x: round(cx + r * Math.cos(radians)), y: round(cy + r * Math.sin(radians)) };
}

// The five points of a star on a circle, first point straight up.
export function starPoints(cx: number, cy: number, r: number): readonly Point[] {
  return [0, 1, 2, 3, 4].map((index) => polar(cx, cy, r, -90 + index * 72));
}

// The five-pointed star drawn in one stroke: every second point.
export function starPath(cx: number, cy: number, r: number): string {
  const points = starPoints(cx, cy, r);
  const order = [0, 2, 4, 1, 3, 0];
  return order
    .map((index, step) => {
      const point = points[index] ?? points[0];
      return `${step === 0 ? 'M' : 'L'}${String(point?.x)} ${String(point?.y)}`;
    })
    .join('');
}

// One angular rune of 2 or 3 strokes, from its index only: a stave and one or two branches.
// Drawn around the origin, 24 units tall.
export function runePath(index: number): string {
  const n = Math.abs(Math.trunc(index));
  const branches = [
    'M0 -12L8 -4',
    'M0 -12L-8 -4',
    'M0 -4L8 4',
    'M0 0L-8 8',
    'M-8 -12L8 4',
    'M0 2L8 -6',
    'M-6 -12L6 -12',
  ];
  const first = branches[n % branches.length] ?? '';
  const second = n % 3 === 0 ? '' : (branches[(n * 3 + 2) % branches.length] ?? '');
  return `M0 -12V12${first}${second}`;
}

export interface RunePlacement {
  readonly index: number;
  readonly x: number;
  readonly y: number;
  readonly rotate: number;
}

// Runes evenly spaced on a ring, each turned to face the centre.
export function runeRing(
  cx: number,
  cy: number,
  r: number,
  count: number,
): readonly RunePlacement[] {
  const total = Math.max(0, Math.trunc(count));
  return Array.from({ length: total }, (_, index) => {
    const degrees = (index * 360) / total - 90;
    const point = polar(cx, cy, r, degrees);
    return { index, x: point.x, y: point.y, rotate: Math.round(degrees + 90) };
  });
}

// A corner cobweb: threads fanning out from the corner and sagging rings between them. The
// direction is (dx, dy), each 1 or -1, pointing from the corner into the room.
export function cobwebPath(x: number, y: number, dx: number, dy: number, size: number): string {
  const threads = 6;
  const rings = 5;
  const parts: string[] = [];
  const ends: Point[][] = [];
  for (let thread = 0; thread <= threads; thread += 1) {
    const angle = ((thread / threads) * Math.PI) / 2;
    const ringPoints: Point[] = [];
    for (let ring = 1; ring <= rings; ring += 1) {
      const reach = (size * ring) / rings;
      ringPoints.push({
        x: round(x + dx * reach * Math.cos(angle)),
        y: round(y + dy * reach * Math.sin(angle)),
      });
    }
    ends.push(ringPoints);
    const tip = ringPoints[ringPoints.length - 1];
    if (tip !== undefined)
      parts.push(`M${String(x)} ${String(y)}L${String(tip.x)} ${String(tip.y)}`);
  }
  for (let ring = 0; ring < rings; ring += 1) {
    for (let thread = 0; thread < threads; thread += 1) {
      const a = ends[thread]?.[ring];
      const b = ends[thread + 1]?.[ring];
      if (a === undefined || b === undefined) continue;
      // The silk sags towards the corner.
      const sag = 0.18 + ring * 0.02;
      const mx = round((a.x + b.x) / 2 - dx * size * sag * 0.25);
      const my = round((a.y + b.y) / 2 - dy * size * sag * 0.25);
      parts.push(
        `M${String(a.x)} ${String(a.y)}Q${String(mx)} ${String(my)} ${String(b.x)} ${String(b.y)}`,
      );
    }
  }
  return parts.join('');
}

// Floorboard seams and grain: vertical planks of a fixed width, with grain lines whose sway
// comes from the plank index.
export function floorboardPaths(
  width: number,
  height: number,
  plank: number,
): {
  readonly seams: string;
  readonly grain: string;
} {
  const seams: string[] = [];
  const grain: string[] = [];
  const count = Math.ceil(width / plank);
  for (let index = 0; index <= count; index += 1) {
    const x = index * plank;
    seams.push(`M${String(x)} 0V${String(height)}`);
    for (let line = 1; line <= 3; line += 1) {
      const gx = x + (plank * line) / 4;
      const sway = ((index * 7 + line * 3) % 5) - 2;
      grain.push(
        `M${String(gx)} 0C${String(gx + sway * 4)} ${String(height * 0.3)} ${String(gx - sway * 4)} ${String(height * 0.6)} ${String(gx + sway)} ${String(height)}`,
      );
    }
    // A board joint at a different height on every plank.
    const joint = ((index * 37) % 9) * (height / 10) + height / 20;
    seams.push(`M${String(x)} ${String(round(joint))}H${String(x + plank)}`);
  }
  return { seams: seams.join(''), grain: grain.join('') };
}

// Where a pupil sits inside its eye, for a pointer at (dx, dy) from the eye centre: towards the
// pointer, at most (maxX, maxY), reaching the limit once the pointer is `reach` pixels away.
export function lookOffset(
  dx: number,
  dy: number,
  maxX: number,
  maxY: number,
  reach: number = 320,
): Point {
  const distance = Math.hypot(dx, dy);
  if (!(distance > 0) || !Number.isFinite(distance)) return { x: 0, y: 0 };
  const strength = Math.min(1, distance / Math.max(1, reach));
  return {
    x: round((dx / distance) * strength * maxX),
    y: round((dy / distance) * strength * maxY),
  };
}
