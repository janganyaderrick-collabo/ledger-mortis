import { useEffect, useId, useRef } from 'react';
import type { CSSProperties, ReactElement, ReactNode, RefObject } from 'react';
import { FadeMask, FogSheet, GROUND_RECIPE, LAYER_RECIPES } from '../atmosphere/FogSheet';
import { useReducedMotion } from '../atmosphere/use-reduced-motion';
import {
  cobwebPath,
  floorboardPaths,
  lookOffset,
  runePath,
  runeRing,
  starPath,
  starPoints,
} from './room-art';
import './RealmRoom.css';

// The séance room behind the realm page: a floor of old boards, a chalk summoning circle with
// runes, five candles on the points of the star, cobwebs, creeping fog and eyes in the dark that
// open one by one and follow the pointer. All of it is decoration (aria-hidden). Like the landing
// scene it is a stack of layers sharing one view box; only layer wrappers and small elements
// move, by transform and opacity. It is fixed to the viewport, so the page scrolls over it.
const WIDTH = 1600;
const HEIGHT = 900;
const VIEW_BOX = `0 0 ${String(WIDTH)} ${String(HEIGHT)}`;
const CX = 800;
const CY = 450;
const CIRCLE_R = 380;
const CANDLES = starPoints(CX, CY, 410);
const RUNES = runeRing(CX, CY, CIRCLE_R - 24, 28);
const FLOOR = floorboardPaths(WIDTH, HEIGHT, 118);

interface EyePair {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly tone: 'ember' | 'ghost';
  readonly opensAt: number; // seconds after the room appears
  readonly blink: number; // seconds per blink cycle
}

// They open one by one, long after the visitor has started to feel safe.
const EYES: readonly EyePair[] = [
  { x: 150, y: 210, scale: 1.2, tone: 'ember', opensAt: 4, blink: 7 },
  { x: 1452, y: 150, scale: 1, tone: 'ghost', opensAt: 8, blink: 9 },
  { x: 118, y: 740, scale: 0.9, tone: 'ghost', opensAt: 12, blink: 11 },
  { x: 1478, y: 700, scale: 1.3, tone: 'ember', opensAt: 16, blink: 8 },
];

const EYE_MAX_X = 4.5;
const EYE_MAX_Y = 2.2;
// The box of one pair of eyes with its glow, and the radius of a flame halo, in room units.
const EYE_BOX_WIDTH = 140;
const EYE_BOX_HEIGHT = 44;
const FLAME_RADIUS = 30;

// A box of the room in percent of the frame, which has the shape of the view box and covers the
// viewport the way the svg layers do (preserveAspectRatio slice).
function framePlace(x: number, y: number, width: number): CSSProperties {
  const percent = (value: number, of: number): string =>
    `${String(Math.round((value * 10000) / of) / 100)}%`;
  return { left: percent(x, WIDTH), top: percent(y, HEIGHT), width: percent(width, WIDTH) };
}

function Frame({ children }: { readonly children: ReactNode }): ReactElement {
  return (
    <div className="realm-room__layer">
      <div className="realm-room__frame">{children}</div>
    </div>
  );
}

function Layer({
  className,
  children,
}: {
  readonly className?: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div
      className={className === undefined ? 'realm-room__layer' : `realm-room__layer ${className}`}
    >
      <svg
        className="realm-room__svg"
        focusable="false"
        viewBox={VIEW_BOX}
        preserveAspectRatio="xMidYMid slice"
      >
        {children}
      </svg>
    </div>
  );
}

// The pupils look at the pointer: each pair measures its own place on screen and turns towards
// it. Only the pupil transforms change, on pointer moves; nothing runs between moves.
function useWatchingEyes(root: RefObject<HTMLDivElement | null>, enabled: boolean): void {
  useEffect(() => {
    const element = root.current;
    if (!enabled || element === null) return undefined;
    interface Watcher {
      readonly x: number;
      readonly y: number;
      readonly pupils: readonly SVGElement[];
    }
    let watchers: Watcher[] = [];
    const measure = (): void => {
      watchers = Array.from(element.querySelectorAll<SVGGElement>('[data-eye]'), (eye) => {
        const box = eye.getBoundingClientRect();
        return {
          x: box.left + box.width / 2,
          y: box.top + box.height / 2,
          pupils: Array.from(eye.querySelectorAll<SVGElement>('.realm-eye__pupil')),
        };
      });
    };
    const look = (event: PointerEvent): void => {
      for (const watcher of watchers) {
        const offset = lookOffset(
          event.clientX - watcher.x,
          event.clientY - watcher.y,
          EYE_MAX_X,
          EYE_MAX_Y,
        );
        for (const pupil of watcher.pupils) {
          pupil.style.transform = `translate(${String(offset.x)}px, ${String(offset.y)}px)`;
        }
      }
    };
    measure();
    window.addEventListener('pointermove', look);
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('pointermove', look);
      window.removeEventListener('resize', measure);
    };
  }, [root, enabled]);
}

