import { useState, useEffect } from 'react';
import type { ReactElement } from 'react';
import { nextTheme, isLightsOn } from './theme';
import type { Theme } from './theme';
import { LandingBackdrop } from './landing/LandingBackdrop';
import './LandingScreen.css';

export interface LandingScreenProps {
  // True once the graveyard is showing: the hero shrinks to a slim header with the same toggle.
  readonly compact?: boolean;
  // The hero buttons appear only when the page passes these in.
  readonly onTrySample?: () => void;
  readonly onPasteOwn?: () => void;
}

// A small friendly ghost next to the whisper line. Decoration: the text carries the meaning.
function WhisperGhost(): ReactElement {
  return (
    <svg
      className="landing__whisper-ghost"
      aria-hidden="true"
      focusable="false"
      width="28"
      height="28"
      viewBox="0 0 32 32"
    >
      <path
        d="M6 28V14a10 10 0 0 1 20 0v14l-3.4-3-3.3 3-3.3-3-3.3 3-3.3-3z"
        fill="currentColor"
        stroke="currentColor"
        strokeLinejoin="round"
      />
      <circle className="landing__whisper-eye" cx="12" cy="14" r="2" />
      <circle className="landing__whisper-eye" cx="20" cy="14" r="2" />
    </svg>
  );
}

export function LandingScreen({
  compact = false,
  onTrySample,
  onPasteOwn,
}: LandingScreenProps = {}): ReactElement {
  const [theme, setTheme] = useState<Theme>('dark');
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);
  const lightsOn = isLightsOn(theme);
  const hero = !compact;
  return (
    <main className={hero ? 'landing landing--hero' : 'landing landing--compact'}>
      {hero && !lightsOn ? <LandingBackdrop /> : null}
      <header className="landing__bar">
        <p className="landing__badge">
          <span className="landing__badge-mark">Open after dark</span>
          <span className="landing__badge-text">Where your spending comes back to haunt you</span>
        </p>
        <button
          type="button"
          className="lights-on-toggle"
          aria-pressed={lightsOn}
          onClick={() => setTheme((t) => nextTheme(t))}
        >
          Lights-On mode
          <span className="lights-on-toggle__state" aria-hidden="true">
            {lightsOn ? 'On' : 'Off'}
          </span>
        </button>
      </header>
      <div className="landing__copy">
        {hero ? <p className="landing__eyebrow">Your bank statement, haunted</p> : null}
        <h1 className="landing__title">Ledger Mortis</h1>
        <p className="landing__tagline">
          Paste your transactions. Summon the ghosts of your money.
        </p>
        {hero ? (
          <>
            <p className="landing__banish">Banish the ones haunting you.</p>
            {onTrySample === undefined ? null : (
              <div className="landing__actions">
                <button type="button" className="landing__cta" onClick={onTrySample}>
                  Try with haunted sample data
                </button>
                {onPasteOwn === undefined ? null : (
                  <button
                    type="button"
                    className="landing__cta landing__cta--quiet"
                    onClick={onPasteOwn}
                  >
                    Paste my own transactions
                  </button>
                )}
              </div>
            )}
            {onTrySample === undefined ? null : (
              <p className="landing__whisper">
                <WhisperGhost />
                <span>
                  Psst. Tap Try with haunted sample data and I will raise a graveyard of made-up
                  money.
                </span>
              </p>
            )}
            <ul className="landing__promises">
              <li>No login, no setup</li>
              <li>Nothing leaves your browser</li>
              <li>Same data, plain, in Lights-On mode</li>
            </ul>
          </>
        ) : null}
      </div>
    </main>
  );
}
