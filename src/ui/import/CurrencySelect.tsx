import { useId } from 'react';
import type { CSSProperties, ReactElement } from 'react';

export interface CurrencySelectProps {
  readonly currencies: readonly string[];
  readonly selected: string;
  readonly onChange: (currency: string) => void;
}

const FIELD_STYLE: CSSProperties = { display: 'flex', flexDirection: 'column', gap: '0.25rem' };

const SELECT_STYLE: CSSProperties = {
  minHeight: '44px',
  padding: '0.5rem 0.75rem',
  font: 'inherit',
  backgroundColor: 'var(--surface-bg)',
  color: 'var(--surface-text)',
  border: '2px solid var(--surface-text)',
  borderRadius: '0.5rem',
};

// Req 9.11, 15.9: shown only when several currencies have Outflows, with a visible label.
export function CurrencySelect({
  currencies,
  selected,
  onChange,
}: CurrencySelectProps): ReactElement | null {
  const selectId = useId();
  if (currencies.length < 2) return null;
  return (
    <div style={FIELD_STYLE}>
      <label htmlFor={selectId}>Currency</label>
      <select
        id={selectId}
        value={selected}
        style={SELECT_STYLE}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      >
        {currencies.map((code) => (
          <option key={code} value={code}>
            {code}
          </option>
        ))}
      </select>
    </div>
  );
}
