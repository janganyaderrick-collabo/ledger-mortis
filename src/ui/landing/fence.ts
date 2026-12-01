// Pure path builder for the iron fence of the landing scene. No React, no DOM, no randomness:
// the slight lean of each bar comes from its index, so the same call always gives the same path.

export const FENCE_SPACING = 22;
const BAR_WIDTH = 4;
const SPIKE_HEIGHT = 12;

// The lean of bar n, in scene units: a repeating pattern from -3 to 3, so the fence looks old.
export function barLean(index: number): number {
  const steps = [0, 1, -1, 2, 0, -2, 3, -1, 1, -3];
  return steps[Math.abs(Math.trunc(index)) % steps.length] ?? 0;
}

// The number of bars that fit between x0 and x1.
export function barCount(x0: number, x1: number): number {
  const span = Math.trunc(x1) - Math.trunc(x0);
  return span <= 0 ? 0 : Math.floor(span / FENCE_SPACING) + 1;
}

// One closed sub-path per bar: a thin post with a spearhead on top. Every few bars is a little
// shorter, so the top line is ragged.
export function ironFencePath(x0: number, x1: number, topY: number, bottomY: number): string {
  const count = barCount(x0, x1);
  const parts: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const x = Math.trunc(x0) + index * FENCE_SPACING;
    const lean = barLean(index);
    const top = Math.trunc(topY) + (index % 3 === 2 ? 10 : 0);
    const bottom = Math.trunc(bottomY);
    const left = x - BAR_WIDTH / 2;
    const right = x + BAR_WIDTH / 2;
    parts.push(
      `M${String(left)} ${String(bottom)}` +
        `L${String(left + lean)} ${String(top)}` +
        `L${String(x + lean - 4)} ${String(top)}` +
        `L${String(x + lean)} ${String(top - SPIKE_HEIGHT)}` +
        `L${String(x + lean + 4)} ${String(top)}` +
        `L${String(right + lean)} ${String(top)}` +
        `L${String(right)} ${String(bottom)}Z`,
    );
  }
  return parts.join('');
}
