import { useEffect, useId, useRef } from 'react';
import type { ReactElement, ReactNode, RefObject } from 'react';
import { GhostDefs, ghostIds } from '../atmosphere/GhostDefs';
import { GhostFigure } from '../atmosphere/GhostFigure';
import type { GhostVariant } from '../atmosphere/ghost-variant';
import type { GhostDepth } from '../atmosphere/ghost-depth';
import {
  FadeMask,
  FogSheet,
  FogFilter,
  GROUND_RECIPE,
  LAYER_RECIPES,
} from '../atmosphere/FogSheet';
import type { FogRecipe } from '../atmosphere/FogSheet';
import { useReducedMotion } from '../atmosphere/use-reduced-motion';
import { starField } from '../graveyard/stars';
import { ironFencePath } from './fence';
import './LandingBackdrop.css';

// The landing scene: a moonlit graveyard with a ruined bank-turned-crypt on the hill. Everything
// here is decoration (aria-hidden); the hero text carries the meaning.
//
// Performance: the scene is a stack of layers. Each layer is one svg with the same view box and
// the same bottom-anchored slice, so the layers line up exactly. Static art is painted once.
// Everything that moves (clouds, mist, ghosts, bats, embers, the halo, the flickering lights)
// sits in its own layer whose wrapper `div` is moved or faded by CSS, which the browser does on
// the compositor without repainting the expensive turbulence filters. The whole stack pauses
// while the hero is scrolled out of view.
const WIDTH = 1600;
const HEIGHT = 900;
const VIEW_BOX = `0 0 ${String(WIDTH)} ${String(HEIGHT)}`;
const STARS = starField(WIDTH, 560);

type StoneShape = 'gothic' | 'cross' | 'round' | 'slab';

const STONE_PATHS: Readonly<Record<StoneShape, string>> = {
  gothic: 'M-36 0V-80Q-36-112 0-130Q36-112 36-80V0Z',
  cross: 'M-24 0V-12H-8V-70H-30V-86H-8V-112H8V-86H30V-70H8V-12H24V0Z',
  round: 'M-40 0V-70A40 40 0 0 1 40-70V0Z',
  slab: 'M-34 0V-90L-26-98H26L34-90V0Z',
};

// A darker right-hand face, so each stone reads as a block under a moon on the right.
const STONE_SHADE: Readonly<Record<StoneShape, string>> = {
  gothic: 'M12 0V-120Q36-108 36-80V0Z',
  cross: 'M4 0V-112H8V-12H24V0Z',
  round: 'M14 0V-108A40 40 0 0 1 40-70V0Z',
  slab: 'M12 0V-98H26L34-90V0Z',
};

interface StonePlacement {
  readonly x: number;
  readonly y: number;
  readonly shape: StoneShape;
  readonly scale: number;
  readonly tilt: number;
  readonly extra?: boolean;
}

// Stones of very different sizes: on the next page, size means money spent.
const STONES: readonly StonePlacement[] = [
  { x: 300, y: 862, shape: 'gothic', scale: 1.3, tilt: -4 },
  { x: 470, y: 852, shape: 'cross', scale: 0.8, tilt: 6, extra: true },
  { x: 615, y: 872, shape: 'round', scale: 0.62, tilt: -2 },
  { x: 742, y: 878, shape: 'slab', scale: 0.48, tilt: 3 },
  { x: 872, y: 876, shape: 'round', scale: 0.44, tilt: -6 },
  { x: 1040, y: 872, shape: 'slab', scale: 0.72, tilt: 2 },
  { x: 1250, y: 868, shape: 'gothic', scale: 1.1, tilt: 3 },
  { x: 1455, y: 860, shape: 'cross', scale: 0.95, tilt: -5, extra: true },
];

interface EmberPlan {
  readonly x: number;
  readonly r: number;
  readonly seconds: number;
  readonly delay: number;
  readonly right: boolean;
}

const EMBERS: readonly EmberPlan[] = [
  { x: 160, r: 2, seconds: 11, delay: 0, right: true },
  { x: 340, r: 1.5, seconds: 14, delay: -3, right: false },
  { x: 520, r: 2.5, seconds: 9, delay: -6, right: true },
  { x: 690, r: 1.5, seconds: 13, delay: -2, right: false },
  { x: 820, r: 2, seconds: 16, delay: -9, right: true },
  { x: 960, r: 1.2, seconds: 10, delay: -4, right: false },
  { x: 1120, r: 2, seconds: 12, delay: -7, right: true },
  { x: 1290, r: 1.5, seconds: 15, delay: -1, right: false },
  { x: 1420, r: 2.5, seconds: 11, delay: -5, right: true },
  { x: 1550, r: 1.5, seconds: 13, delay: -8, right: false },
];

