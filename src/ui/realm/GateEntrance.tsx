import { useState } from 'react';
import type { AnimationEvent, ReactElement } from 'react';
import { useReducedMotion } from '../atmosphere/use-reduced-motion';
import './GateEntrance.css';

// The way into the realm: two iron gates, chained and padlocked. The lock drops, the gates swing
// open into total darkness, a match flares, and the room fades up as the candles catch. It plays
// once each time the realm opens, takes about three seconds, blocks nothing (no pointer events,
// aria-hidden, no focusable element) and is skipped entirely under reduced motion.

function GateDoor({ side }: { readonly side: 'left' | 'right' }): ReactElement {
  const bars = [60, 150, 240, 330, 420, 510, 600, 690];
  return (
    <svg
      className={`gate-entrance__door gate-entrance__door--${side}`}
      focusable="false"
      viewBox="0 0 800 900"
      preserveAspectRatio="none"
    >
      <rect className="gate-entrance__void" width="800" height="900" />
      {bars.map((x) => (
        <g key={x}>
          <rect className="gate-entrance__bar" x={x - 9} y="70" width="18" height="830" />
          <path
            className="gate-entrance__bar"
            d={`M${String(x - 16)} 80L${String(x)} 18L${String(x + 16)} 80Z`}
          />
        </g>
      ))}
      <rect className="gate-entrance__rail" x="0" y="150" width="800" height="22" />
      <rect className="gate-entrance__rail" x="0" y="520" width="800" height="22" />
      <rect className="gate-entrance__rail" x="0" y="840" width="800" height="22" />
      {/* A scroll of wrought iron between the top rails. */}
      <path
        className="gate-entrance__scroll"
        d="M120 340C120 260 220 240 250 300C270 340 230 380 200 360M680 340C680 260 580 240 550 300C530 340 570 380 600 360M300 330C340 230 460 230 500 330"
      />
    </svg>
  );
}

export function GateEntrance(): ReactElement | null {
  const reducedMotion = useReducedMotion();
  const [done, setDone] = useState(false);
  if (reducedMotion || done) return null;
  const finish = (event: AnimationEvent<HTMLDivElement>): void => {
    if (event.target === event.currentTarget) setDone(true);
  };
  return (
    <div className="gate-entrance" aria-hidden="true">
      <div className="gate-entrance__dark" onAnimationEnd={finish}>
        <span className="gate-entrance__flare" />
      </div>
      <div className="gate-entrance__doors">
        <GateDoor side="left" />
        <GateDoor side="right" />
        <svg className="gate-entrance__lock" focusable="false" viewBox="0 0 200 260">
          <path
            className="gate-entrance__chain"
            d="M-200 70C-120 110 -40 96 30 92M230 92C300 96 380 110 400 70"
          />
          <path className="gate-entrance__shackle" d="M62 120V76A38 38 0 0 1 138 76V120" />
          <rect
            className="gate-entrance__padlock"
            x="40"
            y="114"
            width="120"
            height="110"
            rx="14"
          />
          <path
            className="gate-entrance__keyhole"
            d="M100 150A14 14 0 0 1 108 176L114 204H86L92 176A14 14 0 0 1 100 150Z"
          />
        </svg>
      </div>
    </div>
  );
}
