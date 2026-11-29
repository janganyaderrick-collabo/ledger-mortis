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
