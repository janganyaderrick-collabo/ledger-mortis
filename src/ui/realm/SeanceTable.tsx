import { useId } from 'react';
import type { CSSProperties, Dispatch, ReactElement } from 'react';
import { detectFormat } from '../../core/index';
import { GhostGuide } from '../guide/GhostGuide';
import { guideStateFor } from '../state/app-state';
import type { Action, AppState } from '../state/app-state';
import { formatFeedback } from '../import/format-feedback';
import { SpiritBoard } from './SpiritBoard';
import { answerFor } from './spirit-board';
import './SeanceTable.css';

// The Summon stage of the realm, as a séance: the spirit's whisper (the Ghost_Guide), the talking
// board, two brass plaques for the haunted samples, an open ledger to write transactions in, and
// a wax seal that summons. The controls keep every Module 2 name, label and role, so keyboard and
// screen reader users meet the same buttons and the same paste box in the same order.

export const BOARD_MESSAGE = 'FEED ME YOUR RECEIPTS';

// Req 9.2: the CSV sample is the largest control, so the heights stay inline and testable.
const PLAQUE_HEIGHT: CSSProperties = { minHeight: '64px' };
const SMALL_PLAQUE_HEIGHT: CSSProperties = { minHeight: '44px' };

const PLACEHOLDER = [
  'Date,Description,Amount',
  '2026-01-05,Spectral Streaming,-15.99',
  '2026-02-05,Spectral Streaming,-15.99',
].join('\n');

export interface SeanceTableProps {
  readonly state: AppState;
  readonly dispatch: Dispatch<Action>;
}

export function SeanceTable({ state, dispatch }: SeanceTableProps): ReactElement {
  const textId = useId();
  const feedback = formatFeedback(state.pastedText);
  const format = state.pastedText.trim().length === 0 ? null : detectFormat(state.pastedText);
  const issues = state.importResult?.issues ?? [];
  return (
    <section className="seance-table" aria-labelledby={`${textId}-heading`}>
      <h2 id={`${textId}-heading`} className="seance-sr-only">
        Summon
      </h2>

      <div className="seance-whisper">
        <GhostGuide guideState={guideStateFor(state)} ghostCount={0} />
      </div>

      <div className="seance-cloth">
        <SpiritBoard message={BOARD_MESSAGE} answer={answerFor(format)} />
      </div>

      <div className="seance-offerings">
        <button
          type="button"
          className="seance-plaque seance-plaque--primary"
          style={PLAQUE_HEIGHT}
          onClick={() => {
            dispatch({ type: 'load-sample', sample: 'csv' });
          }}
        >
          Try with haunted sample data (CSV)
        </button>
        <button
          type="button"
          className="seance-plaque"
          style={SMALL_PLAQUE_HEIGHT}
          onClick={() => {
            dispatch({ type: 'load-sample', sample: 'mobile-money-sms' });
          }}
        >
          Try with haunted sample data (Mobile-money SMS)
        </button>
      </div>

      <div className="seance-ledger">
        <div className="seance-ledger__page seance-ledger__page--left">
          <label htmlFor={textId} className="seance-ledger__title">
            Paste your transactions here
          </label>
          <p id={`${textId}-hint`} className="seance-ledger__hint">
            A bank CSV with Date, Description and Amount columns, or mobile-money SMS messages, one
            per line. It never leaves this page.
          </p>
          <p className="seance-ledger__hint">
            The board answers YES when it can read your ledger, and NO when it cannot.
          </p>
          <p aria-live="polite" className="seance-ledger__feedback">
            {feedback}
          </p>
        </div>
        <div className="seance-ledger__page seance-ledger__page--right">
          <textarea
            id={textId}
            className="seance-ledger__ink"
            value={state.pastedText}
            placeholder={PLACEHOLDER}
            aria-describedby={`${textId}-hint`}
            spellCheck={false}
            onChange={(event) => {
              dispatch({ type: 'set-text', text: event.target.value });
            }}
          />
        </div>
      </div>

      <div className="seance-seal-row">
        <button
          type="button"
          className="seance-seal"
          onClick={() => {
            dispatch({ type: 'summon', text: state.pastedText });
          }}
        >
          Summon
        </button>
      </div>

      {issues.length > 0 ? (
        <div className="seance-scrap">
          <h3 className="seance-scrap__title">Lines I could not read</h3>
          <ul className="seance-scrap__list">
            {issues.map((issue, index) => (
              <li key={`${String(index)}-${String(issue.line)}`} className="seance-scrap__item">
                {`Line ${String(issue.line)}: ${issue.message}`}
                {issue.excerpt.length > 0 ? <code>{` ${issue.excerpt}`}</code> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
