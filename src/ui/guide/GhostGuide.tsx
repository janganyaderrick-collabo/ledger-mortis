import { useId } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import { GhostDefs, ghostIds } from '../atmosphere/GhostDefs';
import { GhostFigure } from '../atmosphere/GhostFigure';
import { useReducedMotion } from '../atmosphere/use-reduced-motion';
import type { GuideState } from '../state/app-state';
import { guideLine } from './guide-text';
import './GhostGuide.css';

export interface GhostGuideProps {
  readonly guideState: GuideState;
  readonly ghostCount: number;
}

// Req 7.7: bone on fog.
const COLOUR_STYLE: CSSProperties = {
  backgroundColor: 'var(--fog)',
  color: 'var(--bone)',
};

// The Socket_Glow of the guide pulses slowly, once every 6 seconds.
const GUIDE_PULSE_SECONDS = 6;

// Req 7.1 to 7.5, 11.12, 21.4: the guide is the same film-style ghost as the graveyard (the
// "spectre" with raised arms, a hollow face and glowing sockets), 96 by 96 pixels (72 on a phone),
// floating slowly. It is one svg with its own gradients, hidden from assistive technology; the
// line of text beside it carries the meaning.
function GuideFigure(): ReactElement {
  const ids = ghostIds(`guide${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`);
  const reducedMotion = useReducedMotion();
  return (
    <svg
      className="ghost-guide__figure"
      aria-hidden="true"
      focusable="false"
      viewBox="-26 -6 52 84"
      data-motion={reducedMotion ? undefined : 'float'}
    >
      <GhostDefs ids={ids} displace={false} />
      <GhostFigure
        ids={ids}
        variant="spectre"
        depth="near"
        scalePercent={100}
        pulseSeconds={reducedMotion ? undefined : GUIDE_PULSE_SECONDS}
      />
    </svg>
  );
}

// Req 11.1: exactly one line, in a live region with role="status".
export function GhostGuide({ guideState, ghostCount }: GhostGuideProps): ReactElement {
  return (
    <div className="ghost-guide" style={COLOUR_STYLE}>
      <GuideFigure />
      <p role="status" className="ghost-guide__line">
        {guideLine(guideState, ghostCount)}
      </p>
    </div>
  );
}
