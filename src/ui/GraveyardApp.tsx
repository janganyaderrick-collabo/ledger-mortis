import type { MouseEvent, ReactElement } from 'react';
import { LandingScreen } from './LandingScreen';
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
  const inGraveyard = state.stage === 'seance' || state.stage === 'exorcism';
  return (
    <>
      <div
        onClick={(event) => {
          if (isToggleClick(event)) dispatch({ type: 'toggle-lights-on' });
        }}
      >
        <LandingScreen />
      </div>
      <ImportScreen state={state} dispatch={dispatch} />
      {inGraveyard ? <GraveyardView state={state} dispatch={dispatch} /> : null}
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
