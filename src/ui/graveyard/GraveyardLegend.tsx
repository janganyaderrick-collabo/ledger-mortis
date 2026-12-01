import type { ReactElement } from 'react';
import './GraveyardStage.css';

// Req 20.10: how to read the graveyard, in words, next to the Scene. Each entry names one visual
// and the money it stands for, so the scare never hides the meaning. The icons are decoration.

function StoneIcon(): ReactElement {
  return (
    <svg
      className="graveyard-legend__icon"
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      <path className="graveyard-legend__stone" d="M10 38V16a10 10 0 0 1 20 0v22Z" />
      <path
        className="graveyard-legend__stone graveyard-legend__stone--small"
        d="M2 38v-9a5 5 0 0 1 10 0v9Z"
      />
    </svg>
  );
}

function GhostIcon(): ReactElement {
  return (
    <svg
      className="graveyard-legend__icon"
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      <path
        className="graveyard-legend__ghost"
        d="M8 36V17a12 12 0 0 1 24 0v19l-4-4-4 4-4-4-4 4-4-4Z"
      />
      <ellipse className="graveyard-legend__socket" cx="15.5" cy="17" rx="2.5" ry="3.5" />
      <ellipse className="graveyard-legend__socket" cx="24.5" cy="17" rx="2.5" ry="3.5" />
    </svg>
  );
}

function FogIcon(): ReactElement {
  return (
    <svg
      className="graveyard-legend__icon"
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      <path className="graveyard-legend__fog" d="M2 30q9-6 18 0t18 0v8H2Z" />
      <path
        className="graveyard-legend__fog graveyard-legend__fog--thin"
        d="M2 22q9-6 18 0t18 0v6q-9 6-18 0T2 28Z"
      />
    </svg>
  );
}

function MoonIcon({ blood }: { readonly blood: boolean }): ReactElement {
  return (
    <svg
      className="graveyard-legend__icon"
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      <circle
        className={
          blood ? 'graveyard-legend__moon graveyard-legend__moon--blood' : 'graveyard-legend__moon'
        }
        cx="20"
        cy="20"
        r="13"
      />
    </svg>
  );
}

export interface GraveyardLegendProps {
  readonly fog: number;
  readonly bloodMoon: boolean;
}

export function GraveyardLegend({ fog, bloodMoon }: GraveyardLegendProps): ReactElement {
  return (
    <dl className="graveyard-legend" aria-label="How to read the graveyard">
      <div className="graveyard-legend__item">
        <StoneIcon />
        <dt>Tombstone</dt>
        <dd>One place your money went. The taller the stone, the more you spent there.</dd>
      </div>
      <div className="graveyard-legend__item">
        <GhostIcon />
        <dt>Ghost</dt>
        <dd>A charge that came back three months or more. It roams until you banish it.</dd>
      </div>
      <div className="graveyard-legend__item">
        <FogIcon />
        <dt>Fog</dt>
        <dd>{`How much of this month's budget is gone. Tonight: ${String(fog)}%.`}</dd>
      </div>
      <div className="graveyard-legend__item">
        <MoonIcon blood={bloodMoon} />
        <dt>Moon</dt>
        <dd>
          {bloodMoon
            ? 'It bleeds: this month spent more than your budget.'
            : 'It stays pale while this month is within budget.'}
        </dd>
      </div>
    </dl>
  );
}
