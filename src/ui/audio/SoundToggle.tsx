import type { ReactElement } from 'react';
import { useMuted, useVoice } from './voice';
import './SoundToggle.css';

// The one sound control of the app, on both pages. The ghost voices play by default; this
// button silences them for the rest of the visit (WCAG 1.4.2: a way to stop sound that plays
// on its own for more than 3 seconds). The choice is kept in memory only.
export function SoundToggle({ className }: { readonly className?: string }): ReactElement {
  const player = useVoice();
  const muted = useMuted();
  return (
    <button
      type="button"
      className={className === undefined ? 'sound-toggle' : `sound-toggle ${className}`}
      aria-pressed={muted}
      onClick={() => {
        player.setMuted(!muted);
      }}
    >
      <svg
        className="sound-toggle__icon"
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 24 24"
        width="20"
        height="20"
      >
        <path className="sound-toggle__speaker" d="M4 9h4l5-4v14l-5-4H4z" />
        {muted ? (
          <path className="sound-toggle__line" d="M16 9l5 6M21 9l-5 6" />
        ) : (
          <path
            className="sound-toggle__line"
            d="M16 8.5a4.5 4.5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12"
          />
        )}
      </svg>
      <span className="sound-toggle__label">Mute the ghosts</span>
    </button>
  );
}
