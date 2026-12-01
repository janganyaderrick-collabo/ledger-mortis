import type { ReactElement } from 'react';
import type { GhostDepth } from '../atmosphere/ghost-depth';
import { swaySeconds } from '../atmosphere/ghost-variant';
import type { GhostVariant } from '../atmosphere/ghost-variant';
import { urlOf } from '../atmosphere/GhostDefs';
import type { GhostIds } from '../atmosphere/GhostDefs';
import { GhostFigure, cssVars } from '../atmosphere/GhostFigure';
import type { RoamPlan } from './roam-plan';
import { ghostBox, layerPercent, percentBox } from './scene-geometry';
import type { SceneBox } from './scene-geometry';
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
  // Req 5.10: only the first 8 Ghosts roam; the others keep the bob and stay home.
  readonly roams: boolean;
  // Req 5.17, 4.17: 2 Echo_Trails for the first Ghosts that the Effect_Tier allows, else 0.
  readonly echoes: number;
  readonly plan: RoamPlan;
  // Req 5.6: the signed roam distance in Scene units, positive to the right.
  readonly distance: number;
  // Req 20.5: seconds after the graveyard appears before this Ghost rises from its grave.
  readonly riseDelay: number;
}

// Req 5.17: the second and third copy of a Ghost, 0.6 and 1.2 seconds behind (see RoamingGhost.css).
const ECHO_LEVELS = [1, 2] as const;

// The roam wrapper moves up a little at the far side, as if the Ghost rises while it crosses.
const ROAM_LIFT = -12;
// The figure is about 55 units tall, so its middle is about here.
const POCKET_Y = 28;

export interface SceneSize {
  readonly width: number;
  readonly height: number;
}

// Req 20.2: a layer placed over its box of the Scene, in percent of the stage.
export function boxStyle(box: SceneBox, scene: SceneSize): Record<string, string> {
  const place = percentBox(box, scene.width, scene.height);
  return {
    left: `${String(place.left)}%`,
    top: `${String(place.top)}%`,
    width: `${String(place.width)}%`,
    height: `${String(place.height)}%`,
  };
}

export function viewBoxOf(box: SceneBox): string {
  return `${String(box.x)} ${String(box.y)} ${String(box.width)} ${String(box.height)}`;
}

interface FigureLayerProps {
  readonly placement: GhostPlacement;
  readonly ids: GhostIds;
  readonly box: SceneBox;
  readonly echo?: boolean;
  readonly pocket?: boolean;
}

// The still drawing of one Ghost in a small svg of its own box. It never animates inside, so the
// browser paints it once; the wrappers around it move it.
export function FigureLayer({
  placement,
  ids,
  box,
  echo = false,
  pocket = false,
}: FigureLayerProps): ReactElement {
  return (
    <svg
      className="graveyard-spirit__svg"
      viewBox={viewBoxOf(box)}
      focusable="false"
      aria-hidden="true"
    >
      {pocket ? (
        <ellipse
          className="ghost-pocket"
          cx={placement.x}
          cy={placement.y + POCKET_Y}
          rx="70"
          ry="40"
          fill={urlOf(ids.pocket)}
        />
      ) : null}
      <g transform={`translate(${String(placement.x)} ${String(placement.y)})`}>
        <GhostFigure
          ids={ids}
          variant={placement.variant}
          depth={placement.depth}
          scalePercent={placement.scalePercent}
          echo={echo}
        />
      </g>
    </svg>
  );
}

export interface RoamingGhostProps {
  readonly placement: GhostPlacement;
  readonly ids: GhostIds;
  readonly scene: SceneSize;
  // Req 11.4: under Reduced_Motion the Ghost is drawn still, with no echo and no data-motion.
  readonly reducedMotion: boolean;
  // Req 6.6: true while a Ghost that was brought back fades in.
  readonly fadeIn: boolean;
  readonly onFadeEnd: (id: string) => void;
}

// Req 5.1, 5.4, 5.9, 5.10, 5.17, 5.19, 20.2, 20.4, 20.5: one Ghost layer with its Module 2 role and
// name. Inside it: the rise from the grave (once), the Echo_Trails, then the roam wrapper (with the
// Ghost_Pocket) around the Module 2 bob, around the sway. Every wrapper is an HTML element that
// moves by transform only, so a roaming Ghost never repaints the Scene.
export function RoamingGhost({
  placement,
  ids,
  scene,
  reducedMotion,
  fadeIn,
  onFadeEnd,
}: RoamingGhostProps): ReactElement {
  const { plan } = placement;
  const box = ghostBox(placement.x, placement.y);
  const roamVars = cssVars({
    '--roam-period': `${String(plan.periodSeconds)}s`,
    '--roam-delay': `${String(plan.delaySeconds)}s`,
    '--roam-distance': `${String(layerPercent(placement.distance, box.width))}%`,
    '--roam-lift': `${String(layerPercent(ROAM_LIFT, box.height))}%`,
  });
  const sways = placement.roams && !reducedMotion;
  const bob = (
    <div className="graveyard__ghost" data-motion={reducedMotion ? undefined : 'bob'}>
      <div
        className={sways ? 'ghost-sway' : undefined}
        data-motion={sways ? 'sway' : undefined}
        style={sways ? cssVars({ '--sway-period': `${String(swaySeconds(placement.id))}s` }) : {}}
      >
        <FigureLayer placement={placement} ids={ids} box={box} pocket={placement.roams} />
      </div>
    </div>
  );
  const classes = ['graveyard-spirit', `graveyard-spirit--${placement.depth}`];
  if (fadeIn) classes.push('ghost-fade-in');
  return (
    <div
      className={classes.join(' ')}
      role="img"
      aria-label={placement.label}
      style={boxStyle(box, scene)}
      onAnimationEnd={
        fadeIn
          ? (event) => {
              if (event.target === event.currentTarget) onFadeEnd(placement.id);
            }
          : undefined
      }
    >
      <div
        className={reducedMotion ? 'graveyard-spirit__rise' : 'graveyard-spirit__rise ghost-rise'}
        data-motion={reducedMotion ? undefined : 'rise'}
        style={cssVars({ '--rise-delay': `${String(placement.riseDelay)}s` })}
      >
        {placement.roams && !reducedMotion
          ? ECHO_LEVELS.slice(0, placement.echoes).map((level) => (
              <div
                key={level}
                className={`ghost-roam ghost-echo--${String(level)}`}
                data-motion="echo"
                aria-hidden="true"
                style={roamVars}
              >
                <FigureLayer placement={placement} ids={ids} box={box} echo />
              </div>
            ))
          : null}
        {placement.roams ? (
          <div
            className="ghost-roam"
            data-motion={reducedMotion ? undefined : 'roam'}
            style={roamVars}
          >
            {bob}
          </div>
        ) : (
          bob
        )}
      </div>
    </div>
  );
}
