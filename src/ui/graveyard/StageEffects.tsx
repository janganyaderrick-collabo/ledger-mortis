import { useMemo } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import { cssVars } from '../atmosphere/GhostFigure';
import { HORIZON_Y } from './Backdrop';
import { moonCentre } from './LightShafts';
import { FIREFLY_COUNT, fireflyPlan } from './calm-plan';
import { percentBox } from './scene-geometry';
import { starField } from './stars';

// The still Scene gets its small motions from stage layers placed over it: a glint over each of
// the 12 twinkling stars, a halo that breathes over the moon, and eyes that open in the dead trees
// and blink. Each one is a small HTML box that changes only opacity or transform (Req 20.3).
// All of it is decoration (aria-hidden); the Scene label and the text panel carry the meaning.

const GLINT_SIZE = 9;
const MOON_HALO = 280;

interface EyePair {
  readonly x: number;
  readonly y: number;
  readonly tone: 'ember' | 'ghost';
  readonly opensAt: number;
  readonly blink: number;
}

// Req 20.9: two pairs of eyes in the dark of the trees of the first row, opening late. The second
// pair sits this far from the right edge, so it stays in the right tree on a narrow Scene too.
const EYES: readonly EyePair[] = [
  { x: 44, y: 128, tone: 'ember', opensAt: 3.5, blink: 7 },
  { x: -20, y: 112, tone: 'ghost', opensAt: 6.5, blink: 9 },
];

function eyeX(pair: EyePair, sceneWidth: number): number {
  return pair.x < 0 ? sceneWidth + pair.x : pair.x;
}
const EYE_PAIR_WIDTH = 40;
const EYE_PAIR_HEIGHT = 13;

function place(
  x: number,
  y: number,
  width: number,
  height: number,
  sceneWidth: number,
  sceneHeight: number,
): CSSProperties {
  const box = percentBox({ x, y, width, height }, sceneWidth, sceneHeight);
  return {
    left: `${String(box.left)}%`,
    top: `${String(box.top)}%`,
    width: `${String(box.width)}%`,
  };
}

export interface SkyEffectsProps {
  readonly sceneWidth: number;
  readonly sceneHeight: number;
  readonly reducedMotion: boolean;
}

export function SkyEffects({
  sceneWidth,
  sceneHeight,
  reducedMotion,
}: SkyEffectsProps): ReactElement {
  const glints = useMemo(
    () => starField(sceneWidth, HORIZON_Y).filter((star) => star.twinkle),
    [sceneWidth],
  );
  const moon = moonCentre(sceneWidth);
  return (
    <div className="graveyard-sky-fx" aria-hidden="true">
      <span
        className="graveyard__moon-breath"
        data-motion={reducedMotion ? undefined : 'moon-halo'}
        style={place(moon.x, moon.y, MOON_HALO, MOON_HALO, sceneWidth, sceneHeight)}
      />
      {glints.map((star, index) => (
        <span
          key={`${String(star.x)}-${String(star.y)}`}
          className="graveyard__twinkle"
          data-motion={reducedMotion ? undefined : 'star'}
          style={{
            ...place(star.x, star.y, GLINT_SIZE, GLINT_SIZE, sceneWidth, sceneHeight),
            animationDuration: `${String(star.periodSeconds)}s`,
            animationDelay: `-${String((index * 3) % star.periodSeconds)}s`,
          }}
        />
      ))}
      {EYES.map((pair) => (
        <span
          key={pair.x}
          className={`graveyard-eyes graveyard-eyes--${pair.tone}`}
          data-motion={reducedMotion ? undefined : 'blink'}
          style={{
            ...place(
              eyeX(pair, sceneWidth) - EYE_PAIR_WIDTH / 2,
              pair.y - EYE_PAIR_HEIGHT / 2,
              EYE_PAIR_WIDTH,
              EYE_PAIR_HEIGHT,
              sceneWidth,
              sceneHeight,
            ),
            ...cssVars({
              '--eyes-open': `${String(pair.opensAt)}s`,
              '--eyes-blink': `${String(pair.blink)}s`,
            }),
          }}
        >
          <span className="graveyard-eyes__eye" />
          <span className="graveyard-eyes__eye" />
        </span>
      ))}
    </div>
  );
}

export interface FirefliesProps {
  readonly sceneWidth: number;
  readonly sceneHeight: number;
  readonly reducedMotion: boolean;
}

// Req 21.2, 21.3: the calm ending. Twelve warm lights rise from the graves. Each flight box spans
// the rise and the sway of its firefly, and the light sits at the bottom of the box; the box moves
// by a translate in percent of itself, so one flight is exactly its planned rise. Under reduced
// motion the lights hold still at their start.
export function Fireflies({
  sceneWidth,
  sceneHeight,
  reducedMotion,
}: FirefliesProps): ReactElement {
  const flights = Array.from({ length: FIREFLY_COUNT }, (_, index) =>
    fireflyPlan(index, sceneWidth, sceneHeight),
  );
  return (
    <div className="graveyard-fireflies" aria-hidden="true">
      {flights.map((fly) => {
        const box = percentBox(
          { x: fly.x - fly.sway, y: fly.y - fly.rise, width: 2 * fly.sway, height: fly.rise },
          sceneWidth,
          sceneHeight,
        );
        const light = percentBox(
          { x: 0, y: 0, width: 2 * fly.radius, height: 2 * fly.radius },
          2 * fly.sway,
          fly.rise,
        );
        return (
          <span
            key={`${String(fly.x)}-${String(fly.y)}`}
            className="graveyard-firefly"
            data-motion={reducedMotion ? undefined : 'firefly'}
            style={{
              left: `${String(box.left)}%`,
              top: `${String(box.top)}%`,
              width: `${String(box.width)}%`,
              height: `${String(box.height)}%`,
              ...cssVars({
                '--fly-seconds': `${String(fly.seconds)}s`,
                '--fly-delay': `-${String(fly.delay)}s`,
                '--fly-light': `${String(light.width)}%`,
              }),
            }}
          >
            <span className="graveyard-firefly__light" />
          </span>
        );
      })}
    </div>
  );
}

// Req 20.9: the dark closes in from the edges of the stage. Still.
export function Vignette(): ReactElement {
  return <div className="graveyard-vignette" aria-hidden="true" />;
}