interface BatPlan {
  readonly y: number;
  readonly scale: number;
  readonly seconds: number;
  readonly delay: number;
}

const BATS: readonly BatPlan[] = [
  { y: 150, scale: 1, seconds: 26, delay: -4 },
  { y: 235, scale: 0.7, seconds: 34, delay: -15 },
  { y: 105, scale: 0.55, seconds: 41, delay: -30 },
];

const BAT_PATH =
  'M0 0C-4-6-10-8-14-6C-18-10-24-10-30-4C-26-4-24 0-24 2C-20-1-16 0-14 3C-10 0-5 1 0 6' +
  'C5 1 10 0 14 3C16 0 20-1 24 2C24 0 26-4 30-4C24-10 18-10 14-6C10-8 4-6 0 0Z' +
  'M-3-3L-4-8L-1-4ZM3-3L4-8L1-4Z';

// Branches of the big tree, as tapered strokes: [path, stroke width].
const TREE_BRANCHES: ReadonlyArray<readonly [string, number]> = [
  ['M160 340C200 290 250 270 320 250', 14],
  ['M320 250C360 240 400 210 430 170', 7],
  ['M300 256C330 280 380 290 430 300', 6],
  ['M430 300C460 304 490 296 520 280', 3],
  ['M165 345C150 280 120 240 80 210', 12],
  ['M80 210C60 190 50 160 52 120', 6],
  ['M90 220C60 230 30 225 0 210', 6],
  ['M112 450C80 430 40 420 0 430', 10],
  ['M400 210C420 200 450 205 470 190', 3],
  ['M140 262C150 220 175 190 210 170', 5],
  ['M210 170C230 160 245 140 250 120', 2.5],
  ['M52 120C56 100 70 90 76 70', 2.5],
  ['M250 270C260 240 290 225 300 200', 4],
  ['M470 190C480 180 486 168 484 150', 2],
];

const SMALL_TREE_BRANCHES: ReadonlyArray<readonly [string, number]> = [
  ['M1536 560C1510 520 1480 505 1440 500', 6],
  ['M1440 500C1420 490 1410 470 1404 446', 3],
  ['M1532 600C1560 570 1585 560 1610 556', 6],
  ['M1540 520C1548 480 1540 450 1524 420', 4],
  ['M1524 420C1516 404 1520 390 1530 376', 2],
];

interface GhostPlan {
  readonly key: string;
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly drift: string;
  readonly variant: GhostVariant;
  readonly depth: GhostDepth;
  readonly pulse: number;
}

const FAR_GHOST: GhostPlan = {
  key: 'far',
  x: 1010,
  y: 455,
  scale: 0.85,
  drift: 'landing__drift--far',
  variant: 'spectre',
  depth: 'far',
  pulse: 7,
};
const MID_GHOST: GhostPlan = {
  key: 'mid',
  x: 420,
  y: 540,
  scale: 1.15,
  drift: 'landing__drift--mid',
  variant: 'lady',
  depth: 'mid',
  pulse: 6,
};
const NEAR_GHOST: GhostPlan = {
  key: 'near',
  x: 1250,
  y: 650,
  scale: 1.55,
  drift: 'landing__drift--rise',
  variant: 'wraith',
  depth: 'near',
  pulse: 5,
};

// One layer of the stack: a full-size wrapper (moved or faded by CSS when animated) around one
// svg that shares the view box of every other layer.
function Layer({
  className,
  motion,
  extra = false,
  children,
}: {
  readonly className?: string;
  readonly motion?: string;
  readonly extra?: boolean;
  readonly children: ReactNode;
}): ReactElement {
  const classes = ['landing__layer', className, extra ? 'landing__extra' : null]
    .filter((name) => name !== null && name !== undefined)
    .join(' ');
  return (
    <div className={classes} data-motion={motion}>
      <svg
        className="landing__layer-svg"
        focusable="false"
        viewBox={VIEW_BOX}
        preserveAspectRatio="xMidYMax slice"
      >
        {children}
      </svg>
    </div>
  );
}

