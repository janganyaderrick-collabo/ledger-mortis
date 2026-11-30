import { useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import {
  fogLevel,
  fogLevelBucket,
  ghostShare,
  ghostShareBucket,
  soulScore,
} from '../../core/index';
import type { CurrencyView } from '../../core/index';
import { buildCertificateSvgText } from '../../core/analysis/certificate-text';
import type { CertificateCounts } from '../../core/analysis/certificate-text';
import type { AppState } from '../state/app-state';
import { downloadCertificatePng } from './certificate-export';

export const CERTIFICATE_BUTTON_LABEL = 'Download Death Certificate';

// Req 14.11: the exact message, with the next action in it.
export const CERTIFICATE_ERROR_TEXT =
  'The certificate would not rise. Tap Download Death Certificate to try again.';

export function certificateCountsFor(
  view: CurrencyView,
  banished: ReadonlySet<string>,
  budgetMinor: number,
): CertificateCounts {
  const share = ghostShare(view.ghosts, banished, view.averageMonthlyOutflow);
  return {
    tombstoneCount: view.tombstones.length,
    ghostsFoundCount: view.ghosts.length,
    ghostsBanishedCount: view.ghosts.filter((ghost) => banished.has(ghost.id)).length,
    ghostShareBucket: ghostShareBucket(share),
    fogBucket: fogLevelBucket(fogLevel(view.latestMonthTotal, budgetMinor)),
    soulScore: soulScore(share),
  };
}

// Req 15.7, 13.9: --blood-text for red text, the surface pair only in Lights-On mode.
const BUTTON_STYLE: CSSProperties = {
  minHeight: '44px',
  padding: '0.5rem 1rem',
  font: 'inherit',
  fontWeight: 700,
  cursor: 'pointer',
  backgroundColor: 'var(--surface-bg)',
  color: 'var(--surface-text)',
  border: '2px solid var(--surface-text)',
  borderRadius: '0.5rem',
};
const ERROR_STYLE: CSSProperties = { margin: 0, color: 'var(--blood-text)', fontWeight: 700 };
const ERROR_LIGHTS_ON_STYLE: CSSProperties = { ...ERROR_STYLE, color: 'var(--surface-text)' };

export interface DeathCertificateProps {
  readonly state: AppState;
}

// Req 14.1, 14.2, 14.11, 13.11: the download button, shown once at least one Ghost is banished
// (also in Lights-On mode), and the alert when the PNG could not be made.
export function DeathCertificate({ state }: DeathCertificateProps): ReactElement | null {
  const [failed, setFailed] = useState(false);
  const view = state.views.find((candidate) => candidate.currency === state.selectedCurrency);
  if (view === undefined || state.banishedSet.size === 0) return null;

  const download = (): void => {
    const svgText = buildCertificateSvgText(
      certificateCountsFor(view, state.banishedSet, state.budgetMinor),
    );
    downloadCertificatePng(svgText).then(
      () => {
        setFailed(false);
      },
      () => {
        setFailed(true);
      },
    );
  };

  return (
    <div>
      <button type="button" style={BUTTON_STYLE} onClick={download}>
        {CERTIFICATE_BUTTON_LABEL}
      </button>
      {failed ? (
        <p role="alert" style={state.lightsOn ? ERROR_LIGHTS_ON_STYLE : ERROR_STYLE}>
          {CERTIFICATE_ERROR_TEXT}
        </p>
      ) : null}
    </div>
  );
}
