import { Fragment, useId } from 'react';
import type { ReactElement } from 'react';
import { EFFECT_BUDGET, mistLayersFor } from '../atmosphere/effect-budget';
import type { EffectTier } from '../atmosphere/effect-budget';
import { FadeMask, FogSheet, LAYER_RECIPES } from '../atmosphere/FogSheet';
import { useReducedMotion } from '../atmosphere/use-reduced-motion';
import { LightShafts } from './LightShafts';
import type { MistLevel } from './mist-table';
import './Mist.css';

// Req 4.8: each sheet reaches 360 units past both sides and covers the lowest 55 percent.
const OVERSCAN = 360;
const COVER_PERCENT = 55;
// Req 4.16: the two churning layers use these cycle lengths, chosen by layer index so that a
// layer keeps its length when the number of layers changes.
const CHURN_SECONDS = [47, 37] as const;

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

// Req 4.7, 4.8, 4.10, 4.12, 4.15, 4.16, 4.18, 4.19: the mist layers of the Scene, drawn from layer 0
// to layer 4 with the light shafts between layer 1 and layer 2. The keys are the layer indexes, so a
// change of the Fog_Level or the budget keeps the running layers (and their animations) in place.
export function Mist({ sceneWidth, sceneHeight, level, tier, leaving }: MistProps): ReactElement {
  const base = `mist${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const reducedMotion = useReducedMotion();
  const budget = EFFECT_BUDGET[tier];
  const visible = mistLayersFor(tier, level.layerCount);
  const indexes = layerIndexes(visible, leaving ?? new Set<number>());
  const lastIndex = indexes[indexes.length - 1] ?? 0;
  const shaftsAfter = Math.min(1, lastIndex);
  // The Churn runs on the highest visible layers only, as many as the tier allows.
  const churnFrom = visible - budget.churnCap;
  const top = Math.round((sceneHeight * (100 - COVER_PERCENT)) / 100);
  return (
    <>
      <defs>
        <FadeMask id={`${base}-mask`} gradientId={`${base}-fade`} solidFrom={0.5} />
      </defs>
      {indexes.map((index) => {
        const recipe = LAYER_RECIPES[index];
        if (recipe === undefined) return null;
        const churns = !reducedMotion && index < visible && index >= churnFrom;
        return (
          <Fragment key={index}>
            <g
              className="graveyard__mist"
              data-layer={index}
              data-calm-leaving={index >= visible ? 'true' : undefined}
              aria-hidden="true"
              fillOpacity={level.layerOpacity}
            >
              <FogSheet
                recipe={recipe}
                churnSeconds={churns ? (CHURN_SECONDS[index % 2] ?? null) : null}
                filterId={`${base}-filter-${String(index)}`}
                maskId={`${base}-mask`}
                className={`fog-sheet--layer-${String(index)}`}
                motion="mist"
                x={-OVERSCAN}
                y={top}
                width={sceneWidth + 2 * OVERSCAN}
                height={sceneHeight - top}
              />
            </g>
            {index === shaftsAfter ? (
              <LightShafts
                sceneWidth={sceneWidth}
                count={Math.min(level.shaftCount, budget.shaftCap)}
                opacity={level.shaftOpacity}
              />
            ) : null}
          </Fragment>
        );
      })}
    </>
  );
}