function Stone({ stone, gradient }: { readonly stone: StonePlacement; readonly gradient: string }) {
  const { x, y, shape, scale, tilt } = stone;
  return (
    <g
      transform={`translate(${String(x)} ${String(y)}) rotate(${String(tilt)}) scale(${String(scale)})`}
      className={stone.extra === true ? 'landing__stone landing__extra' : 'landing__stone'}
    >
      <path d={STONE_PATHS[shape]} fill={`url(#${gradient})`} />
      <path className="landing__stone-shade" d={STONE_SHADE[shape]} />
      {shape === 'cross' ? null : (
        <>
          <path className="landing__engrave" d="M-18-62H18M-14-50H14M-10-38H10" />
          <path className="landing__crack" d="M-10-96L-4-82L-12-70L-6-58" />
        </>
      )}
      <ellipse className="landing__moss" cx="-6" cy="-2" rx="34" ry="7" />
    </g>
  );
}

// The rind of a jack-o'-lantern; its glowing face is drawn in the lantern-light layer.
function PumpkinBody({
  x,
  y,
  scale,
}: {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}) {
  return (
    <g transform={`translate(${String(x)} ${String(y)}) scale(${String(scale)})`}>
      <path className="landing__pumpkin-stem" d="M-3-34C-2-42 2-48 8-50L10-46C5-44 3-40 3-34Z" />
      <ellipse className="landing__pumpkin" cx="-14" cy="-16" rx="18" ry="18" />
      <ellipse className="landing__pumpkin" cx="14" cy="-16" rx="18" ry="18" />
      <ellipse
        className="landing__pumpkin landing__pumpkin--front"
        cx="0"
        cy="-17"
        rx="16"
        ry="19"
      />
    </g>
  );
}

function PumpkinFace({
  x,
  y,
  scale,
}: {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}) {
  return (
    <g
      className="landing__pumpkin-face"
      transform={`translate(${String(x)} ${String(y)}) scale(${String(scale)})`}
    >
      <path d="M-16-22L-8-30L-4-20Z M16-22L8-30L4-20Z" />
      <path d="M-18-12Q0 2 18-12L12-10L8-4L3-9L-2-3L-6-9L-11-4Z" />
    </g>
  );
}

// The ruined bank on the hill: a temple front with a coin on its broken pediment and a lit door.
function BankCrypt() {
  return (
    <g transform="translate(1150 468)">
      <g className="landing__silhouette">
        <rect x="-12" y="104" width="284" height="12" />
        <rect x="0" y="95" width="260" height="10" />
        <rect x="10" y="87" width="240" height="9" />
        {[22, 62, 102, 142, 182, 222].map((columnX) => (
          <g key={columnX}>
            <rect x={columnX} y="32" width="16" height="56" />
            <rect x={columnX - 3} y="27" width="22" height="6" />
          </g>
        ))}
        <rect x="4" y="16" width="252" height="12" />
        <path d="M0 17L124-24L128-10L121 2L127 17Z M133 17L130 4L138-8L135-25L260 17Z" />
        <circle cx="-2" cy="12" r="6" />
        <circle cx="262" cy="12" r="6" />
      </g>
      <circle className="landing__coin" cx="130" cy="0" r="7" />
      <path className="landing__door" d="M118 88V58A12 12 0 0 1 142 58V88Z" />
    </g>
  );
}

function GhostLayer({ plan, base }: { readonly plan: GhostPlan; readonly base: string }) {
  const ids = ghostIds(`${base}-ghost-${plan.key}`);
  return (
    <Layer className={`landing__drift ${plan.drift}`} motion="drift">
      {/* No torn-edge displacement and no sway here: both would re-run the ghost filters on every
          frame. The layer drifts on the compositor instead; the glow, shroud and eyes stay. */}
      <GhostDefs ids={ids} displace={false} />
      <g transform={`translate(${String(plan.x)} ${String(plan.y)}) scale(${String(plan.scale)})`}>
        <GhostFigure
          ids={ids}
          variant={plan.variant}
          depth={plan.depth}
          scalePercent={100}
          pulseSeconds={plan.pulse}
        />
      </g>
    </Layer>
  );
}

