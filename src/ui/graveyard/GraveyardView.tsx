import { useEffect, useId, useRef } from 'react';
import type { CSSProperties, Dispatch, ReactElement } from 'react';
import {
  MAX_TOMBSTONE_SIZE,
  MIN_TOMBSTONE_SIZE,
  fogLevel,
  ghostShare,
  savingsTotal,
  soulScore,
  tombstoneSize,
} from '../../core/index';
import type { CurrencyView, Ghost, Tombstone } from '../../core/index';
import { EFFECT_BUDGET, MAX_ROAMING_GHOSTS, effectTier } from '../atmosphere/effect-budget';
import type { EffectTier } from '../atmosphere/effect-budget';
import { DEPTH_TABLE, ghostDepth, ghostScalePercent } from '../atmosphere/ghost-depth';
import { ghostVariant } from '../atmosphere/ghost-variant';
import { GhostDefs, ghostIds } from '../atmosphere/GhostDefs';
import type { GhostIds } from '../atmosphere/GhostDefs';
import { figureHalfWidth } from '../atmosphere/GhostFigure';
import { useNarrowScreen } from '../atmosphere/use-narrow-screen';
import { useReducedMotion } from '../atmosphere/use-reduced-motion';
import { useVoice } from '../audio/voice';
import { CurrencySelect } from '../import/CurrencySelect';
import { guideStateFor } from '../state/app-state';
import type { Action, AppState } from '../state/app-state';
import { isCalm } from './calm-plan';
import { Backdrop, sceneIds, urlRef } from './Backdrop';
import type { SceneIds } from './Backdrop';
import { BudgetInput } from './BudgetInput';
import { DissolveCopy, useGhostTransitions } from './DissolveCopy';
import { ExorcismAltar, moneyText, monthsText } from './ExorcismAltar';
import { GraveyardLegend } from './GraveyardLegend';
import { GroundFog } from './GroundFog';
import { Mist } from './Mist';
import { mistTable } from './mist-table';
import { RoamingGhost } from './RoamingGhost';
import type { GhostPlacement, SceneSize } from './RoamingGhost';
import { roamDistance, roamPlan } from './roam-plan';
import { isBloodMoon, riseDelaySeconds } from './scene-geometry';
import { Fireflies, SkyEffects, Vignette } from './StageEffects';
import {
  RIP_MIN_SIZE,
  crackPaths,
  mossPath,
  ripPosition,
  stoneOutline,
  tombstoneShape,
} from './tombstone-shape';
import type { StoneBox } from './tombstone-shape';
import {
  CELL_HEIGHT,
  COLUMNS,
  MAX_DRAWN_TOMBSTONES,
  NARROW_COLUMNS,
  epitaphName,
  fogOpacity,
  layoutTombstones,
} from './tombstone-layout';
import type { GraveyardLayout } from './tombstone-layout';
import './GraveyardView.css';
import './GraveyardStage.css';

export interface GraveyardViewProps {
  readonly state: AppState;
  readonly dispatch: Dispatch<Action>;
}

interface StoneArtProps {
  readonly ids: SceneIds;
  readonly description: string;
  readonly box: StoneBox;
  readonly haunted: boolean;
}

// Req 3.1 to 3.6, 3.10, 20.8: one stone path (rounded, cross or obelisk, inside its slot) with a
// stone gradient, then decoration on top of it: shade, grain texture, cracks, moss and an engraved
// RIP. A haunted grave leaks a cold light at its foot. The decoration sits inside the labelled
// Tombstone group and is hidden from assistive technology.
function StoneArt({ ids, description, box, haunted }: StoneArtProps): ReactElement {
  const shape = tombstoneShape(description);
  const outline = stoneOutline(shape, box);
  const rip = box.height >= RIP_MIN_SIZE ? ripPosition(shape, box) : null;
  return (
    <>
      <ellipse
        aria-hidden="true"
        cx={box.x + box.width / 2}
        cy={box.y + box.height}
        rx={box.width / 2 + 14}
        ry="8"
        fill={urlRef(ids.stoneShadow)}
      />
      {haunted ? (
        <ellipse
          className="graveyard__grave-glow"
          aria-hidden="true"
          cx={box.x + box.width / 2}
          cy={box.y + box.height - 2}
          rx={box.width / 2 + 22}
          ry="20"
          fill={urlRef(ids.graveGlow)}
        />
      ) : null}
      <path
        className="graveyard__stone"
        data-size={box.height}
        data-shape={shape}
        d={outline}
        fill={urlRef(ids.stoneFill)}
        // The Module 2 rule for .graveyard__stone sets a flat fill in CSS and CSS beats the
        // attribute above, so the same gradient is also set inline.
        style={{ fill: urlRef(ids.stoneFill) }}
      />
      <g className="graveyard__stone-art" aria-hidden="true">
        <path className="graveyard__stone-shade" d={outline} fill={urlRef(ids.stoneShade)} />
        <path className="graveyard__stone-texture" d={outline} filter={urlRef(ids.stoneTexture)} />
        {crackPaths(description, shape, box).map((crack) => (
          <path key={crack} className="graveyard__crack" d={crack} />
        ))}
        <path className="graveyard__moss" d={mossPath(description, shape, box)} />
      </g>
      {rip === null ? null : (
        <text className="graveyard__rip" aria-hidden="true" x={rip.x} y={rip.y}>
          RIP
        </text>
      )}
    </>
  );
}

