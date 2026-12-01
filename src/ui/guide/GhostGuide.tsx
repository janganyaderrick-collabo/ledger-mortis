import type { CSSProperties, ReactElement } from 'react';
import type { GuideState } from '../state/app-state';
import { guideLine } from './guide-text';

export interface GhostGuideProps {
  readonly guideState: GuideState;
  readonly ghostCount: number;
  readonly lightsOn?: boolean;
}

// Req 15.8: in Lights-On mode only --surface-bg and --surface-text are used.
const LIGHTS_ON_STYLE: CSSProperties = {
  backgroundColor: 'var(--surface-bg)',
  color: 'var(--surface-text)',
};

const DARK_STYLE: CSSProperties = {
  backgroundColor: 'var(--fog)',
  color: 'var(--bone)',
};

const ROW_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '0.75rem',
  padding: '0.75rem 1rem',
  borderRadius: '0.5rem',
};

// Req 11.12: the icon is decoration only, the text line carries the meaning.
function GhostIcon(): ReactElement {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="32"
      height="32"
      viewBox="0 0 32 32"
      style={{ flex: 'none' }}
    >
      <path
        d="M6 28V14a10 10 0 0 1 20 0v14l-3.4-3-3.3 3-3.3-3-3.3 3-3.3-3z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="14" r="2" fill="var(--surface-bg)" />
      <circle cx="20" cy="14" r="2" fill="var(--surface-bg)" />
    </svg>
  );
}

// Req 11.1: exactly one line, in a live region with role="status".
export function GhostGuide({
  guideState,
  ghostCount,
  lightsOn = false,
}: GhostGuideProps): ReactElement {
  const style: CSSProperties = { ...ROW_STYLE, ...(lightsOn ? LIGHTS_ON_STYLE : DARK_STYLE) };
  return (
    <div style={style}>
      <GhostIcon />
      <p role="status" style={{ margin: 0 }}>
        {guideLine(guideState, ghostCount)}
      </p>
    </div>
  );
}
