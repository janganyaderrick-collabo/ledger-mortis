import { useState } from 'react';
import type { ReactElement } from 'react';
import type { GhostIds } from '../atmosphere/GhostDefs';
import { cssVars } from '../atmosphere/GhostFigure';
import { FigureLayer, boxStyle, viewBoxOf } from './RoamingGhost';
import type { GhostPlacement, SceneSize } from './RoamingGhost';
import { ghostBox } from './scene-geometry';
import './FadeInGhost.css';

// Req 6.5: at most 3 copies play at the same time; a fourth banish removes the oldest copy.
const MAX_DISSOLVE_COPIES = 3;

// Req 6.3: exactly 6 particles, each a circle of radius 1 to 3 that moves outward and upward.
const PARTICLES = [
  { r: 1, dx: -30, dy: -40 },
  { r: 1.5, dx: -18, dy: -56 },
  { r: 2, dx: -6, dy: -46 },
  { r: 2.5, dx: 8, dy: -52 },
  { r: 3, dx: 20, dy: -44 },
  { r: 2, dx: 32, dy: -38 },
] as const;

// The middle of the figure, where the particles start.
const PARTICLE_START_Y = 30;

export interface DissolveEntry {
  readonly key: number;
  readonly placement: GhostPlacement;
}

interface GhostChanges {
  // The Ghosts that were drawn before and are banished now.
  readonly gone: readonly GhostPlacement[];
  // The ids that were banished before and are not any more.
  readonly restored: readonly string[];
}

// Req 6.1, 6.6: what changed between two Banished_Sets, given the Ghosts drawn before the change.
function ghostChanges(
  before: ReadonlySet<string>,
  after: ReadonlySet<string>,
  drawnBefore: readonly GhostPlacement[],
): GhostChanges {
  return {
    gone: drawnBefore.filter((placement) => after.has(placement.id) && !before.has(placement.id)),
    restored: Array.from(before).filter((id) => !after.has(id)),
  };
}

export interface GhostTransitions {
  readonly copies: readonly DissolveEntry[];
  // Req 6.6: the ids of Ghosts that fade in because they were brought back.
  readonly fadingIn: ReadonlySet<string>;
  readonly endDissolve: (key: number) => void;
  readonly endFade: (id: string) => void;
}

interface Seen {
  readonly banished: ReadonlySet<string>;
  readonly signature: string;
  readonly drawn: readonly GhostPlacement[];
}

function signatureOf(drawn: readonly GhostPlacement[]): string {
  return drawn
    .map((placement) => `${placement.id}@${String(placement.x)},${String(placement.y)}`)
    .join(';');
}

// Req 6.1, 6.4, 6.5, 6.6, 6.9: remembers the Ghosts drawn before the last change, so that a Ghost
// that was just banished can leave a Dissolve_Copy where it stood, and one that was brought back
// fades in. It reads the Banished_Set only and never changes it, so the reducer is untouched.
// Under Reduced_Motion nothing is kept: the Ghost simply disappears and appears.
export function useGhostTransitions(
  drawn: readonly GhostPlacement[],
  banished: ReadonlySet<string>,
  reducedMotion: boolean,
): GhostTransitions {
  const signature = signatureOf(drawn);
  const [seen, setSeen] = useState<Seen>({ banished, signature, drawn });
  const [copies, setCopies] = useState<readonly DissolveEntry[]>([]);
  const [fadingIn, setFadingIn] = useState<ReadonlySet<string>>(new Set<string>());
  const [issued, setIssued] = useState(0);

  // Adjusting state while rendering is the React way to react to a prop change without an effect.
  if (seen.banished !== banished || seen.signature !== signature) {
    setSeen({ banished, signature, drawn });
    if (seen.banished !== banished && !reducedMotion) {
      const { gone, restored } = ghostChanges(seen.banished, banished, seen.drawn);
      if (gone.length > 0) {
        const added = gone.map((placement, index) => ({ key: issued + index, placement }));
        setCopies([...copies, ...added].slice(-MAX_DISSOLVE_COPIES));
        setIssued(issued + gone.length);
      }
      setFadingIn(
        new Set([...Array.from(fadingIn).filter((id) => !banished.has(id)), ...restored]),
      );
    }
  }

  return {
    copies,
    fadingIn,
    endDissolve: (key) => {
      setCopies((current) => current.filter((entry) => entry.key !== key));
    },
    endFade: (id) => {
      setFadingIn((current) => new Set(Array.from(current).filter((other) => other !== id)));
    },
  };
}

export interface DissolveCopyProps {
  readonly entry: DissolveEntry;
  readonly ids: GhostIds;
  readonly scene: SceneSize;
  readonly onEnd: (key: number) => void;
}

// Req 6.1 to 6.4, 20.4: a decorative copy of a banished Ghost at its home position, in a layer of
// its own. The figure swirls upward and fades in one second while 6 particles rise; the copy leaves
// the stage when the animation ends (the animationend event, no timer).
export function DissolveCopy({ entry, ids, scene, onEnd }: DissolveCopyProps): ReactElement {
  const { placement } = entry;
  const box = ghostBox(placement.x, placement.y);
  return (
    <div
      className="ghost-dissolve-copy"
      aria-hidden="true"
      style={boxStyle(box, scene)}
      onAnimationEnd={(event) => {
        const fromParticle =
          event.target instanceof Element && event.target.classList.contains('ghost-particle');
        if (!fromParticle) onEnd(entry.key);
      }}
    >
      <div className="ghost-dissolve" data-motion="dissolve">
        <FigureLayer placement={placement} ids={ids} box={box} />
      </div>
      <svg className="graveyard-spirit__svg" viewBox={viewBoxOf(box)} focusable="false">
        {PARTICLES.map((particle) => (
          <circle
            key={particle.dx}
            className="ghost-particle"
            data-motion="particle"
            cx={placement.x}
            cy={placement.y + PARTICLE_START_Y}
            r={particle.r}
            style={cssVars({
              '--dx': `${String(particle.dx)}px`,
              '--dy': `${String(particle.dy)}px`,
            })}
          />
        ))}
      </svg>
    </div>
  );
}
