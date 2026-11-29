import { floorDiv } from './int-math';

// Fog_Level: percentage of the budget used by the latest month, rounded down, clamped 0 to 100.
export function fogLevel(latestMonthTotal: number, budgetMinor: number): number {
  const budget = budgetMinor < 1 ? 1 : budgetMinor;
  if (latestMonthTotal <= 0) return 0;
  if (latestMonthTotal >= budget) return 100;
  return floorDiv(latestMonthTotal * 100, budget);
}