function MistLayer({
  base,
  recipe,
  name,
  drift,
  opacity,
  y,
  height,
}: {
  readonly base: string;
  readonly recipe: FogRecipe;
  readonly name: string;
  readonly drift: string;
  readonly opacity: number;
  readonly y: number;
  readonly height: number;
}) {
  const maskId = `${base}-${name}-mask`;
  return (
    <Layer className={`landing__mist ${drift}`} motion="drift">
      <defs>
        <FadeMask id={maskId} gradientId={`${maskId}-gradient`} solidFrom={0.45} />
      </defs>
      <g fillOpacity={opacity}>
        <FogSheet
          recipe={recipe}
          churnSeconds={null}
          filterId={`${base}-${name}`}
          maskId={maskId}
          className=""
          x={-200}
          y={y}
          width={2000}
          height={height}
        />
      </g>
    </Layer>
  );
}

function CloudLayer({
  base,
  name,
  drift,
  y,
  height,
}: {
  readonly base: string;
  readonly name: string;
  readonly drift: string;
  readonly y: number;
  readonly height: number;
}) {
  const filterId = `${base}-${name}`;
  return (
    <Layer className={`landing__cloud-layer ${drift}`} motion="drift">
      <defs>
        <FogFilter id={filterId} recipe={LAYER_RECIPES[0] ?? GROUND_RECIPE} churnSeconds={null} />
      </defs>
      <rect
        className="landing__cloud"
        x="-200"
        y={y}
        width="2000"
        height={height}
        filter={`url(#${filterId})`}
      />
    </Layer>
  );
}

// Pauses every animation of the scene while the hero is out of view (Req 14.29).
function usePauseOffscreen(target: RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    const element = target.current;
    if (element === null || typeof IntersectionObserver !== 'function') return undefined;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        element.classList.toggle('landing__backdrop--paused', !entry.isIntersecting);
      }
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [target]);
}

