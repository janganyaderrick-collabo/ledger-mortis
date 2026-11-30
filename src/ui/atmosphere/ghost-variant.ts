// Pure choices that depend only on a ghost id: the body variant and the two slow periods of the
// drawn ghost. No React, no DOM, no randomness. The bit ranges of the Shape_Hash are shared with
// the Ghost_Depth (bits 16 and up) and the Roam_Plan (the low bits and bits 8 and up), so the
// choices do not move together.
import { shapeHash } from '../graveyard/tombstone-shape';

export type GhostVariant = 'wraith' | 'spectre' | 'lady';

const VARIANTS: readonly GhostVariant[] = ['wraith', 'spectre', 'lady'];

// Req 5.13: ["wraith", "spectre", "lady"][(Shape_Hash of the Ghost_Id shifted right by 12 bits) modulo 3].
export function ghostVariant(ghostId: string): GhostVariant {
  return VARIANTS[(shapeHash(ghostId) >>> 12) % 3] ?? 'wraith';
}

// Req 5.3: the Socket_Glow pulses once per 5 to 8 seconds, so the sockets never flash.
export function socketPulseSeconds(ghostId: string): number {
  return 5 + ((shapeHash(ghostId) >>> 20) % 4);
}

// Req 5.19: the body sways once per 7 to 10 seconds.
export function swaySeconds(ghostId: string): number {
  return 7 + (shapeHash(ghostId) % 4);
}
