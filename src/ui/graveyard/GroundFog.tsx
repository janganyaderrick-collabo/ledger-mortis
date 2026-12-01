import { useId } from 'react';
import type { ReactElement } from 'react';
import { FadeMask, FogFilter, FogRect, GROUND_RECIPE } from '../atmosphere/FogSheet';
import { useReducedMotion } from '../atmosphere/use-reduced-motion';
import { StageLayer } from './StageLayer';
import { CELL_HEIGHT } from './tombstone-layout';
import './Mist.css';

// Req 4.13: the ground fog covers the lowest 70 units of every row.
const GROUND_FOG_HEIGHT = 70;
const OVERSCAN = 360;

export interface GroundFogProps {
  readonly sceneWidth: number;
  readonly sceneHeight: number;
  readonly rows: number;
  // Req 4.13: the fill-opacity, from the Mist_Table.
  readonly opacity: number;
}

// Req 4.13, 20.3: low fog that hugs the bases of the stones. One filter and one mask serve every
// row; the stage layer around them drifts as one sheet. It sits above the ground and below the
// Tombstones.
export function GroundFog({
  sceneWidth,
  sceneHeight,
  rows,
  opacity,
}: GroundFogProps): ReactElement {
  const base = `ground${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const reducedMotion = useReducedMotion();
  const rowIndexes = Array.from({ length: Math.max(1, rows) }, (_, row) => row);
  return (
    <StageLayer
      sceneWidth={sceneWidth}
      sceneHeight={sceneHeight}
      className="graveyard-layer--ground-fog"
      motion={reducedMotion ? undefined : 'ground-fog'}
    >
      <g className="graveyard__ground-fog" aria-hidden="true" fillOpacity={opacity}>
        <defs>
          <FogFilter id={`${base}-filter`} recipe={GROUND_RECIPE} />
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
    </StageLayer>
  );
}
