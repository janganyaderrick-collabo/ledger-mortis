import { useId } from 'react';
import type { CSSProperties, Dispatch, ReactElement } from 'react';
import { detectFormat } from '../../core/index';
import { GhostGuide } from '../guide/GhostGuide';
import { guideStateFor } from '../state/app-state';
import type { Action, AppState } from '../state/app-state';
import './ImportScreen.css';

export interface ImportScreenProps {
  readonly state: AppState;
  readonly dispatch: Dispatch<Action>;
}

// Req 15.4: no style removes the outline, the global :focus-visible rule stays in force.
// Colours live in ImportScreen.css: the base rules use only the surface pair (Req 13.9, the
// Lights-On look), and the moonlit look is added for every other theme.
// Req 9.2: the CSV sample button is the largest button, so the heights stay inline and testable.
const BUTTON_HEIGHT: CSSProperties = { minHeight: '44px' };
const SAMPLE_BUTTON_HEIGHT: CSSProperties = { minHeight: '64px' };

// A short fictional example, shown only while the box is empty.
const PLACEHOLDER = [
  'Date,Description,Amount',
  '2026-01-05,Spectral Streaming,-15.99',
  '2026-02-05,Spectral Streaming,-15.99',
].join('\n');

// Req 9.4, 9.5: format feedback only for text that is not only whitespace.
function formatFeedback(text: string): string | null {
  if (text.trim().length === 0) return null;
  switch (detectFormat(text)) {
    case 'csv':
      return 'Detected format: CSV';
    case 'mobile-money-sms':
      return 'Detected format: Mobile-money SMS';
    case 'unknown':
      return 'Format not recognised';
  }
}

export function ImportScreen({ state, dispatch }: ImportScreenProps): ReactElement {
  const textId = useId();
  const feedback = formatFeedback(state.pastedText);
  const issues = state.importResult?.issues ?? [];
  const view = state.views.find((candidate) => candidate.currency === state.selectedCurrency);
  const ghostCount = view === undefined ? 0 : view.ghosts.length;
  const summoning = state.stage === 'summon';
  return (
    <section
      aria-labelledby={`${textId}-heading`}
      className={summoning ? 'import' : 'import import--done'}
    >
      <h2 id={`${textId}-heading`} className="import__title">
        {summoning ? 'Summon' : 'Your import'}
      </h2>
      <div className="import__guide">
        <GhostGuide
          guideState={guideStateFor(state)}
          ghostCount={ghostCount}
          lightsOn={state.lightsOn}
        />
      </div>
      {summoning ? (
        <>
          <div className="import__samples">
            <button
              type="button"
              className="import__btn import__btn--primary"
              style={SAMPLE_BUTTON_HEIGHT}
              onClick={() => {
                dispatch({ type: 'load-sample', sample: 'csv' });
              }}
            >
              Try with haunted sample data (CSV)
            </button>
            <button
              type="button"
              className="import__btn import__btn--quiet"
              style={BUTTON_HEIGHT}
              onClick={() => {
                dispatch({ type: 'load-sample', sample: 'mobile-money-sms' });
              }}
            >
              Try with haunted sample data (Mobile-money SMS)
            </button>
          </div>
          <p className="import__divider">or paste your own</p>
          <label htmlFor={textId} className="import__label">
            Paste your transactions here
          </label>
          <textarea
            id={textId}
            className="import__textarea"
            value={state.pastedText}
            placeholder={PLACEHOLDER}
            aria-describedby={`${textId}-hint`}
            spellCheck={false}
            onChange={(event) => {
              dispatch({ type: 'set-text', text: event.target.value });
            }}
          />
          <p id={`${textId}-hint`} className="import__hint">
            A bank CSV with Date, Description and Amount columns, or mobile-money SMS messages, one
            per line. It never leaves this page.
          </p>
          <div className="import__footer">
            <p aria-live="polite" className="import__feedback">
              {feedback}
            </p>
            <button
              type="button"
              className="import__btn import__btn--summon"
              style={BUTTON_HEIGHT}
              onClick={() => {
                dispatch({ type: 'summon', text: state.pastedText });
              }}
            >
              Summon
            </button>
          </div>
        </>
      ) : (
        <button
          type="button"
          className="import__btn import__btn--quiet import__btn--start-over"
          style={BUTTON_HEIGHT}
          onClick={() => {
            dispatch({ type: 'start-over' });
          }}
        >
          Start over
        </button>
      )}
      {issues.length > 0 ? (
        <div className="import__issues">
          <h3 className="import__issues-title">Lines I could not read</h3>
          <ul className="import__issue-list">
            {issues.map((issue, index) => (
              <li key={`${String(index)}-${String(issue.line)}`} className="import__issue">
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