// Req 5.17, 4.17: the first 4 roaming Ghosts get 2 Echo_Trails, as many of them as the tier allows.
const ECHO_GHOSTS = 4;

interface PlacementInput {
  readonly layout: GraveyardLayout;
  readonly drawn: readonly Tombstone[];
  readonly haunts: readonly (readonly Ghost[])[];
  readonly currency: string;
  readonly tier: EffectTier;
}

// Req 5.1, 5.5 to 5.7, 5.10, 5.13, 5.17, 5.20, 5.21, 20.5: where and how each unbanished Ghost is
// drawn. The order is the drawing order of the Module 2 Scene: tombstone by tombstone, ghost by
// ghost, so the first Ghost is always near and always roams the whole Scene. No clock and no
// randomness.
function placeGhosts({ layout, drawn, haunts, currency, tier }: PlacementInput): GhostPlacement[] {
  const echoGhosts = Math.min(ECHO_GHOSTS, EFFECT_BUDGET[tier].echoGhostCap);
  const placements: GhostPlacement[] = [];
  drawn.forEach((stone, index) => {
    const slot = layout.slots[index];
    for (const [ghostIndex, ghost] of (haunts[index] ?? []).entries()) {
      const spot = slot?.ghosts[ghostIndex];
      if (slot === undefined || spot === undefined) continue;
      const order = placements.length;
      const depth = ghostDepth(ghost.id, order);
      const scalePercent = ghostScalePercent(slot.height, MIN_TOMBSTONE_SIZE, MAX_TOMBSTONE_SIZE);
      const homeX = spot.x + spot.width / 2;
      const plan = roamPlan(ghost.id, homeX, layout.width);
      placements.push({
        id: ghost.id,
        label: `Ghost haunting ${stone.name}: ${moneyText(ghost.monthlyAmount.minor, currency)} a month, ${monthsText(ghost.monthsSeen)}`,
        x: homeX,
        y: spot.y,
        scalePercent,
        variant: ghostVariant(ghost.id),
        depth,
        roams: order < MAX_ROAMING_GHOSTS,
        echoes: order < echoGhosts ? 2 : 0,
        plan,
        distance: roamDistance(
          plan.direction,
          homeX,
          figureHalfWidth(scalePercent, depth),
          layout.width,
          DEPTH_TABLE[depth].travelFraction,
        ),
        riseDelay: riseDelaySeconds(order),
      });
    }
  });
  return placements;
}

function ghostsOf(view: CurrencyView, stone: Tombstone, banished: ReadonlySet<string>): Ghost[] {
  return view.ghosts.filter(
    (ghost) =>
      ghost.normalisedDescription === stone.normalisedDescription && !banished.has(ghost.id),
  );
}

