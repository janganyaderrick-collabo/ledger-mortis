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
import './DeathCertificate.css';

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

// Req 15.7: --blood-text for red text. The button look lives in DeathCertificate.css.
const ERROR_STYLE: CSSProperties = { margin: 0, color: 'var(--blood-text)', fontWeight: 700 };

export interface DeathCertificateProps {
  readonly state: AppState;
}

// Req 14.1, 14.2, 14.11: the download button, shown once at least one Ghost is banished, and
// the alert when the PNG could not be made.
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
    <div className="death-certificate">
      <p className="death-certificate__note">
        The exorcism is written down. The certificate shows only counts, ranges and your Soul Score,
        never an amount or a name.
      </p>
      <button type="button" className="death-certificate__button" onClick={download}>
        {CERTIFICATE_BUTTON_LABEL}
      </button>
      {failed ? (
        <p role="alert" style={ERROR_STYLE}>
          {CERTIFICATE_ERROR_TEXT}
        </p>
      ) : null}
    </div>
  );
}
