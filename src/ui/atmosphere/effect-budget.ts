// Pure effect budget: how much fog the Scene draws for a given size of scene.
// No React, no DOM, no randomness.

export type EffectTier = 'full' | 'reduced' | 'minimal';

export interface EffectBudget {
  readonly layerCap: number;
  readonly shaftCap: number;
  readonly echoGhostCap: number;
  readonly displaceShroud: boolean;
}

// Req 4.17, 20.3: the caps of the three tiers, from the best look to the cheapest. The Churn of
// Requirement 4.16 is gone (owner revision 6), so no tier has a Churn cap.
export const EFFECT_BUDGET: Readonly<Record<EffectTier, EffectBudget>> = {
  full: { layerCap: 5, shaftCap: 3, echoGhostCap: 4, displaceShroud: true },
  reduced: { layerCap: 4, shaftCap: 3, echoGhostCap: 2, displaceShroud: true },
  minimal: { layerCap: 3, shaftCap: 1, echoGhostCap: 0, displaceShroud: false },
};

// Req 5.10: at most 8 Ghosts roam. The Scene counts this many at most.
export const MAX_ROAMING_GHOSTS = 8;

// Anything that is not a number, and every negative number, counts as 0; fractions round down.
function wholeCount(value: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return 0;
  return value > 0 ? Math.floor(value) : 0;
}

// Req 4.17: "full" up to 2 rows and 4 roaming Ghosts, "minimal" for 3 rows with 5 Ghosts or 7 Ghosts.
export function effectTier(rows: number, roamingGhosts: number): EffectTier {
  const rowCount = wholeCount(rows);
  const ghostCount = wholeCount(roamingGhosts);
  if ((rowCount >= 3 && ghostCount >= 5) || ghostCount >= 7) return 'minimal';
  if (rowCount <= 2 && ghostCount <= 4) return 'full';
  return 'reduced';
}

// Req 4.7, 4.17: the smaller of the Mist_Table count and the layer cap, never below 1.
export function mistLayersFor(tier: EffectTier, tableLayerCount: number): number {
  const wanted = Math.max(1, wholeCount(tableLayerCount));
  return Math.max(1, Math.min(wanted, EFFECT_BUDGET[tier].layerCap));
}
