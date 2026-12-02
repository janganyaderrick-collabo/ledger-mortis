import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  FIRST_RISE_SECONDS,
  GHOST_BOX_HEIGHT,
  GHOST_BOX_WIDTH,
  ghostBox,
  isBloodMoon,
  layerPercent,
  percentBox,
  riseDelaySeconds,
} from './scene-geometry';

const sceneWidth = fc.integer({ min: 1, max: 4000 });
const sceneHeight = fc.integer({ min: 1, max: 4000 });
const coordinate = fc.integer({ min: -2000, max: 6000 });
const amount = fc.integer({ min: -100_000_000_000, max: 100_000_000_000 });

describe('03-atmosphere scene-geometry properties', () => {
  it('Req 20.2: a box that fills the Scene is 0, 0, 100, 100 percent, and percents scale linearly', () => {
    fc.assert(
      fc.property(sceneWidth, sceneHeight, (width, height) => {
        expect(percentBox({ x: 0, y: 0, width, height }, width, height)).toEqual({
          left: 0,
          top: 0,
          width: 100,
          height: 100,
        });
      }),
    );
    fc.assert(
      fc.property(coordinate, coordinate, sceneWidth, sceneHeight, (x, y, width, height) => {
        const box = percentBox({ x, y, width: 10, height: 10 }, width, height);
        expect(box.left).toBeCloseTo((x * 100) / width, 1);
        expect(box.top).toBeCloseTo((y * 100) / height, 1);
        expect(Number.isFinite(box.width) && box.width > 0).toBe(true);
      }),
    );
  });

  it('Req 20.2: a Scene of zero or a non-number size never divides by zero', () => {
    for (const size of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const box = percentBox({ x: 1, y: 1, width: 1, height: 1 }, size, size);
      for (const value of Object.values(box)) expect(Number.isFinite(value)).toBe(true);
    }
  });

  it('Req 20.4: the Ghost box is centred on the home, holds the figure below it and has a fixed size', () => {
    fc.assert(
      fc.property(coordinate, coordinate, (homeX, homeY) => {
        const box = ghostBox(homeX, homeY);
        expect(box.x + box.width / 2).toBe(homeX);
        expect(box.y).toBeLessThan(homeY);
        expect(box.y + box.height).toBeGreaterThan(homeY + 100);
        expect([box.width, box.height]).toEqual([GHOST_BOX_WIDTH, GHOST_BOX_HEIGHT]);
      }),
    );
  });

  it('Req 20.4: a distance in percent of the layer keeps its sign and comes back to Scene units', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -2000, max: 2000 }),
        fc.integer({ min: 1, max: 2000 }),
        (distance, size) => {
          const percent = layerPercent(distance, size);
          expect(Math.sign(percent)).toBe(Math.sign(Math.round((distance * 1000) / size)));
          expect(Math.abs((percent * size) / 100 - distance)).toBeLessThanOrEqual(
            size / 1000 + 1e-9,
          );
        },
      ),
    );
    expect(layerPercent(Number.NaN, 160)).toBe(0);
  });

  it('Req 20.5: rise delays start after the stage appears, never shrink with the order and stay within 4.8 s', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 200 }), (order) => {
        const delay = riseDelaySeconds(order);
        expect(delay).toBeGreaterThanOrEqual(FIRST_RISE_SECONDS);
        expect(delay).toBeLessThanOrEqual(4.8);
        expect(riseDelaySeconds(order + 1)).toBeGreaterThanOrEqual(delay);
      }),
    );
    expect(riseDelaySeconds(0)).toBe(FIRST_RISE_SECONDS);
    expect(riseDelaySeconds(-3)).toBe(FIRST_RISE_SECONDS);
    expect(riseDelaySeconds(1)).toBe(1.65);
  });

  it('Req 20.6: the moon bleeds exactly when the month spent more than the budget, and more spending never heals it', () => {
    fc.assert(
      fc.property(amount, fc.integer({ min: 1, max: 100_000_000_000 }), (spent, budget) => {
        expect(isBloodMoon(spent, budget)).toBe(spent > budget);
        if (isBloodMoon(spent, budget)) expect(isBloodMoon(spent + 1, budget)).toBe(true);
      }),
    );
    expect(isBloodMoon(1, 0)).toBe(false);
    expect(isBloodMoon(2, 0)).toBe(true);
  });
});
