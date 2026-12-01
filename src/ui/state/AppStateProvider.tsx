import { createContext, useContext, useReducer } from 'react';
import type { Dispatch, ReactElement, ReactNode } from 'react';
import { appStateReducer, initialState } from './app-state';
import type { Action, AppState } from './app-state';

interface AppStateContextValue {
  readonly state: AppState;
  readonly dispatch: Dispatch<Action>;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { readonly children: ReactNode }): ReactElement {
  const [state, dispatch] = useReducer(appStateReducer, undefined, () => initialState());

  return (
    <AppStateContext.Provider value={{ state, dispatch }}>{children}</AppStateContext.Provider>
  );
}

export function useAppState(): AppStateContextValue {
  const value = useContext(AppStateContext);
  if (value === null) {
    throw new Error('useAppState must be used inside AppStateProvider');
  }
  return value;
}
