import { describe, expect, it } from 'vitest';
import { EFFECT_BUDGET, effectTier, mistLayersFor } from './effect-budget';

describe('effectTier', () => {
  // rows 1 to 3 against 1, 4, 5 and 7 roaming Ghosts
  const CASES = [
    [1, 1, 'full'],
    [1, 4, 'full'],
    [1, 5, 'reduced'],
    [1, 7, 'minimal'],
    [2, 4, 'full'],
    [2, 5, 'reduced'],
    [2, 7, 'minimal'],
    [3, 1, 'reduced'],
    [3, 4, 'reduced'],
    [3, 5, 'minimal'],
    [3, 7, 'minimal'],
  ] as const;

  for (const [rows, ghosts, tier] of CASES) {
    it(`Req 4.17: ${String(rows)} rows with ${String(ghosts)} roaming Ghosts is "${tier}"`, () => {
      expect(effectTier(rows, ghosts)).toBe(tier);
    });
  }

  it('Req 4.17: a number that is not a count is read as 0 and a fraction rounds down', () => {
    expect(effectTier(Number.NaN, -3)).toBe('full');
    expect(effectTier(2.9, 4.9)).toBe('full');
    expect(effectTier(3.2, 5.1)).toBe('minimal');
  });

  it('Req 4.17: the caps of the three tiers', () => {
    expect(EFFECT_BUDGET.full).toEqual({
      layerCap: 5,
      churnCap: 2,
      shaftCap: 3,
      echoGhostCap: 4,
      displaceShroud: true,
    });
    expect(EFFECT_BUDGET.reduced).toEqual({
      layerCap: 4,
      churnCap: 1,
      shaftCap: 3,
      echoGhostCap: 2,
      displaceShroud: true,
    });
    expect(EFFECT_BUDGET.minimal).toEqual({
      layerCap: 3,
      churnCap: 0,
      shaftCap: 1,
      echoGhostCap: 0,
      displaceShroud: false,
    });
  });
});

describe('mistLayersFor', () => {
  it('Req 4.7, 4.17: the smaller of the table count and the layer cap', () => {
    expect(mistLayersFor('full', 5)).toBe(5);
    expect(mistLayersFor('reduced', 5)).toBe(4);
    expect(mistLayersFor('minimal', 5)).toBe(3);
    expect(mistLayersFor('minimal', 2)).toBe(2);
    expect(mistLayersFor('full', 0)).toBe(1);
  });
});