export function LandingBackdrop(): ReactElement {
  const base = `ld${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const reducedMotion = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  usePauseOffscreen(root);
  const ids = {
    sky: `${base}-sky`,
    halo: `${base}-halo`,
    moonTexture: `${base}-moon-texture`,
    stone: `${base}-stone`,
    glow: `${base}-glow`,
    ember: `${base}-ember`,
    vignette: `${base}-vignette`,
    fade: `${base}-fade`,
    moonClip: `${base}-moon-clip`,
  };

  return (
    <div ref={root} className="landing__backdrop" aria-hidden="true">
      {/* Sky, static stars and the moon: painted once. */}
      <Layer>
        <defs>
          <linearGradient id={ids.sky} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="landing-stop--ink" />
            <stop offset="0.5" className="landing-stop--sky-top" />
            <stop offset="1" className="landing-stop--sky-bottom" />
          </linearGradient>
          <radialGradient id={ids.halo}>
            <stop offset="0" className="landing-stop--moon-glow" stopOpacity="0.5" />
            <stop offset="1" className="landing-stop--moon-glow" stopOpacity="0" />
          </radialGradient>
          {/* Craters: static fractal noise cut into dark patches on the moon disc. */}
          <filter id={ids.moonTexture} x="0" y="0" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.022"
              numOctaves={4}
              seed={7}
              result="noise"
            />
            <feColorMatrix
              in="noise"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.2 0 0 0 -1.35"
              result="patches"
            />
            <feComposite in="SourceGraphic" in2="patches" operator="in" />
          </filter>
          <clipPath id={ids.moonClip}>
            <circle cx="1300" cy="190" r="105" />
          </clipPath>
        </defs>
        <rect width={WIDTH} height={HEIGHT} fill={`url(#${ids.sky})`} />
        {STARS.filter((star) => !star.twinkle).map((star) => (
          <circle
            key={`${String(star.x)}-${String(star.y)}`}
            className="landing__star"
            cx={star.x}
            cy={star.y}
            r={star.radius === 2 ? 1.6 : 1}
          />
        ))}
        <circle
          className="landing__halo-inner"
          cx="1300"
          cy="190"
          r="190"
          fill={`url(#${ids.halo})`}
        />
        <circle className="landing__moon" cx="1300" cy="190" r="105" />
        <circle
          className="landing__moon-craters"
          cx="1300"
          cy="190"
          r="105"
          filter={`url(#${ids.moonTexture})`}
        />
        <circle
          className="landing__moon-shadow"
          cx="1342"
          cy="214"
          r="104"
          clipPath={`url(#${ids.moonClip})`}
        />
      </Layer>

      {/* The outer halo breathes: the whole layer fades, which costs no repaint. */}
      <Layer className="landing__halo-layer" motion="breathe">
        <defs>
          <radialGradient id={`${ids.halo}-outer`}>
            <stop offset="0" className="landing-stop--moon-glow" stopOpacity="0.5" />
            <stop offset="1" className="landing-stop--moon-glow" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle
          className="landing__halo"
          cx="1300"
          cy="190"
          r="330"
          fill={`url(#${ids.halo}-outer)`}
        />
      </Layer>

      {/* Twinkling stars: tiny circles in a layer of their own, so they never touch a filter. */}
      <Layer>
        {STARS.filter((star) => star.twinkle).map((star) => (
          <circle
            key={`${String(star.x)}-${String(star.y)}`}
            className="landing__star landing__star--twinkle"
            data-motion="twinkle"
            cx={star.x}
            cy={star.y}
            r={star.radius === 2 ? 1.6 : 1}
            style={{ animationDuration: `${String(star.periodSeconds)}s` }}
          />
        ))}
      </Layer>

      <CloudLayer base={base} name="cloud-0" drift="landing__cloud--0" y={150} height={96} />
      <CloudLayer base={base} name="cloud-1" drift="landing__cloud--1" y={262} height={72} />

      {reducedMotion
        ? null
        : BATS.map((bat, index) => (
            <div
              key={bat.y}
              className={
                index === 2
                  ? 'landing__layer landing__bat landing__extra'
                  : 'landing__layer landing__bat'
              }
              data-motion="glide"
              style={{
                animationDuration: `${String(bat.seconds)}s`,
                animationDelay: `${String(bat.delay)}s`,
              }}
            >
              <div className="landing__layer landing__bat-tilt" data-motion="bob">
                <svg
                  className="landing__layer-svg"
                  focusable="false"
                  viewBox={VIEW_BOX}
                  preserveAspectRatio="xMidYMax slice"
                >
                  <path
                    className="landing__bat-body"
                    d={BAT_PATH}
                    transform={`translate(${String(WIDTH / 2)} ${String(bat.y)}) scale(${String(bat.scale)})`}
                  />
                </svg>
              </div>
            </div>
          ))}

      {/* The light between the columns flickers: a layer of its own that fades, behind the columns. */}
      <Layer className="landing__candle-layer" motion="flicker">
        <rect className="landing__bank-glow" x="1164" y="498" width="232" height="58" />
      </Layer>
      {/* Hills and the bank: static. */}
      <Layer>
        <path
          className="landing__hills"
          d="M0 640C160 600 300 610 420 628S700 600 860 618S1100 560 1250 575S1480 600 1600 590V900H0Z"
        />
        <BankCrypt />
      </Layer>

      <GhostLayer plan={FAR_GHOST} base={base} />

      {/* The small tree and the iron fence: static. */}
      <Layer>
        <path
          className="landing__silhouette"
          d="M1490 900C1505 800 1528 700 1536 560L1546 562C1550 700 1560 800 1585 900Z"
        />
        {SMALL_TREE_BRANCHES.map(([d, width]) => (
          <path key={d} className="landing__branch" d={d} strokeWidth={width} />
        ))}
        <path className="landing__fence" d={ironFencePath(0, WIDTH, 696, 784)} />
        <rect className="landing__fence" x="0" y="714" width={WIDTH} height="4" />
        <rect className="landing__fence" x="0" y="752" width={WIDTH} height="4" />
      </Layer>

      <GhostLayer plan={MID_GHOST} base={base} />

      <Layer>
        <path
          className="landing__ground"
          d="M0 760C200 740 400 750 600 758S1000 745 1200 752S1450 760 1600 748V900H0Z"
        />
      </Layer>

      <MistLayer
        base={base}
        recipe={LAYER_RECIPES[1] ?? GROUND_RECIPE}
        name="mist-back"
        drift="landing__mist--back"
        opacity={0.36}
        y={660}
        height={240}
      />

      <GhostLayer plan={NEAR_GHOST} base={base} />

      {/* Stones, lanterns, the big tree and the foreground: static. */}
      <Layer>
        <defs>
          <linearGradient id={ids.stone} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="landing-stop--stone-top" />
            <stop offset="1" className="landing-stop--stone-bottom" />
          </linearGradient>
        </defs>
        {STONES.map((stone) => (
          <Stone key={stone.x} stone={stone} gradient={ids.stone} />
        ))}
        <PumpkinBody x={1135} y={866} scale={1.1} />
        <g className="landing__extra">
          <PumpkinBody x={668} y={872} scale={0.8} />
        </g>
        <path
          className="landing__silhouette"
          d="M30 900C60 820 95 760 100 660C104 580 82 520 112 450C130 410 150 380 160 330L178 334C172 390 160 430 150 470C135 540 160 600 168 680C176 780 200 840 230 900Z"
        />
        {TREE_BRANCHES.map(([d, width]) => (
          <path key={d} className="landing__branch" d={d} strokeWidth={width} />
        ))}
        <ellipse className="landing__hollow" cx="132" cy="604" rx="17" ry="24" />
        <path
          className="landing__foreground"
          d="M0 900V858C240 846 420 872 640 880S1100 868 1300 874S1500 862 1600 856V900Z"
        />
      </Layer>

      {/* Lantern faces flicker as one fading layer; the watching eyes blink in their own layer. */}
      <Layer className="landing__candle-layer landing__candle-layer--lanterns" motion="flicker">
        <defs>
          <filter id={ids.glow} x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g filter={`url(#${ids.glow})`}>
          <PumpkinFace x={1135} y={866} scale={1.1} />
          <g className="landing__extra">
            <PumpkinFace x={668} y={872} scale={0.8} />
          </g>
        </g>
      </Layer>
      <Layer>
        <g className="landing__eyes" data-motion="blink">
          <ellipse cx="125" cy="600" rx="3" ry="2.4" />
          <ellipse cx="139" cy="600" rx="3" ry="2.4" />
        </g>
        <g className="landing__eyes landing__eyes--late" data-motion="blink">
          <ellipse cx="560" cy="842" rx="2.6" ry="2" />
          <ellipse cx="572" cy="842" rx="2.6" ry="2" />
        </g>
      </Layer>

      <MistLayer
        base={base}
        recipe={LAYER_RECIPES[3] ?? GROUND_RECIPE}
        name="mist-mid"
        drift="landing__mist--mid"
        opacity={0.3}
        y={720}
        height={180}
      />
      <MistLayer
        base={base}
        recipe={GROUND_RECIPE}
        name="mist-front"
        drift="landing__mist--front"
        opacity={0.24}
        y={780}
        height={120}
      />

      {reducedMotion ? null : (
        <Layer>
          <defs>
            {/* A soft radial fill gives each ember its glow without a filter. */}
            <radialGradient id={ids.ember}>
              <stop offset="0" className="landing-stop--ember" stopOpacity="1" />
              <stop offset="0.45" className="landing-stop--ember" stopOpacity="0.8" />
              <stop offset="1" className="landing-stop--ember" stopOpacity="0" />
            </radialGradient>
          </defs>
          {EMBERS.map((ember, index) => (
            <circle
              key={ember.x}
              className={`landing__ember${ember.right ? ' landing__ember--right' : ''}${index % 2 === 1 ? ' landing__extra' : ''}`}
              data-motion="rise"
              cx={ember.x}
              cy="870"
              r={ember.r * 2.2}
              fill={`url(#${ids.ember})`}
              style={{
                animationDuration: `${String(ember.seconds)}s`,
                animationDelay: `${String(ember.delay)}s`,
              }}
            />
          ))}
        </Layer>
      )}

      <Layer>
        <defs>
          <radialGradient id={ids.vignette} cx="0.5" cy="0.45" r="0.75">
            <stop offset="0.55" className="landing-stop--ink" stopOpacity="0" />
            <stop offset="1" className="landing-stop--ink" stopOpacity="0.8" />
          </radialGradient>
          <linearGradient id={ids.fade} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="landing-stop--ink" stopOpacity="0" />
            <stop offset="1" className="landing-stop--ink" stopOpacity="1" />
          </linearGradient>
        </defs>
        <rect width={WIDTH} height={HEIGHT} fill={`url(#${ids.vignette})`} />
        <rect y="830" width={WIDTH} height="70" fill={`url(#${ids.fade})`} />
      </Layer>
    </div>
  );
}
