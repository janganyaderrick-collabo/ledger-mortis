import { useId } from 'react';
import type { ReactElement } from 'react';
import { HORIZON_Y } from './Backdrop';
import { StageLayer } from './StageLayer';
import './Mist.css';

// The moon of the Backdrop sits at 84 percent of the width and 58 units from the top.
const MOON_Y = 58;
const MOON_HALF_WIDTH = 10;

export function moonCentre(sceneWidth: number): { readonly x: number; readonly y: number } {
  return { x: Math.round(sceneWidth * 0.84), y: MOON_Y };
}

interface Shaft {
  readonly groundWidth: number; // Req 4.15: 60, 90 and 50 units at the ground
  readonly lean: number; // sideways shift from the moon to the ground: 138 x tan of 12, 20 and 28 degrees
}

const SHAFTS: readonly Shaft[] = [
  { groundWidth: 60, lean: 29 },
  { groundWidth: 90, lean: 50 },
  { groundWidth: 50, lean: 73 },
];

export interface LightShaftsProps {
  readonly sceneWidth: number;
  readonly sceneHeight: number;
  // How many shafts to draw, from 0 to 3.
  readonly count: number;
  // Req 4.15: the fill-opacity of every shaft.
  readonly opacity: number;
  // Req 11.4: under reduced motion the shafts hold still.
  readonly still: boolean;
}

function polygon(index: number, sceneWidth: number): string {
  const shaft = SHAFTS[index];
  if (shaft === undefined) return '';
  const moon = moonCentre(sceneWidth);
  const footX = moon.x - shaft.lean;
  const half = shaft.groundWidth / 2;
  return [
    `${String(moon.x - MOON_HALF_WIDTH)},${String(moon.y)}`,
    `${String(moon.x + MOON_HALF_WIDTH)},${String(moon.y)}`,
    `${String(footX + half)},${String(HORIZON_Y)}`,
    `${String(footX - half)},${String(HORIZON_Y)}`,
  ].join(' ');
}

// Req 4.15, 20.3: blurred trapezoids of moonlight that run from the moon to the ground and fade
// out on the way down. They sit in one stage layer that breathes slowly as a whole (17 seconds),
// so the blur is painted once. Decoration only.
export function LightShafts({
  sceneWidth,
  sceneHeight,
  count,
  opacity,
  still,
}: LightShaftsProps): ReactElement | null {
  const base = `shaft${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const drawn = Math.max(0, Math.min(SHAFTS.length, Math.trunc(count)));
  if (drawn === 0) return null;
  return (
    <StageLayer
      sceneWidth={sceneWidth}
      sceneHeight={sceneHeight}
      className="graveyard-layer--shafts"
      motion={still ? undefined : 'shafts'}
    >
      <g className="graveyard__shafts" aria-hidden="true">
        <defs>
          <linearGradient id={`${base}-fade`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="graveyard__stop graveyard__stop--moon" stopOpacity="0.9" />
            <stop offset="1" className="graveyard__stop graveyard__stop--moon" stopOpacity="0" />
          </linearGradient>
          <filter id={`${base}-blur`} x="-40%" y="-10%" width="180%" height="120%">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>
        {SHAFTS.slice(0, drawn).map((shaft, index) => (
          <polygon
            key={shaft.groundWidth}
            className={`graveyard__shaft graveyard__shaft--${String(index)}`}
            aria-hidden="true"
            points={polygon(index, sceneWidth)}
            fill={`url(#${base}-fade)`}
            fillOpacity={opacity}
            filter={`url(#${base}-blur)`}
          />
        ))}
      </g>
    </StageLayer>
  );
}
