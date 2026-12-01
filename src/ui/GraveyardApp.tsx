import type { ReactElement } from 'react';
import { LandingScreen } from './LandingScreen';
import { LandingDetails } from './landing/LandingDetails';
import { RealmPage } from './RealmPage';
import { AppStateProvider, useAppState } from './state/AppStateProvider';
import { goTo, usePage } from './page-route';

// Two pages: the gate (the landing page with one entrance button) and the realm of expenditure,
// where the Summon, Seance and Exorcism flow runs. The app state survives a trip to the gate.
function Pages(): ReactElement {
  const { state, dispatch } = useAppState();
  const page = usePage();
  if (page === 'realm') {
    return (
      <RealmPage
        state={state}
        dispatch={dispatch}
        onLeave={() => {
          goTo('gate');
        }}
      />
    );
  }
  return (
    <>
      <LandingScreen
        onEnter={() => {
          goTo('realm');
        }}
      />
      <LandingDetails />
    </>
  );
}

export function GraveyardApp(): ReactElement {
  return (
    <AppStateProvider>
      <Pages />
    </AppStateProvider>
  );
}