// Req 10.1 to 10.17, 12.1 to 12.8, 15.1, 15.2, 15.12, 20.1 to 20.14: the graveyard (Seance) and the
// Exorcism: the layered Scene, its legend, the budget ward and the banish altar.
export function GraveyardView({ state, dispatch }: GraveyardViewProps): ReactElement | null {
  // Req 12.12: the ids of gradients and filters come from useId, so two Scenes never share one.
  const base = `gy${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const view = state.views.find((candidate) => candidate.currency === state.selectedCurrency);
  if (view === undefined) return null;
  return (
    <GraveyardScene
      state={state}
      dispatch={dispatch}
      view={view}
      ids={sceneIds(base)}
      ghostIdSet={ghostIds(`${base}-ghost`)}
    />
  );
}

interface GraveyardSceneProps {
  readonly state: AppState;
  readonly dispatch: Dispatch<Action>;
  readonly view: CurrencyView;
  readonly ids: SceneIds;
  readonly ghostIdSet: GhostIds;
}

interface RiteStep {
  readonly label: string;
  readonly done: boolean;
}

// Req 20.1: the three steps of the ritual, so the visitor always sees where they are.
function RiteSteps({ haunting }: { readonly haunting: number }): ReactElement {
  const steps: readonly RiteStep[] = [
    { label: 'Summoned', done: true },
    { label: 'Read the graves', done: true },
    { label: 'Banish the ghosts', done: haunting === 0 },
  ];
  return (
    <ol className="graveyard-rite" aria-label="The ritual">
      {steps.map((step, index) => {
        const current = !step.done;
        return (
          <li
            key={step.label}
            className={
              current ? 'graveyard-rite__step graveyard-rite__step--now' : 'graveyard-rite__step'
            }
            aria-current={current ? 'step' : undefined}
          >
            <span className="graveyard-rite__number" aria-hidden="true">
              {String(index + 1)}
            </span>
            {step.label}
          </li>
        );
      })}
    </ol>
  );
}

// The Scene and the panel for one currency. Its banish and bring-back effects start fresh each
// time it mounts.
function GraveyardScene({
  state,
  dispatch,
  view,
  ids,
  ghostIdSet,
}: GraveyardSceneProps): ReactElement {
  const reducedMotion = useReducedMotion();
  const narrow = useNarrowScreen();
  const voice = useVoice();
  const currency = view.currency;
  const banished = state.banishedSet;
  // Req 21.1: the calm ending, derived from the Guide_State; the reducer is unchanged.
  const calm = isCalm(guideStateFor(state));

  // Req 21.6: a banished ghost shrieks as it flees. Only a new banish cues it, never a bring back.
  const banishedCount = banished.size;
  const seenCount = useRef(banishedCount);
  useEffect(() => {
    if (banishedCount > seenCount.current) voice.cue('banish');
    seenCount.current = banishedCount;
  }, [banishedCount, voice]);

  const fog = fogLevel(view.latestMonthTotal, state.budgetMinor);
  const bloodMoon = isBloodMoon(view.latestMonthTotal, state.budgetMinor);
  const score = soulScore(ghostShare(view.ghosts, banished, view.averageMonthlyOutflow));
  const saved = savingsTotal(view.ghosts, banished);
  const haunting = view.ghosts.filter((ghost) => !banished.has(ghost.id)).length;

  const largest = view.tombstones[0]?.total ?? 0;
  const drawn = view.tombstones.slice(0, MAX_DRAWN_TOMBSTONES);
  const omitted = view.tombstones.length - drawn.length;
  const haunts = drawn.map((stone) => ghostsOf(view, stone, banished));
  const layout = layoutTombstones(
    drawn.map((stone) => tombstoneSize(stone.total, largest)),
    haunts.map((list) => list.length),
    narrow ? NARROW_COLUMNS : COLUMNS,
  );
  const scene: SceneSize = { width: layout.width, height: layout.height };

  // Req 4.2, 4.7, 4.15, 4.17: the mist follows the Fog_Level; the tier follows the size of the
  // scene (rows and roaming Ghosts) and caps the layers, the shafts and the echoes.
  const rows = Math.round(layout.height / CELL_HEIGHT);
  const mist = mistTable(fog);
  const roaming = Math.min(
    MAX_ROAMING_GHOSTS,
    haunts.reduce((sum, list) => sum + list.length, 0),
  );
  const tier = effectTier(rows, roaming);

  // Req 5.1 to 5.21, 6.1 to 6.9: the Ghosts that are drawn, and the effects of Banish and Bring back.
  // The real Ghost layers follow the Banished_Set at once; the effects are decoration on top.
  const placements = placeGhosts({ layout, drawn, haunts, currency, tier });
  const transitions = useGhostTransitions(placements, banished, reducedMotion);
  const ghostLayer = (placement: GhostPlacement): ReactElement => (
    <RoamingGhost
      key={placement.id}
      placement={placement}
      ids={ghostIdSet}
      scene={scene}
      reducedMotion={reducedMotion}
      fadeIn={transitions.fadingIn.has(placement.id)}
      onFadeEnd={transitions.endFade}
    />
  );

  const label = `Graveyard with ${String(view.tombstones.length)} tombstones, ${String(haunting)} ghosts, fog ${String(fog)}% of budget`;
  const description = `Each tombstone is one place your money went in ${currency}. Taller means more spent. A floating ghost marks a charge that repeats every month. Fog thickens as this month uses more of your budget. The moon turns red when this month is over budget.`;
  const stageStyle: CSSProperties = {
    aspectRatio: `${String(layout.width)} / ${String(layout.height)}`,
  };

  return (
    <section className="graveyard" aria-labelledby="graveyard-heading">
      <div className="graveyard__head">
        <h2 id="graveyard-heading" className="graveyard__title">
          The graveyard
        </h2>
        <RiteSteps haunting={haunting} />
      </div>
      <div
        className={[
          'graveyard__stage',
          bloodMoon ? 'graveyard__stage--blood' : null,
          calm ? 'graveyard__stage--calm' : null,
        ]
          .filter((name) => name !== null)
          .join(' ')}
        style={stageStyle}
      >
        <svg
          className="graveyard__svg"
          viewBox={`0 0 ${String(layout.width)} ${String(layout.height)}`}
          role="img"
          aria-label={label}
          xmlns="http://www.w3.org/2000/svg"
        >
          <title>{label}</title>
          <desc>{description}</desc>
          <rect
            className="graveyard__sky"
            x="0"
            y="0"
            width={layout.width}
            height={layout.height}
          />
          <Backdrop ids={ids} width={layout.width} height={layout.height} rows={rows} />
          <rect
            className="graveyard__fog"
            x="0"
            y="0"
            width={layout.width}
            height={layout.height}
            fill={urlRef(ids.fogRise)}
            fillOpacity={fogOpacity(fog)}
            data-fog-level={fog}
          />
        </svg>
        {view.ghosts.length > 0 ? (
          <svg className="graveyard__defs" aria-hidden="true" focusable="false">
            <GhostDefs ids={ghostIdSet} displace={EFFECT_BUDGET[tier].displaceShroud} />
          </svg>
        ) : null}
        <SkyEffects
          sceneWidth={layout.width}
          sceneHeight={layout.height}
          reducedMotion={reducedMotion}
        />
        <GroundFog
          sceneWidth={layout.width}
          sceneHeight={layout.height}
          rows={rows}
          opacity={mist.groundOpacity}
        />
        {placements.filter((placement) => placement.depth === 'far').map(ghostLayer)}
        <Mist sceneWidth={layout.width} sceneHeight={layout.height} level={mist} tier={tier} />
        <Vignette />
        {/* A named group, so assistive technology does not meet an unnamed image around the
            named tombstones (found with an accessibility-tree snapshot). */}
        <svg
          className="graveyard__stones"
          role="group"
          aria-label="Tombstones"
          viewBox={`0 0 ${String(layout.width)} ${String(layout.height)}`}
        >
          {layout.slots.map((slot, index) => {
            const stone = drawn[index];
            const ghosts = haunts[index];
            if (stone === undefined || ghosts === undefined) return null;
            const total = moneyText(stone.total, currency);
            const haunted = ghosts.length > 0 ? 'haunted by a ghost' : 'no ghost';
            return (
              <g
                key={stone.normalisedDescription}
                className="graveyard__tombstone"
                tabIndex={0}
                role="img"
                aria-label={`${stone.name}, ${monthsText(stone.monthsSeen)}, ${total} spent, ${haunted}`}
              >
                <StoneArt
                  ids={ids}
                  description={stone.normalisedDescription}
                  box={{ x: slot.x, y: slot.y, width: slot.width, height: slot.height }}
                  haunted={ghosts.length > 0}
                />
                <text
                  className="graveyard__epitaph"
                  x={slot.x + slot.width / 2}
                  y={slot.y + slot.height - 26}
                >
                  {epitaphName(stone.name)}
                </text>
                <text
                  className="graveyard__epitaph"
                  x={slot.x + slot.width / 2}
                  y={slot.y + slot.height - 10}
                >
                  {monthsText(stone.monthsSeen)}
                </text>
              </g>
            );
          })}
        </svg>
        {placements.filter((placement) => placement.depth !== 'far').map(ghostLayer)}
        {transitions.copies.map((entry) => (
          <DissolveCopy
            key={entry.key}
            entry={entry}
            ids={ghostIdSet}
            scene={scene}
            onEnd={transitions.endDissolve}
          />
        ))}
        {calm ? (
          <Fireflies
            sceneWidth={layout.width}
            sceneHeight={layout.height}
            reducedMotion={reducedMotion}
          />
        ) : null}
      </div>
      {omitted > 0 ? (
        <p className="graveyard__omitted">{`and ${String(omitted)} smaller tombstones not drawn`}</p>
      ) : null}
      <div className="graveyard__reading">
        <GraveyardLegend fog={fog} bloodMoon={bloodMoon} />
        <div className="graveyard__ward">
          <h3 className="graveyard__ward-title">The ward</h3>
          <CurrencySelect
            currencies={state.views.map((candidate) => candidate.currency)}
            selected={currency}
            onChange={(next) => {
              dispatch({ type: 'select-currency', currency: next });
            }}
          />
          <BudgetInput
            currency={currency}
            text={state.budgetText}
            hasError={state.budgetError}
            onChange={(text) => {
              dispatch({ type: 'set-budget', text });
            }}
          />
          <ul className="graveyard__summary" aria-label="Summary">
            <li>{`Tombstones: ${String(view.tombstones.length)}`}</li>
            <li>{`Ghosts haunting you: ${String(haunting)}`}</li>
            <li>{`Fog ${String(fog)}% of budget`}</li>
            <li>{`Soul Score ${String(score)}`}</li>
          </ul>
        </div>
      </div>
      <ExorcismAltar
        ghosts={view.ghosts}
        banished={banished}
        ids={ghostIdSet}
        dispatch={dispatch}
        currency={currency}
        saved={saved}
        score={score}
      />
    </section>
  );
}
