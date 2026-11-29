import type { Dispatch, ReactElement } from 'react';
import {
  fogLevel,
  formatMoney,
  ghostShare,
  savingsTotal,
  soulScore,
  tombstoneSize,
  yearlySavings,
} from '../../core/index';
import type { CurrencyView, Ghost, Tombstone } from '../../core/index';
import { CurrencySelect } from '../import/CurrencySelect';
import type { Action, AppState } from '../state/app-state';
import { BudgetInput } from './BudgetInput';
import {
  MAX_DRAWN_TOMBSTONES,
  STONE_CORNER,
  epitaphName,
  fogOpacity,
  layoutTombstones,
} from './tombstone-layout';
import './GraveyardView.css';

export interface GraveyardViewProps {
  readonly state: AppState;
  readonly dispatch: Dispatch<Action>;
}

function monthsText(count: number): string {
  return `seen ${String(count)} ${count === 1 ? 'month' : 'months'}`;
}

function moneyText(minor: number, currency: string): string {
  return `${formatMoney({ minor, currency })} ${currency}`;
}

// Path of one tombstone: flat bottom, rounded top corners. Integer coordinates only.
function stonePath(x: number, y: number, width: number, height: number): string {
  const r = STONE_CORNER;
  return [
    `M${String(x)} ${String(y + height)}`,
    `V${String(y + r)}`,
    `a${String(r)} ${String(r)} 0 0 1 ${String(r)} ${String(-r)}`,
    `h${String(width - 2 * r)}`,
    `a${String(r)} ${String(r)} 0 0 1 ${String(r)} ${String(r)}`,
    `V${String(y + height)}`,
    'z',
  ].join(' ');
}

// 20 wide, 34 tall inside the 24 by 36 ghost slot.
const GHOST_PATH = 'M2 34V14a10 10 0 0 1 20 0V34l-5 -4l-5 4l-5 -4l-5 4z';

interface GhostShapeProps {
  readonly x: number;
  readonly y: number;
  readonly label: string;
}

// Req 15.1: every ghost group has an accessible name. The shape, not the colour, marks a ghost.
function GhostShape({ x, y, label }: GhostShapeProps): ReactElement {
  return (
    <g transform={`translate(${String(x)} ${String(y)})`} role="img" aria-label={label}>
      <g className="graveyard__ghost">
        <path className="graveyard__ghost-shape" d={GHOST_PATH} />
        <circle className="graveyard__ghost-eye" cx="8" cy="14" r="2" />
        <circle className="graveyard__ghost-eye" cx="16" cy="14" r="2" />
      </g>
    </g>
  );
}

interface BanishItemProps {
  readonly ghost: Ghost;
  readonly banished: boolean;
  readonly dispatch: Dispatch<Action>;
}

// Req 12.1, 12.3, 12.6, 12.7: one button element per Ghost. Banish turns into Bring back in the
// same place, so keyboard focus stays on the button of that Ghost.
function BanishItem({ ghost, banished, dispatch }: BanishItemProps): ReactElement {
  const savings = `saves ${moneyText(yearlySavings(ghost), ghost.monthlyAmount.currency)} a year`;
  const action = banished ? 'Bring back' : 'Banish';
  return (
    <li className="graveyard__ghost-item">
      <span>
        {`${ghost.name}, ${monthsText(ghost.monthsSeen)}: `}
        <strong>{banished ? 'Banished' : 'Haunting'}</strong>
      </span>
      <button
        type="button"
        className="graveyard__banish"
        aria-label={`${action} ${ghost.name}, ${savings}`}
        onClick={() => {
          dispatch({ type: banished ? 'bring-back' : 'banish', ghostId: ghost.id });
        }}
      >
        <span className="graveyard__banish-label">{action}</span> <span>{savings}</span>
      </button>
    </li>
  );
}

function ghostsOf(view: CurrencyView, stone: Tombstone, banished: ReadonlySet<string>): Ghost[] {
  return view.ghosts.filter(
    (ghost) =>
      ghost.normalisedDescription === stone.normalisedDescription && !banished.has(ghost.id),
  );
}

// Req 10.1 to 10.17, 12.1 to 12.8, 15.1, 15.2, 15.12: SVG graveyard, text summary, banish list.
export function GraveyardView({ state, dispatch }: GraveyardViewProps): ReactElement | null {
  const view = state.views.find((candidate) => candidate.currency === state.selectedCurrency);
  if (view === undefined) return null;
  const currency = view.currency;
  const banished = state.banishedSet;

  const fog = fogLevel(view.latestMonthTotal, state.budgetMinor);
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
  );

  const label = `Graveyard with ${String(view.tombstones.length)} tombstones, ${String(haunting)} ghosts, fog ${String(fog)}% of budget`;
  const description = `Each tombstone is one place your money went in ${currency}. Taller means more spent. A floating ghost marks a charge that repeats every month. Fog thickens as this month uses more of your budget.`;

  return (
    <section className="graveyard" aria-labelledby="graveyard-heading">
      <h2 id="graveyard-heading">The graveyard</h2>
      <div className="graveyard__layout">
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
          <rect
            className="graveyard__fog"
            x="0"
            y="0"
            width={layout.width}
            height={layout.height}
            fillOpacity={fogOpacity(fog)}
            data-fog-level={fog}
          />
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
                <path
                  className="graveyard__stone"
                  data-size={slot.height}
                  d={stonePath(slot.x, slot.y, slot.width, slot.height)}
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
                {ghosts.map((ghost, ghostIndex) => {
                  const spot = slot.ghosts[ghostIndex];
                  if (spot === undefined) return null;
                  return (
                    <GhostShape
                      key={ghost.id}
                      x={spot.x}
                      y={spot.y}
                      label={`Ghost haunting ${stone.name}: ${moneyText(ghost.monthlyAmount.minor, currency)} a month, ${monthsText(ghost.monthsSeen)}`}
                    />
                  );
                })}
              </g>
            );
          })}
        </svg>
        <div className="graveyard__panel">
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
          {omitted > 0 ? <p>{`and ${String(omitted)} more tombstones in Lights-On mode`}</p> : null}
          <p className="graveyard__live" aria-live="polite">
            {`Saved per year: ${moneyText(saved, currency)}`}
          </p>
          <p className="graveyard__live" aria-live="polite">
            {`Soul Score: ${String(score)}`}
          </p>
          <h3>Ghosts</h3>
          {view.ghosts.length === 0 ? (
            <p>No ghosts haunt this graveyard. Tap Start over to paste more.</p>
          ) : (
            <ul className="graveyard__ghost-list" aria-label="Ghosts">
              {view.ghosts.map((ghost) => (
                <BanishItem
                  key={ghost.id}
                  ghost={ghost}
                  banished={banished.has(ghost.id)}
                  dispatch={dispatch}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