function Eye({ cx, gradient }: { readonly cx: number; readonly gradient: string }): ReactElement {
  return (
    <g>
      <ellipse cx={cx} cy="0" rx="34" ry="20" fill={`url(#${gradient})`} />
      <path
        className="realm-eye__white"
        d={`M${String(cx - 15)} 0Q${String(cx)} -10 ${String(cx + 15)} 0Q${String(cx)} 10 ${String(cx - 15)} 0Z`}
      />
      <ellipse className="realm-eye__pupil" cx={cx} cy="0" rx="2.4" ry="7" />
    </g>
  );
}

export interface RealmRoomProps {
  // True while the graveyard shows: the room shudders once when the spirits answer.
  readonly possessed: boolean;
}

export function RealmRoom({ possessed }: RealmRoomProps): ReactElement {
  const base = `rm${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const reducedMotion = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  useWatchingEyes(root, !reducedMotion);
  const ids = {
    floor: `${base}-floor`,
    stain: `${base}-stain`,
    pool: `${base}-pool`,
    eyeEmber: `${base}-eye-ember`,
    eyeGhost: `${base}-eye-ghost`,
    vignette: `${base}-vignette`,
    mistMask: `${base}-mist-mask`,
  };

  return (
    <div
      ref={root}
      className={possessed ? 'realm-room realm-room--possessed' : 'realm-room'}
      aria-hidden="true"
    >
      <div className="realm-room__shake">
        {/* The floor: old boards, a dark stain, scratched tally marks. Painted once. */}
        <Layer>
          <defs>
            <linearGradient id={ids.floor} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" className="room-stop--board-light" />
              <stop offset="1" className="room-stop--board-dark" />
            </linearGradient>
            <radialGradient id={ids.stain}>
              <stop offset="0" className="room-stop--blood" stopOpacity="0.5" />
              <stop offset="1" className="room-stop--blood" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width={WIDTH} height={HEIGHT} fill={`url(#${ids.floor})`} />
          <path className="realm-room__grain" d={FLOOR.grain} />
          <path className="realm-room__seam" d={FLOOR.seams} />
          <ellipse cx="1180" cy="690" rx="150" ry="70" fill={`url(#${ids.stain})`} />
          <ellipse cx="1250" cy="730" rx="60" ry="26" fill={`url(#${ids.stain})`} />
          <path
            className="realm-room__scratch"
            d="M240 520l6 64M262 518l6 64M284 516l6 64M306 514l6 64M226 560l100 -26M360 512l6 64M382 510l6 64M404 508l6 64M426 506l6 64M346 552l100 -26M480 504l6 64M502 502l6 64"
          />
        </Layer>

        {/* The chalk summoning circle glows a little brighter now and then. */}
        <Layer className="realm-room__chalk">
          <circle className="realm-room__chalk-line" cx={CX} cy={CY} r={CIRCLE_R} />
          <circle
            className="realm-room__chalk-line realm-room__chalk-line--thin"
            cx={CX}
            cy={CY}
            r={CIRCLE_R - 50}
          />
          <path className="realm-room__chalk-line" d={starPath(CX, CY, CIRCLE_R - 50)} />
          {RUNES.map((rune) => (
            <path
              key={rune.index}
              className="realm-room__rune"
              d={runePath(rune.index)}
              transform={`translate(${String(rune.x)} ${String(rune.y)}) rotate(${String(rune.rotate)})`}
            />
          ))}
        </Layer>

        {/* Warm pools of light under the candles. */}
        <Layer className="realm-room__pools">
          <defs>
            <radialGradient id={ids.pool}>
              <stop offset="0" className="room-stop--candle" stopOpacity="0.32" />
              <stop offset="1" className="room-stop--candle" stopOpacity="0" />
            </radialGradient>
          </defs>
          {CANDLES.map((candle) => (
            <circle
              key={`${String(candle.x)}`}
              cx={candle.x}
              cy={candle.y}
              r="250"
              fill={`url(#${ids.pool})`}
            />
          ))}
        </Layer>

        {/* The candles, seen from above: a wax disc with drips and a wick, painted once. */}
        <Layer>
          {CANDLES.map((candle) => (
            <g
              key={`${String(candle.x)}`}
              transform={`translate(${String(candle.x)} ${String(candle.y)})`}
            >
              <ellipse className="realm-room__wax-pool" cx="6" cy="8" rx="44" ry="36" />
              <circle className="realm-room__wax" r="26" />
              <circle className="realm-room__wax-top" r="19" />
              <circle className="realm-room__wick" r="2.5" />
            </g>
          ))}
        </Layer>

        {/* The flames: one small box each, so a flicker never repaints the room. */}
        <Frame>
          {CANDLES.map((candle, index) => (
            <span
              key={`${String(candle.x)}`}
              className="realm-room__flame"
              data-motion="flicker"
              style={{
                ...framePlace(candle.x - FLAME_RADIUS, candle.y - FLAME_RADIUS, 2 * FLAME_RADIUS),
                animationDuration: `${String(3.3 + (index % 3) * 0.45)}s, 0.7s`,
                animationDelay: `${String(2.7 + index * 0.24)}s, ${String(2.1 + index * 0.24)}s`,
              }}
            >
              <span className="realm-room__gust" />
            </span>
          ))}
        </Frame>

        {/* Cobwebs in the four corners. */}
        <Layer>
          <path className="realm-room__web" d={cobwebPath(0, 0, 1, 1, 260)} />
          <path className="realm-room__web" d={cobwebPath(WIDTH, 0, -1, 1, 220)} />
          <path className="realm-room__web" d={cobwebPath(0, HEIGHT, 1, -1, 180)} />
          <path className="realm-room__web" d={cobwebPath(WIDTH, HEIGHT, -1, -1, 240)} />
        </Layer>

        {/* Fog creeping over the floor. */}
        <div className="realm-room__layer realm-room__mist realm-room__mist--a" data-motion="drift">
          <svg
            className="realm-room__svg"
            focusable="false"
            viewBox={VIEW_BOX}
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <FadeMask id={ids.mistMask} gradientId={`${ids.mistMask}-g`} solidFrom={0.4} />
            </defs>
            <g fillOpacity="0.22">
              <FogSheet
                recipe={LAYER_RECIPES[2] ?? GROUND_RECIPE}
                filterId={`${base}-mist-a`}
                maskId={ids.mistMask}
                className=""
                x={-200}
                y={560}
                width={2000}
                height={340}
              />
            </g>
          </svg>
        </div>
        <div className="realm-room__layer realm-room__mist realm-room__mist--b" data-motion="drift">
          <svg
            className="realm-room__svg"
            focusable="false"
            viewBox={VIEW_BOX}
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <FadeMask
                id={`${ids.mistMask}-b`}
                gradientId={`${ids.mistMask}-bg`}
                solidFrom={0.5}
              />
            </defs>
            <g fillOpacity="0.16">
              <FogSheet
                recipe={GROUND_RECIPE}
                filterId={`${base}-mist-b`}
                maskId={`${ids.mistMask}-b`}
                className=""
                x={-200}
                y={0}
                width={2000}
                height={260}
              />
            </g>
          </svg>
        </div>

        {/* Darkness closes in from the edges. */}
        <Layer>
          <defs>
            <radialGradient id={ids.vignette} cx="0.5" cy="0.5" r="0.72">
              <stop offset="0.35" className="room-stop--ink" stopOpacity="0" />
              <stop offset="1" className="room-stop--ink" stopOpacity="0.92" />
            </radialGradient>
          </defs>
          <rect width={WIDTH} height={HEIGHT} fill={`url(#${ids.vignette})`} />
        </Layer>

        {/* Something watches from the dark. Each pair is a small box of its own: a blink moves
            the box, and a glance repaints only that pair. */}
        <svg className="realm-room__defs" focusable="false">
          <defs>
            <radialGradient id={ids.eyeEmber}>
              <stop offset="0" className="room-stop--eye-ember" stopOpacity="0.55" />
              <stop offset="1" className="room-stop--eye-ember" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={ids.eyeGhost}>
              <stop offset="0" className="room-stop--eye-ghost" stopOpacity="0.5" />
              <stop offset="1" className="room-stop--eye-ghost" stopOpacity="0" />
            </radialGradient>
          </defs>
        </svg>
        <Frame>
          {EYES.map((pair) => (
            <span
              key={pair.x}
              className="realm-room__eye-pair"
              data-eye=""
              style={{
                ...framePlace(
                  pair.x - (EYE_BOX_WIDTH / 2) * pair.scale,
                  pair.y - (EYE_BOX_HEIGHT / 2) * pair.scale,
                  EYE_BOX_WIDTH * pair.scale,
                ),
                aspectRatio: `${String(EYE_BOX_WIDTH)} / ${String(EYE_BOX_HEIGHT)}`,
              }}
            >
              <span
                className={`realm-eye realm-eye--${pair.tone}`}
                data-motion="blink"
                style={{
                  animationDelay: `${String(pair.opensAt + 0.7)}s, ${String(pair.opensAt)}s`,
                  animationDuration: `${String(pair.blink)}s, 0.7s`,
                }}
              >
                <svg
                  className="realm-room__eye-svg"
                  focusable="false"
                  viewBox={`${String(-EYE_BOX_WIDTH / 2)} ${String(-EYE_BOX_HEIGHT / 2)} ${String(EYE_BOX_WIDTH)} ${String(EYE_BOX_HEIGHT)}`}
                >
                  <Eye cx={-24} gradient={pair.tone === 'ember' ? ids.eyeEmber : ids.eyeGhost} />
                  <Eye cx={24} gradient={pair.tone === 'ember' ? ids.eyeEmber : ids.eyeGhost} />
                </svg>
              </span>
            </span>
          ))}
        </Frame>
      </div>
    </div>
  );
}
