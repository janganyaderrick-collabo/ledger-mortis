import { useId } from 'react';
import type { ReactElement } from 'react';
import './LandingDetails.css';

// Below the Summon panel: what happens next, what each spooky shape means, and how it was built.
// The icons are decoration; every item says its meaning in words.

function TombIcon(): ReactElement {
  return (
    <svg className="landing-icon" aria-hidden="true" focusable="false" viewBox="0 0 48 48">
      <path className="landing-icon__stone" d="M6 44V30a6 6 0 0 1 12 0v14Z" />
      <path className="landing-icon__stone" d="M22 44V18a10 10 0 0 1 20 0v26Z" />
      <path className="landing-icon__line" d="M27 24h10M28 29h8" />
      <path className="landing-icon__ground" d="M2 44h44" />
    </svg>
  );
}

function GhostIcon(): ReactElement {
  return (
    <svg className="landing-icon" aria-hidden="true" focusable="false" viewBox="0 0 48 48">
      <path
        className="landing-icon__ghost"
        d="M12 42V20a12 12 0 0 1 24 0v22l-4-3.5-4 3.5-4-3.5-4 3.5-4-3.5z"
      />
      <circle className="landing-icon__eye" cx="19.5" cy="21" r="2.4" />
      <circle className="landing-icon__eye" cx="28.5" cy="21" r="2.4" />
    </svg>
  );
}

function FogIcon(): ReactElement {
  return (
    <svg className="landing-icon" aria-hidden="true" focusable="false" viewBox="0 0 48 48">
      <path className="landing-icon__fog" d="M6 18c6-4 10 4 18 0s12-4 18 0" />
      <path className="landing-icon__fog" d="M4 27c7-4 12 4 20 0s13-4 20 0" />
      <path className="landing-icon__fog" d="M8 36c6-4 10 4 16 0s11-4 16 0" />
    </svg>
  );
}

function CandleIcon(): ReactElement {
  return (
    <svg className="landing-icon" aria-hidden="true" focusable="false" viewBox="0 0 48 48">
      <path className="landing-icon__line" d="M24 4v6" />
      <path className="landing-icon__stone" d="M16 12h16l-3 22H19Z" />
      <path className="landing-icon__flame" d="M24 16c3 4 4 7 0 12-4-5-3-8 0-12Z" />
      <path className="landing-icon__line" d="M17 40h14" />
    </svg>
  );
}

const STEPS = [
  {
    numeral: 'I',
    name: 'Summon',
    text: 'Paste a bank CSV export or your mobile-money SMS messages, or use the haunted sample.',
  },
  {
    numeral: 'II',
    name: 'Séance',
    text: 'Your spending rises as tombstones. Charges that come back every month appear as ghosts.',
  },
  {
    numeral: 'III',
    name: 'Exorcism',
    text: 'Banish a ghost to see what you would save in a year, and watch your Soul Score climb.',
  },
] as const;

export function LandingDetails(): ReactElement {
  const id = useId();
  return (
    <section className="landing-details" aria-labelledby={`${id}-steps`}>
      <div className="landing-details__inner">
        <h2 id={`${id}-steps`} className="landing-details__heading">
          How the séance works
        </h2>
        <ol className="landing-steps">
          {STEPS.map((step) => (
            <li key={step.name} className="landing-steps__item">
              <span className="landing-steps__numeral" aria-hidden="true">
                {step.numeral}
              </span>
              <h3 className="landing-steps__name">{step.name}</h3>
              <p className="landing-steps__text">{step.text}</p>
            </li>
          ))}
        </ol>

        <h2 className="landing-details__heading">How to read the graveyard</h2>
        <ul className="landing-legend">
          <li className="landing-legend__item">
            <TombIcon />
            <p>
              <strong>Tombstone size</strong> How much you spent in that group. Bigger stone, bigger
              spend.
            </p>
          </li>
          <li className="landing-legend__item">
            <GhostIcon />
            <p>
              <strong>Ghost</strong> A charge with the same name and amount for 3 months or more.
            </p>
          </li>
          <li className="landing-legend__item">
            <FogIcon />
            <p>
              <strong>Fog</strong> How much of your monthly budget is used. Thicker fog, less left.
            </p>
          </li>
          <li className="landing-legend__item">
            <CandleIcon />
            <p>
              <strong>Soul Score</strong> From 0 to 100: how free you are from charges that keep
              coming back. Banish ghosts to raise it.
            </p>
          </li>
        </ul>

        <div className="landing-pledge">
          <h2 className="landing-details__heading">Your secrets stay buried</h2>
          <p>
            Everything happens inside this browser tab. There is no account, no server and no
            tracking, and your transactions are never sent anywhere. Close the tab and the ghosts go
            with it.
          </p>
        </div>
      </div>
    </section>
  );
}
