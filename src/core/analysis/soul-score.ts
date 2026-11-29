import { floorDiv } from './int-math';
import type { Ghost } from './recurring';

// Percentage of the average month used by unbanished Ghosts, rounded down. 0 when the average is 0.
export function ghostShare(
  ghosts: readonly Ghost[],
  banishedIds: ReadonlySet<string>,
  averageMonthlyOutflow: number,
): number {
  if (averageMonthlyOutflow <= 0) return 0;
  let sum = 0;
  for (const ghost of ghosts) {
    if (!banishedIds.has(ghost.id)) sum += ghost.monthlyAmount.minor;
  }
  return floorDiv(sum * 100, averageMonthlyOutflow);
}

// Soul_Score: 100 minus the Ghost_Share, clamped to 0 up to 100.
export function soulScore(ghostSharePercent: number): number {
  const score = 100 - ghostSharePercent;
  if (score < 0) return 0;
  if (score > 100) return 100;
  return score;
}
