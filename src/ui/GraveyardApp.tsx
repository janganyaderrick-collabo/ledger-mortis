import { useEffect, useRef } from 'react';
import type { MouseEvent, ReactElement } from 'react';
import { LandingScreen } from './LandingScreen';
import { LandingDetails } from './landing/LandingDetails';
import { AppStateProvider, useAppState } from './state/AppStateProvider';
import { ImportScreen } from './import/ImportScreen';
import { GraveyardView } from './graveyard/GraveyardView';
import { DeathCertificate } from './exorcism/DeathCertificate';

// Req 8.15: LandingScreen keeps its own toggle button unchanged. A click on that button also
// reaches the reducer, so the Lights-On flag, the data-theme attribute and the table follow it.
function isToggleClick(event: MouseEvent<HTMLDivElement>): boolean {
  const target = event.target;
  return target instanceof Element && target.closest('.lights-on-toggle') !== null;
}

function Flow(): ReactElement {
  const { state, dispatch } = useAppState();
  const summonRef = useRef<HTMLDivElement>(null);
  const summoning = state.stage === 'summon';
  const inGraveyard = state.stage === 'seance' || state.stage === 'exorcism';

  // When the graveyard appears the hero shrinks, so start the reader at the top of the page.
  useEffect(() => {
    if (inGraveyard) document.documentElement.scrollTop = 0;
  }, [inGraveyard]);

  return (
    <>
      <div
        onClick={(event) => {
          if (isToggleClick(event)) dispatch({ type: 'toggle-lights-on' });
        }}
      >
        <LandingScreen
          compact={!summoning}
          onTrySample={() => {
            dispatch({ type: 'load-sample', sample: 'csv' });
          }}
          onPasteOwn={() => {
            summonRef.current?.querySelector('textarea')?.focus();
          }}
        />
      </div>
      <div ref={summonRef} className={summoning ? 'landing-summon' : undefined}>
        <ImportScreen state={state} dispatch={dispatch} />
      </div>
      {summoning ? <LandingDetails /> : null}
      {inGraveyard ? (
        <div className="stage-enter">
          <GraveyardView state={state} dispatch={dispatch} />
        </div>
      ) : null}
      {inGraveyard ? <DeathCertificate state={state} /> : null}
    </>
  );
}

// Req 8.15, 9.3, 13.1: the whole Summon, Seance and Exorcism flow in one page.
export function GraveyardApp(): ReactElement {
  return (
    <AppStateProvider>
      <Flow />
    </AppStateProvider>
  );
}
