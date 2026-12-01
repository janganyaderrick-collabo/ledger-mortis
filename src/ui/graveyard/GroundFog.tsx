import { useId } from 'react';
import type { ReactElement } from 'react';
import { FadeMask, FogFilter, FogRect, GROUND_RECIPE } from '../atmosphere/FogSheet';
import { CELL_HEIGHT } from './tombstone-layout';
import './Mist.css';

// Req 4.13: the ground fog covers the lowest 70 units of every row.
const GROUND_FOG_HEIGHT = 70;
const OVERSCAN = 360;

export interface GroundFogProps {
  readonly sceneWidth: number;
  readonly rows: number;
  // Req 4.13: the fill-opacity, from the Mist_Table.
  readonly opacity: number;
}

// Req 4.13: low fog that hugs the bases of the stones. One filter and one mask serve every row;
// the whole group drifts as one sheet. It sits above the ground and below the Tombstones.
export function GroundFog({ sceneWidth, rows, opacity }: GroundFogProps): ReactElement {
  const base = `ground${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const rowIndexes = Array.from({ length: Math.max(1, rows) }, (_, row) => row);
  return (
    <g
      className="graveyard__ground-fog"
      data-motion="ground-fog"
      aria-hidden="true"
      fillOpacity={opacity}
    >
      <defs>
        <FogFilter id={`${base}-filter`} recipe={GROUND_RECIPE} churnSeconds={null} />
        <FadeMask id={`${base}-mask`} gradientId={`${base}-fade`} solidFrom={1} />
      </defs>
      {rowIndexes.map((row) => (
        <FogRect
          key={row}
          className="fog-sheet--ground"
          filterId={`${base}-filter`}
          maskId={`${base}-mask`}
          x={-OVERSCAN}
          y={(row + 1) * CELL_HEIGHT - GROUND_FOG_HEIGHT}
          width={sceneWidth + 2 * OVERSCAN}
          height={GROUND_FOG_HEIGHT}
        />
      ))}
    </g>
  );
}
