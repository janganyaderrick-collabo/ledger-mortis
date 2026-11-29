import { useId } from 'react';
import type { CSSProperties, ReactElement } from 'react';

export interface BudgetInputProps {
  readonly currency: string;
  readonly text: string;
  readonly hasError: boolean;
  readonly onChange: (text: string) => void;
  readonly lightsOn?: boolean;
}

// Req 10.12: the exact message, with the next action in it.
export const BUDGET_ERROR_TEXT =
  'That budget is not a positive amount. Type a number like 500 or 500.00.';

const FIELD_STYLE: CSSProperties = { display: 'flex', flexDirection: 'column', gap: '0.25rem' };

const INPUT_STYLE: CSSProperties = {
  minHeight: '44px',
  padding: '0.5rem 0.75rem',
  font: 'inherit',
  backgroundColor: 'var(--surface-bg)',
  color: 'var(--surface-text)',
  border: '2px solid var(--surface-text)',
  borderRadius: '0.5rem',
};

// Req 15.7: --blood-text for red text of normal size. Req 13.9: Lights-On uses the surface pair
// only, and the message text still names the problem, so colour is never the only carrier.
const ERROR_STYLE: CSSProperties = { margin: 0, color: 'var(--blood-text)', fontWeight: 700 };
const ERROR_LIGHTS_ON_STYLE: CSSProperties = { ...ERROR_STYLE, color: 'var(--surface-text)' };

// Req 10.11, 10.12, 15.9: a real label, the budget text, and a role="alert" message.
export function BudgetInput({
  currency,
  text,
  hasError,
  onChange,
  lightsOn = false,
}: BudgetInputProps): ReactElement {
  const inputId = useId();
  const errorId = useId();
  return (
    <div style={FIELD_STYLE}>
      <label htmlFor={inputId}>{`Monthly budget (${currency})`}</label>
      <input
        id={inputId}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={text}
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
        style={INPUT_STYLE}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
      {hasError ? (
        <p id={errorId} role="alert" style={lightsOn ? ERROR_LIGHTS_ON_STYLE : ERROR_STYLE}>
          {BUDGET_ERROR_TEXT}
        </p>
      ) : null}
    </div>
  );
}
