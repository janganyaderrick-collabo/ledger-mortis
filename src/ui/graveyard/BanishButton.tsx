import type { Dispatch, ReactElement } from 'react';
import { formatMoney, yearlySavings } from '../../core/index';
import type { Ghost } from '../../core/index';
import type { Action } from '../state/app-state';
import './GraveyardView.css';

export interface BanishButtonProps {
  readonly ghost: Ghost;
  readonly banished: boolean;
  readonly dispatch: Dispatch<Action>;
}

// Req 12.1, 12.3, 12.7, 13.5: the one Banish or Bring back button, used by the graveyard list and
// by the Lights-On table. The button keeps its place when it changes, so focus stays on it (12.6).
export function BanishButton({ ghost, banished, dispatch }: BanishButtonProps): ReactElement {
  const currency = ghost.monthlyAmount.currency;
  const savings = `saves ${formatMoney({ minor: yearlySavings(ghost), currency })} ${currency} a year`;
  const action = banished ? 'Bring back' : 'Banish';
  return (
    <button
      type="button"
      className="graveyard__banish"
      aria-label={`${action} ${ghost.name}, ${savings}`}
      onClick={() => {
        dispatch({ type: banished ? 'bring-back' : 'banish', ghostId: ghost.id });
      }}
    >
      <span className="graveyard__banish-label">{action}</span> <span>{savings}</span>
    </button>
  );
}
