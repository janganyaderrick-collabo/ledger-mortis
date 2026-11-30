import type { ReactElement } from 'react';
import type { GhostDepth } from '../atmosphere/ghost-depth';
import { socketPulseSeconds, swaySeconds } from '../atmosphere/ghost-variant';
import type { GhostVariant } from '../atmosphere/ghost-variant';
import { urlOf } from '../atmosphere/GhostDefs';
import type { GhostIds } from '../atmosphere/GhostDefs';
import { GhostFigure, cssVars } from '../atmosphere/GhostFigure';
import type { RoamPlan } from './roam-plan';
import './RoamingGhost.css';
import './FadeInGhost.css';

// Where one unbanished Ghost is drawn and how it moves. GraveyardView builds one per Ghost.
export interface GhostPlacement {
  readonly id: string;
  // The Module 2 accessible name of the Ghost group.
  readonly label: string;
  // The home of the Ghost: the middle of its slot and the top of the figure, in Scene units.
  readonly x: number;
  readonly y: number;
  readonly scalePercent: number;
  readonly variant: GhostVariant;
  readonly depth: GhostDepth;
  // Req 5.10: only the first 8 Ghosts roam; the others keep the bob and the Socket_Glow.
  readonly roams: boolean;
  // Req 5.17, 4.17: 2 Echo_Trails for the first Ghosts that the Effect_Tier allows, else 0.
  readonly echoes: number;
  readonly plan: RoamPlan;
  // Req 5.6: the signed roam distance, positive to the right.
  readonly distance: number;
}

// Req 5.17: the second and third copy of a Ghost, 0.6 and 1.2 seconds behind (see RoamingGhost.css).
const ECHO_LEVELS = [1, 2] as const;

// The roam wrapper moves up a little at the far side, as if the Ghost rises while it crosses.
const ROAM_LIFT = -12;
// The figure is about 55 units tall, so its middle is about here.
const POCKET_Y = 28;

export interface RoamingGhostProps {
  readonly placement: GhostPlacement;
  readonly ids: GhostIds;
  // Req 11.4: under Reduced_Motion the Ghost is drawn still, with no echo and no data-motion.
  readonly reducedMotion: boolean;
  // Req 6.6: true while a Ghost that was brought back fades in.
  readonly fadeIn: boolean;
  readonly onFadeEnd: (id: string) => void;
}

// Req 5.1, 5.2, 5.4, 5.9, 5.10, 5.17, 5.19: one Ghost group with its Module 2 role and name. Inside it
// are the Echo_Trails, then one roam wrapper (with the Ghost_Pocket) around the bob group of
// Module 2, around the figure with its own sway. The bob and the roam stay separate groups.
export function RoamingGhost({
  placement,
  ids,
  reducedMotion,
  fadeIn,
  onFadeEnd,
}: RoamingGhostProps): ReactElement {
  const { plan } = placement;
  const roamVars = cssVars({
    '--roam-period': `${String(plan.periodSeconds)}s`,
    '--roam-delay': `${String(plan.delaySeconds)}s`,
    '--roam-distance': `${String(placement.distance)}px`,
    '--roam-lift': `${String(ROAM_LIFT)}px`,
  });
  const bob = (
    <g className="graveyard__ghost" data-motion={reducedMotion ? undefined : 'bob'}>
      <GhostFigure
        ids={ids}
        variant={placement.variant}
        depth={placement.depth}
        scalePercent={placement.scalePercent}
        pulseSeconds={reducedMotion ? undefined : socketPulseSeconds(placement.id)}
        swaySeconds={reducedMotion || !placement.roams ? undefined : swaySeconds(placement.id)}
      />
    </g>
  );
  return (
    <g
      transform={`translate(${String(placement.x)} ${String(placement.y)})`}
      role="img"
      aria-label={placement.label}
      className={fadeIn ? 'ghost-fade-in' : undefined}
      onAnimationEnd={
        fadeIn
          ? (event) => {
              if (event.target === event.currentTarget) onFadeEnd(placement.id);
            }
          : undefined
      }
    >
      {placement.roams && !reducedMotion
        ? ECHO_LEVELS.slice(0, placement.echoes).map((level) => (
            <g
              key={level}
              className={`ghost-roam ghost-echo--${String(level)}`}
              data-motion="echo"
              aria-hidden="true"
              style={roamVars}
            >
              <GhostFigure
                ids={ids}
                variant={placement.variant}
                depth={placement.depth}
                scalePercent={placement.scalePercent}
                echo
              />
            </g>
          ))
        : null}
      {placement.roams ? (
        <g className="ghost-roam" data-motion={reducedMotion ? undefined : 'roam'} style={roamVars}>
          <ellipse
            className="ghost-pocket"
            cx="0"
            cy={POCKET_Y}
            rx="70"
            ry="40"
            fill={urlOf(ids.pocket)}
          />
          {bob}
        </g>
      ) : (
        bob
      )}
    </g>
  );
}
