import { useId } from 'react';
import type { Dispatch, ReactElement } from 'react';
import { formatMoney } from '../../core/index';
import type { Ghost } from '../../core/index';
import { ghostVariant } from '../atmosphere/ghost-variant';
import type { GhostIds } from '../atmosphere/GhostDefs';
import { GhostFigure, cssVars } from '../atmosphere/GhostFigure';
import type { Action } from '../state/app-state';
import { BanishButton } from './BanishButton';
import './ExorcismAltar.css';

// The Exorcism (Req 20.11 to 20.13): every Ghost becomes a coffin-shaped card with its portrait,
// its name, how long it has haunted and what it costs a month, and one Banish button that shows the
// yearly saving. Beside the cards, a soul lantern fills as the Soul Score rises, and the yearly
// savings are counted in text. The Module 2 texts, live regions and buttons stay as they were.

export function monthsText(count: number): string {
  return `seen ${String(count)} ${count === 1 ? 'month' : 'months'}`;
}

export function moneyText(minor: number, currency: string): string {
  return `${formatMoney({ minor, currency })} ${currency}`;
}

interface GhostCardProps {
  readonly ghost: Ghost;
  readonly banished: boolean;
  readonly ids: GhostIds;
  readonly dispatch: Dispatch<Action>;
}

// Req 12.1, 12.3, 12.6, 12.7, 20.11: one card and one button element per Ghost. Banish turns into
// Bring back in the same place, so keyboard focus stays on the button of that Ghost.
function GhostCard({ ghost, banished, ids, dispatch }: GhostCardProps): ReactElement {
  const currency = ghost.monthlyAmount.currency;
  return (
    <li
      className={
        banished
          ? 'graveyard__ghost-item ghost-card ghost-card--banished'
          : 'graveyard__ghost-item ghost-card'
      }
    >
      <svg
        className="ghost-card__portrait"
        viewBox="-34 -10 68 118"
        aria-hidden="true"
        focusable="false"
      >
        <GhostFigure ids={ids} variant={ghostVariant(ghost.id)} depth="near" scalePercent={120} />
      </svg>
      <span className="ghost-card__name">
        {`${ghost.name}, ${monthsText(ghost.monthsSeen)}: `}
        <strong className="ghost-card__state">{banished ? 'Banished' : 'Haunting'}</strong>
      </span>
      <span className="ghost-card__cost">{`${moneyText(ghost.monthlyAmount.minor, currency)} a month`}</span>
      <BanishButton ghost={ghost} banished={banished} dispatch={dispatch} />
    </li>
  );
}

export interface ExorcismAltarProps {
  readonly ghosts: readonly Ghost[];
  readonly banished: ReadonlySet<string>;
  readonly ids: GhostIds;
  readonly dispatch: Dispatch<Action>;
  readonly currency: string;
  readonly saved: number;
  readonly score: number;
}

export function ExorcismAltar({
  ghosts,
  banished,
  ids,
  dispatch,
  currency,
  saved,
  score,
}: ExorcismAltarProps): ReactElement {
  const headingId = useId();
  return (
    <div className="exorcism">
      <section className="exorcism__ghosts" aria-labelledby={`${headingId}-ghosts`}>
        <h3 id={`${headingId}-ghosts`} className="exorcism__title">
          Ghosts
        </h3>
        {ghosts.length === 0 ? (
          <p className="exorcism__hint">
            No ghosts haunt this graveyard. Tap Start over to paste more.
          </p>
        ) : (
          <>
            <p className="exorcism__hint">
              Tap Banish on a ghost to send it away. Each button shows what that ghost costs you in
              a year.
            </p>
            <ul className="graveyard__ghost-list exorcism__cards" aria-label="Ghosts">
              {ghosts.map((ghost) => (
                <GhostCard
                  key={ghost.id}
                  ghost={ghost}
                  banished={banished.has(ghost.id)}
                  ids={ids}
                  dispatch={dispatch}
                />
              ))}
            </ul>
          </>
        )}
      </section>
      <section className="exorcism__soul" aria-labelledby={`${headingId}-soul`}>
        <h3 id={`${headingId}-soul`} className="exorcism__title">
          Your soul
        </h3>
        <div
          className="soul-lantern"
          aria-hidden="true"
          style={cssVars({ '--soul': String(Math.max(0, Math.min(100, score)) / 100) })}
        >
          <span className="soul-lantern__cap" />
          <span className="soul-lantern__glass">
            <span className="soul-lantern__fill" />
            <span className="soul-lantern__wisp" />
          </span>
          <span className="soul-lantern__base" />
        </div>
        <p className="graveyard__live exorcism__score" aria-live="polite">
          {`Soul Score: ${String(score)}`}
        </p>
        <p className="graveyard__live exorcism__saved" aria-live="polite">
          {`Saved per year: ${moneyText(saved, currency)}`}
        </p>
        <p className="exorcism__note">
          Your soul grows lighter with every ghost you banish. 100 means nothing haunts you.
        </p>
      </section>
    </div>
  );
}
