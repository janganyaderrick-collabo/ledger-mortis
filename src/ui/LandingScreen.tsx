import { useEffect } from 'react';
import type { ReactElement } from 'react';
import { LandingBackdrop } from './landing/LandingBackdrop';
import { SoundToggle } from './audio/SoundToggle';
import { useVoice } from './audio/voice';
import './LandingScreen.css';

export interface LandingScreenProps {
  // Opens the realm page. The entrance button appears only when the page passes this in.
  readonly onEnter?: () => void;
}

// A bat for each side of the entrance button. Decoration: the button text carries the meaning.
function BatOrnament({ flip }: { readonly flip: boolean }): ReactElement {
  return (
    <svg
      className={flip ? 'landing__enter-bat landing__enter-bat--right' : 'landing__enter-bat'}
      aria-hidden="true"
      focusable="false"
      viewBox="-32 -12 64 24"
      width="40"
      height="15"
    >
      <path d="M0 0C-4-6-10-8-14-6C-18-10-24-10-30-4C-26-4-24 0-24 2C-20-1-16 0-14 3C-10 0-5 1 0 6C5 1 10 0 14 3C16 0 20-1 24 2C24 0 26-4 30-4C24-10 18-10 14-6C10-8 4-6 0 0Z" />
    </svg>
  );
}

// The gate of the app: the haunted scene, the name and one way in.
export function LandingScreen({ onEnter }: LandingScreenProps = {}): ReactElement {
  const voice = useVoice();
  // The gate greets every visitor with the laugh (at the first tap if the browser blocks sound).
  useEffect(() => {
    voice.cue('gate');
  }, [voice]);
  return (
    <main className="landing landing--hero">
      <LandingBackdrop />
      <div className="landing__copy">
        <span className="landing__aura" aria-hidden="true" />
        <p className="landing__eyebrow">Your bank statement, haunted</p>
        <h1 className="landing__title">Ledger Mortis</h1>
        {onEnter === undefined ? null : (
          <button type="button" className="landing__enter" onClick={onEnter}>
            <BatOrnament flip={false} />
            <span className="landing__enter-text">Enter the realm of expenditure</span>
            <BatOrnament flip />
          </button>
        )}
      </div>
      <SoundToggle className="sound-toggle--corner" />
    </main>
  );
}
