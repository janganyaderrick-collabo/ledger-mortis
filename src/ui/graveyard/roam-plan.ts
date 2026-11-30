// Pure roam plan: when and how far a Ghost drifts across the Scene. No React, no DOM, no clock,
// no randomness: the same ghost id always gives the same plan.
import { shapeHash } from './tombstone-shape';

export type RoamDirection = 'left' | 'right';

export interface RoamPlan {
  readonly periodSeconds: number;
  readonly delaySeconds: number;
  readonly direction: RoamDirection;
}

// Req 5.5, 5.7, 5.8: period 12 + (hash mod 4) seconds, delay (hash >> 8) mod period seconds, and the
// direction is "right" for a home in the left half of the Scene and "left" otherwise.
export function roamPlan(ghostId: string, homeX: number, sceneWidth: number): RoamPlan {
  const hash = shapeHash(ghostId);
  const periodSeconds = 12 + (hash % 4);
  return {
    periodSeconds,
    delaySeconds: (hash >>> 8) % periodSeconds,
    direction: homeX < sceneWidth / 2 ? 'right' : 'left',
  };
}

// The gap that a roaming Ghost leaves between its far side and the edge of the view box.
export const ROAM_EDGE_GAP = 10;

// Req 5.6: the signed distance from the home position to the roam target. A near Ghost ends within
// 10 units of the far edge; a mid or far Ghost travels the same distance times its travel fraction.
// Positive means right. The result is a whole number.
export function roamDistance(
  direction: RoamDirection,
  homeX: number,
  halfWidth: number,
  sceneWidth: number,
  travelFraction: number,
): number {
  const full =
    direction === 'right'
      ? sceneWidth - ROAM_EDGE_GAP - halfWidth - homeX
      : -(homeX - halfWidth - ROAM_EDGE_GAP);
  return Math.round(full * travelFraction);
}
