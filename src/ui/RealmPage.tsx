import { useEffect, useRef } from 'react';
import type { Dispatch, ReactElement } from 'react';
import { ImportScreen } from './import/ImportScreen';
import { GraveyardView } from './graveyard/GraveyardView';
import { DeathCertificate } from './exorcism/DeathCertificate';
import { SoundToggle } from './audio/SoundToggle';
import { useVoice } from './audio/voice';
import { RealmRoom } from './realm/RealmRoom';
import { GateEntrance } from './realm/GateEntrance';
import { SeanceTable } from './realm/SeanceTable';
import type { Action, AppState } from './state/app-state';
import './RealmPage.css';

export interface RealmPageProps {
  readonly state: AppState;
  readonly dispatch: Dispatch<Action>;
  readonly onLeave: () => void;
}

// The realm of expenditure. The visitor walks through the gates into a séance room: a talking
// board on a rotting cloth, candles on a chalk circle, eyes in the dark. The board takes the
// transactions (Summon); then the room shudders and the graveyard rises (Seance, Exorcism).
export function RealmPage({ state, dispatch, onLeave }: RealmPageProps): ReactElement {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const voice = useVoice();
  const summoning = state.stage === 'summon';
  const inGraveyard = !summoning;

  // A new page: start at the top and put the focus on its heading, so a screen reader announces it.
  useEffect(() => {
    document.documentElement.scrollTop = 0;
    titleRef.current?.focus();
    // The gates creak open and the short evil laugh comes out of the dark.
    voice.cue('enter');
  }, [voice]);

  // When the graveyard appears, start the reader at the top again, and the ghosts laugh.
  useEffect(() => {
    if (!inGraveyard) return;
    document.documentElement.scrollTop = 0;
    voice.cue('reveal');
  }, [inGraveyard, voice]);

  return (
    <div className="realm">
      <RealmRoom possessed={inGraveyard} />
      <GateEntrance />
      <header className="realm__bar">
        <button type="button" className="realm__back" onClick={onLeave}>
          Return to the gate
        </button>
        <div className="realm__bar-end">
          <SoundToggle />
          <p className="realm__brand">Ledger Mortis</p>
        </div>
      </header>
      <main className="realm__main">
        <h1 ref={titleRef} tabIndex={-1} className="realm__title">
          The Realm of Expenditure
        </h1>
        <p className="realm__lede">
          {summoning
            ? 'Feed the board your transactions. Every charge that keeps coming back will show itself as a ghost.'
            : 'The spirits have answered. Your spending lies buried here, and the ghosts are the charges that keep coming back.'}
        </p>
        {summoning ? (
          <SeanceTable state={state} dispatch={dispatch} />
        ) : (
          <div className="realm__import">
            <ImportScreen state={state} dispatch={dispatch} />
          </div>
        )}
        {inGraveyard ? (
          <div className="stage-enter">
            <GraveyardView state={state} dispatch={dispatch} />
          </div>
        ) : null}
        {inGraveyard ? <DeathCertificate state={state} /> : null}
      </main>
    </div>
  );
}
