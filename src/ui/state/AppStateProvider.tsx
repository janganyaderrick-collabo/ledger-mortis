import { createContext, useContext, useEffect, useReducer } from 'react';
import type { Dispatch, ReactElement, ReactNode } from 'react';
import { nextTheme } from '../theme';
import type { Theme } from '../theme';
import { appStateReducer, initialState } from './app-state';
import type { Action, AppState } from './app-state';

interface AppStateContextValue {
  readonly state: AppState;
  readonly dispatch: Dispatch<Action>;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

const DEFAULT_THEME: Theme = 'dark';

export function AppStateProvider({ children }: { readonly children: ReactNode }): ReactElement {
  const [state, dispatch] = useReducer(appStateReducer, undefined, () => initialState());

  useEffect(() => {
    const theme: Theme = state.lightsOn ? nextTheme(DEFAULT_THEME) : DEFAULT_THEME;
    document.documentElement.setAttribute('data-theme', theme);
  }, [state.lightsOn]);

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
