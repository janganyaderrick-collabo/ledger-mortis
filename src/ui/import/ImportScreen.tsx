import { useId } from 'react';
import type { CSSProperties, Dispatch, ReactElement } from 'react';
import { detectFormat } from '../../core/index';
import { GhostGuide } from '../guide/GhostGuide';
import { guideStateFor } from '../state/app-state';
import type { Action, AppState } from '../state/app-state';

export interface ImportScreenProps {
  readonly state: AppState;
  readonly dispatch: Dispatch<Action>;
}

// Req 15.4: no style removes the outline, the global :focus-visible rule stays in force.
// Req 13.9: only the surface pair is used for text and background.
const SECTION_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '1rem',
  padding: '1rem',
  color: 'var(--surface-text)',
  backgroundColor: 'var(--surface-bg)',
};

const BUTTON_STYLE: CSSProperties = {
  minHeight: '44px',
  padding: '0.5rem 1.25rem',
  font: 'inherit',
  cursor: 'pointer',
  backgroundColor: 'var(--surface-bg)',
  color: 'var(--surface-text)',
  border: '2px solid var(--surface-text)',
  borderRadius: '0.5rem',
};

// Req 9.2: the CSV sample button is the largest button.
const SAMPLE_BUTTON_STYLE: CSSProperties = {
  ...BUTTON_STYLE,
  minHeight: '64px',
  padding: '1rem 2rem',
  fontSize: '1.25rem',
  fontWeight: 700,
};

const TEXTAREA_STYLE: CSSProperties = {
  minHeight: '10rem',
  padding: '0.75rem',
  font: 'inherit',
  backgroundColor: 'var(--surface-bg)',
  color: 'var(--surface-text)',
  border: '2px solid var(--surface-text)',
  borderRadius: '0.5rem',
};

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
    <section aria-labelledby={`${textId}-heading`} style={SECTION_STYLE}>
      <h2 id={`${textId}-heading`}>{summoning ? 'Summon' : 'Your import'}</h2>
      <GhostGuide
        guideState={guideStateFor(state)}
        ghostCount={ghostCount}
        lightsOn={state.lightsOn}
      />
      {summoning ? (
        <>
          <button
            type="button"
            style={SAMPLE_BUTTON_STYLE}
            onClick={() => {
              dispatch({ type: 'load-sample', sample: 'csv' });
            }}
          >
            Try with haunted sample data (CSV)
          </button>
          <button
            type="button"
            style={BUTTON_STYLE}
            onClick={() => {
              dispatch({ type: 'load-sample', sample: 'mobile-money-sms' });
            }}
          >
            Try with haunted sample data (Mobile-money SMS)
          </button>
          <label htmlFor={textId}>Paste your transactions here</label>
          <textarea
            id={textId}
            value={state.pastedText}
            style={TEXTAREA_STYLE}
            spellCheck={false}
            onChange={(event) => {
              dispatch({ type: 'set-text', text: event.target.value });
            }}
          />
          <p aria-live="polite" style={{ margin: 0 }}>
            {feedback}
          </p>
          <button
            type="button"
            style={BUTTON_STYLE}
            onClick={() => {
              dispatch({ type: 'summon', text: state.pastedText });
            }}
          >
            Summon
          </button>
        </>
      ) : (
        <button
          type="button"
          style={BUTTON_STYLE}
          onClick={() => {
            dispatch({ type: 'start-over' });
          }}
        >
          Start over
        </button>
      )}
      {issues.length > 0 ? (
        <div>
          <h3>Lines I could not read</h3>
          <ul>
            {issues.map((issue, index) => (
              <li key={`${String(index)}-${String(issue.line)}`}>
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
