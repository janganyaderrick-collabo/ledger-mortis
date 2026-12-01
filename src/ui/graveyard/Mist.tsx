import { Fragment, useId } from 'react';
import type { ReactElement } from 'react';
import { EFFECT_BUDGET, mistLayersFor } from '../atmosphere/effect-budget';
import type { EffectTier } from '../atmosphere/effect-budget';
import { FadeMask, FogSheet, LAYER_RECIPES } from '../atmosphere/FogSheet';
import { useReducedMotion } from '../atmosphere/use-reduced-motion';
import { LightShafts } from './LightShafts';
import type { MistLevel } from './mist-table';
import { StageLayer } from './StageLayer';
import './Mist.css';

// Req 4.8: each sheet reaches 360 units past both sides and covers the lowest 55 percent.
const OVERSCAN = 360;
const COVER_PERCENT = 55;

export interface MistProps {
  readonly sceneWidth: number;
  readonly sceneHeight: number;
  readonly level: MistLevel;
  readonly tier: EffectTier;
  // Layer indexes that the calm ending is fading out. They stay drawn with data-calm-leaving.
  readonly leaving?: ReadonlySet<number>;
}

function layerIndexes(visible: number, leaving: ReadonlySet<number>): number[] {
  const indexes = new Set<number>(Array.from({ length: visible }, (_, index) => index));
  for (const index of leaving) {
    if (index >= 0 && index < LAYER_RECIPES.length) indexes.add(index);
  }
  return Array.from(indexes).sort((first, second) => first - second);
}

// Req 4.7 to 4.10, 4.12, 4.15, 4.17 to 4.19, 20.3: the mist layers of the stage, from layer 0 to
// layer 4, with the light shafts between layer 1 and layer 2. Each layer is its own stage layer
// that drifts by transform; the turbulence inside never changes, so a layer is painted once. The
// keys are the layer indexes, so a change of the Fog_Level or the budget keeps the running layers
// (and their animations) in place.
export function Mist({ sceneWidth, sceneHeight, level, tier, leaving }: MistProps): ReactElement {
  const base = `mist${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const reducedMotion = useReducedMotion();
  const budget = EFFECT_BUDGET[tier];
  const visible = mistLayersFor(tier, level.layerCount);
  const indexes = layerIndexes(visible, leaving ?? new Set<number>());
  const lastIndex = indexes[indexes.length - 1] ?? 0;
  const shaftsAfter = Math.min(1, lastIndex);
  const top = Math.round((sceneHeight * (100 - COVER_PERCENT)) / 100);
  const maskId = `${base}-mask`;
  return (
    <>
      {indexes.map((index) => {
        const recipe = LAYER_RECIPES[index];
        if (recipe === undefined) return null;
        return (
          <Fragment key={index}>
            <StageLayer
              sceneWidth={sceneWidth}
              sceneHeight={sceneHeight}
              className={`graveyard-layer--mist fog-sheet--layer-${String(index)}`}
              motion={reducedMotion ? undefined : 'mist'}
            >
              {index === indexes[0] ? (
                <defs>
                  <FadeMask id={maskId} gradientId={`${base}-fade`} solidFrom={0.5} />
                </defs>
              ) : null}
              <g
                className="graveyard__mist"
                data-layer={index}
                data-calm-leaving={index >= visible ? 'true' : undefined}
                aria-hidden="true"
                fillOpacity={level.layerOpacity}
              >
                <FogSheet
                  recipe={recipe}
                  filterId={`${base}-filter-${String(index)}`}
                  maskId={maskId}
                  className=""
                  x={-OVERSCAN}
                  y={top}
                  width={sceneWidth + 2 * OVERSCAN}
                  height={sceneHeight - top}
                />
              </g>
            </StageLayer>
            {index === shaftsAfter ? (
              <LightShafts
                sceneWidth={sceneWidth}
                sceneHeight={sceneHeight}
                count={Math.min(level.shaftCount, budget.shaftCap)}
                opacity={level.shaftOpacity}
                still={reducedMotion}
              />
            ) : null}
          </Fragment>
        );
      })}
    </>
  );
}
