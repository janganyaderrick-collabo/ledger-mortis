import { useMemo } from 'react';
import type { ReactElement } from 'react';
import { starField } from './stars';
import { CELL_HEIGHT, VIEW_WIDTH } from './tombstone-layout';
import './Backdrop.css';

// Req 2.8: the ground of a row starts this far above the row bottom.
export const GROUND_RISE = 24;
// The horizon is the top edge of the ground of the first row; the sky gradient ends here.
export const HORIZON_Y = CELL_HEIGHT - GROUND_RISE;
// Req 2.2, 2.8: sky and ground reach at least 2000 units past the view box.
const OVERSCAN = 2000;

export interface SceneIds {
  readonly sky: string;
  readonly halo: string;
  readonly moonBody: string;
  readonly moonBlur: string;
  readonly cloud: string;
  readonly sheen: string;
  readonly fall: string;
  readonly groundTexture: string;
  readonly stoneFill: string;
  readonly stoneShade: string;
  readonly stoneShadow: string;
  readonly stoneTexture: string;
  readonly fogRise: string;
  readonly graveGlow: string;
}

// Req 12.12: every id of the Scene starts with one id built from useId, so two Scenes never clash.
export function sceneIds(base: string): SceneIds {
  return {
    sky: `${base}-sky`,
    halo: `${base}-halo`,
    moonBody: `${base}-moon-body`,
    moonBlur: `${base}-moon-blur`,
    cloud: `${base}-cloud`,
    sheen: `${base}-sheen`,
    fall: `${base}-fall`,
    groundTexture: `${base}-ground-texture`,
    stoneFill: `${base}-stone-fill`,
    stoneShade: `${base}-stone-shade`,
    stoneShadow: `${base}-stone-shadow`,
    stoneTexture: `${base}-stone-texture`,
    fogRise: `${base}-fog-rise`,
    graveGlow: `${base}-grave-glow`,
  };
}

export function urlRef(id: string): string {
  return `url(#${id})`;
}

interface Branch {
  readonly d: string;
  readonly w: number;
}

// Req 2.7: two bare, twisted trees, each from 12 branch segments (trunk, limbs and twigs).
const LEFT_TREE: readonly Branch[] = [
  { d: 'M58 204 C62 182 54 162 60 142', w: 10 },
  { d: 'M60 142 C66 122 56 106 62 86', w: 8 },
  { d: 'M62 86 C64 68 58 52 66 32', w: 5.5 },
  { d: 'M60 132 C46 122 34 120 20 106', w: 5 },
  { d: 'M20 106 C14 100 10 94 8 84', w: 3 },
  { d: 'M34 120 C30 110 32 102 26 94', w: 2.5 },
  { d: 'M61 110 C76 102 90 100 104 86', w: 5 },
  { d: 'M104 86 C110 80 112 72 120 68', w: 3 },
  { d: 'M90 100 C96 92 94 84 100 76', w: 2.5 },
  { d: 'M63 72 C52 64 44 58 38 44', w: 3.5 },
  { d: 'M65 54 C76 48 82 40 90 36', w: 3 },
  { d: 'M66 32 C70 24 66 16 72 8', w: 2.5 },
];

const RIGHT_TREE: readonly Branch[] = [
  { d: 'M692 204 C686 182 696 162 688 138', w: 10 },
  { d: 'M688 138 C680 118 690 102 684 82', w: 8 },
  { d: 'M684 82 C682 64 690 48 682 28', w: 5 },
  { d: 'M690 130 C704 120 712 110 722 94', w: 5 },
  { d: 'M722 94 C726 86 724 78 730 70', w: 3 },
  { d: 'M686 114 C672 106 660 104 648 90', w: 5 },
  { d: 'M648 90 C640 84 638 76 630 72', w: 3 },
  { d: 'M660 104 C654 96 656 88 650 82', w: 2.5 },
  { d: 'M684 86 C672 78 666 68 656 62', w: 3.5 },
  { d: 'M682 52 C670 46 662 38 652 36', w: 3 },
  { d: 'M683 32 C690 24 686 14 694 6', w: 2.5 },
  { d: 'M670 76 C662 70 664 62 658 56', w: 2 },
];

const FAR_RIDGE = [142, 128, 138, 122, 134, 146, 130, 140, 126, 136, 148, 132, 140, 124, 134];
const NEAR_RIDGE = [170, 162, 172, 158, 168, 176, 164, 172, 160, 170, 178, 166, 172, 160, 168];
const GROUND_BUMPS = [0, -6, 4, -4, 6, -2, 4, -6, 2, -4];
const FAR_TREE_FOOT = [
  { x: 150, y: 152 },
  { x: 310, y: 146 },
  { x: 520, y: 150 },
  { x: 640, y: 146 },
];

// A far dead tree: one trunk and four twigs, drawn as one stroked path.
function farTreePath(x: number, base: number): string {
  return [
    `M${String(x)} ${String(base)} V${String(base - 34)}`,
    `M${String(x)} ${String(base - 14)} l-9 -10`,
    `M${String(x)} ${String(base - 20)} l8 -9`,
    `M${String(x)} ${String(base - 27)} l-6 -7`,
    `M${String(x)} ${String(base - 30)} l5 -6`,
  ].join(' ');
}

// Rolling hills along the horizon: one smooth ridge through the given heights, closed below.
function ridgePath(heights: readonly number[], width: number): string {
  const first = heights[0] ?? HORIZON_Y;
  const parts = [`M${String(-OVERSCAN)} ${String(HORIZON_Y + 10)}`, `V${String(first)}`, `H-40`];
  let previous = first;
  heights.forEach((height, index) => {
    if (index === 0) return;
    const x = -40 + index * 60;
    parts.push(
      `Q${String(x - 30)} ${String(Math.min(previous, height) - 8)} ${String(x)} ${String(height)}`,
    );
    previous = height;
  });
  parts.push(`H${String(width + OVERSCAN)}`, `V${String(HORIZON_Y + 10)}`, 'Z');
  return parts.join(' ');
}

// Req 2.7: a fence of pointed pickets, a thicker post with a ball every sixth one, two rails.
const PICKET_PITCH = 22;
const PICKET_COUNT = 36;
const PICKET_LEAN = [0, -3, 0, 2, 0, 0, 3, 0, -2, 0];

function picketPath(centre: number, top: number, bottom: number, half: number): string {
  const c = String(centre);
  return `M${String(centre - half)} ${String(bottom)} V${String(top + 9)} L${c} ${String(top)} L${String(centre + half)} ${String(top + 9)} V${String(bottom)} Z`;
}

function groundPath(top: number, width: number): string {
  const parts = [`M${String(-OVERSCAN)} ${String(top)}`, 'H-40'];
  const humps = Math.ceil((width + 80) / 80);
  for (let index = 0; index < humps; index += 1) {
    const x = -40 + index * 80;
    const bump = GROUND_BUMPS[index % GROUND_BUMPS.length] ?? 0;
    parts.push(`Q${String(x + 40)} ${String(top + bump)} ${String(x + 80)} ${String(top)}`);
  }
  parts.push(
    `H${String(width + OVERSCAN)}`,
    `V${String(top + OVERSCAN)}`,
    `H${String(-OVERSCAN)}`,
    'Z',
  );
  return parts.join(' ');
}

// Dead grass: two thin blades per clump along the top edge of the ground.
function tuftsPath(top: number): string {
  const parts: string[] = [];
  for (let clump = 0; clump < 24; clump += 1) {
    const x = -20 + clump * 34 + (clump % 3) * 5;
    const lift = 8 + ((clump * 5) % 7);
    const y = String(top + 2);
    parts.push(
      `M${String(x)} ${y} L${String(x + 1)} ${String(top - lift)} L${String(x + 4)} ${y} Z`,
      `M${String(x + 3)} ${y} L${String(x + 8)} ${String(top - lift + 4)} L${String(x + 8)} ${y} Z`,
    );
  }
  return parts.join(' ');
}

const TEXTURE_ALPHA_GRIT = '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.7 0 0 0 -0.62';
const TEXTURE_ALPHA_WASH = '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.2 0 0 0 -0.85';
const TEXTURE_ALPHA_VEIN = '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 1.6 0 0 -0.85';

interface DefsProps {
  readonly ids: SceneIds;
}

function BackdropDefs({ ids }: DefsProps): ReactElement {
  return (
    <defs>
      <linearGradient
        id={ids.sky}
        gradientUnits="userSpaceOnUse"
        x1="0"
        y1="0"
        x2="0"
        y2={HORIZON_Y}
      >
        <stop offset="0" className="graveyard__stop graveyard__stop--sky-top" />
        <stop offset="1" className="graveyard__stop graveyard__stop--sky-bottom" />
      </linearGradient>
      <radialGradient id={ids.halo}>
        <stop offset="0" className="graveyard__stop graveyard__stop--glow" stopOpacity="0.6" />
        <stop offset="0.35" className="graveyard__stop graveyard__stop--glow" stopOpacity="0.26" />
        <stop offset="1" className="graveyard__stop graveyard__stop--glow" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={ids.moonBody} cx="0.4" cy="0.38" r="0.7">
        <stop offset="0" className="graveyard__stop graveyard__stop--moon" />
        <stop offset="0.7" className="graveyard__stop graveyard__stop--moon" />
        <stop offset="1" className="graveyard__stop graveyard__stop--glow" />
      </radialGradient>
      <linearGradient id={ids.cloud}>
        <stop offset="0" className="graveyard__stop graveyard__stop--mist" stopOpacity="0" />
        <stop offset="0.5" className="graveyard__stop graveyard__stop--mist" stopOpacity="0.5" />
        <stop offset="1" className="graveyard__stop graveyard__stop--mist" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={ids.sheen} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" className="graveyard__stop graveyard__stop--mist" stopOpacity="0.18" />
        <stop offset="1" className="graveyard__stop graveyard__stop--mist" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={ids.fall} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" className="graveyard__stop graveyard__stop--dark" stopOpacity="0" />
        <stop offset="1" className="graveyard__stop graveyard__stop--dark" stopOpacity="0.7" />
      </linearGradient>
      {/* Req 20.7: the Module 2 fog rises from the ground: clear in the sky, thickest below. */}
      <linearGradient id={ids.fogRise} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" className="graveyard__stop graveyard__stop--grave-mist" stopOpacity="0" />
        <stop
          offset="0.45"
          className="graveyard__stop graveyard__stop--grave-mist"
          stopOpacity="0.35"
        />
        <stop offset="1" className="graveyard__stop graveyard__stop--grave-mist" stopOpacity="1" />
      </linearGradient>
      {/* Req 20.8: the cold light that leaks out of a haunted grave. */}
      <radialGradient id={ids.graveGlow}>
        <stop
          offset="0"
          className="graveyard__stop graveyard__stop--grave-glow"
          stopOpacity="0.7"
        />
        <stop offset="1" className="graveyard__stop graveyard__stop--grave-glow" stopOpacity="0" />
      </radialGradient>
      <filter id={ids.moonBlur} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="7" />
      </filter>
      <filter id={ids.groundTexture} colorInterpolationFilters="sRGB">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.025 0.09"
          numOctaves="3"
          seed="4"
          result="noise"
        />
        <feColorMatrix in="noise" type="matrix" values={TEXTURE_ALPHA_GRIT} result="alpha" />
        <feFlood className="graveyard__flood graveyard__flood--dark" result="paint" />
        <feComposite in="paint" in2="alpha" operator="in" result="speckle" />
        <feComposite in="speckle" in2="SourceAlpha" operator="in" />
      </filter>
      <linearGradient id={ids.stoneFill} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" className="graveyard__stop graveyard__stop--stone-top" />
        <stop offset="1" className="graveyard__stop graveyard__stop--stone-bottom" />
      </linearGradient>
      <linearGradient id={ids.stoneShade} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" className="graveyard__stop graveyard__stop--dark" stopOpacity="0.55" />
        <stop offset="0.55" className="graveyard__stop graveyard__stop--dark" stopOpacity="0" />
        <stop offset="1" className="graveyard__stop graveyard__stop--dark" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={ids.stoneShadow}>
        <stop offset="0" className="graveyard__stop graveyard__stop--dark" stopOpacity="0.85" />
        <stop offset="1" className="graveyard__stop graveyard__stop--dark" stopOpacity="0" />
      </radialGradient>
      <filter id={ids.stoneTexture} colorInterpolationFilters="sRGB">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.9"
          numOctaves="3"
          seed="7"
          result="grit"
        />
        <feColorMatrix in="grit" type="matrix" values={TEXTURE_ALPHA_GRIT} result="gritAlpha" />
        <feColorMatrix in="grit" type="matrix" values={TEXTURE_ALPHA_VEIN} result="veinAlpha" />
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.04 0.09"
          numOctaves="3"
          seed="21"
          result="wash"
        />
        <feColorMatrix in="wash" type="matrix" values={TEXTURE_ALPHA_WASH} result="washAlpha" />
        <feFlood className="graveyard__flood graveyard__flood--dark" result="dark" />
        <feComposite in="dark" in2="gritAlpha" operator="in" result="darkGrit" />
        <feComposite in="dark" in2="washAlpha" operator="in" result="darkWash" />
        <feFlood className="graveyard__flood graveyard__flood--light" result="light" />
        <feComposite in="light" in2="veinAlpha" operator="in" result="lightVein" />
        <feMerge result="texture">
          <feMergeNode in="darkWash" />
          <feMergeNode in="darkGrit" />
          <feMergeNode in="lightVein" />
        </feMerge>
        <feComposite in="texture" in2="SourceAlpha" operator="in" />
      </filter>
    </defs>
  );
}

interface MoonProps {
  readonly ids: SceneIds;
  readonly x: number;
  readonly y: number;
}

const MOON_RADIUS = 46;
const MOON_GLOW_RADIUS = 140;
const CRATERS = [
  { dx: -14, dy: -10, r: 9 },
  { dx: 10, dy: -18, r: 6 },
  { dx: 12, dy: 10, r: 12 },
  { dx: -16, dy: 16, r: 6 },
  { dx: 0, dy: 2, r: 5 },
];

// Req 2.5, 2.6, 20.3: a moon with a core of 46 units and a glow of 140. The Scene is still; the
// halo breathes in a stage layer of its own (GraveyardStage), so the Scene is painted once.
function Moon({ ids, x, y }: MoonProps): ReactElement {
  return (
    <g className="graveyard__layer graveyard__layer--moon graveyard__moon" aria-hidden="true">
      <g className="graveyard__moon-halo">
        <circle cx={x} cy={y} r={MOON_GLOW_RADIUS} fill={urlRef(ids.halo)} />
        <circle
          className="graveyard__moon-bloom"
          cx={x}
          cy={y}
          r={MOON_RADIUS + 10}
          filter={urlRef(ids.moonBlur)}
        />
      </g>
      <circle
        className="graveyard__moon-core"
        cx={x}
        cy={y}
        r={MOON_RADIUS}
        fill={urlRef(ids.moonBody)}
      />
      {CRATERS.map((crater) => (
        <circle
          key={`${String(crater.dx)}-${String(crater.dy)}`}
          className="graveyard__crater"
          cx={x + crater.dx}
          cy={y + crater.dy}
          r={crater.r}
        />
      ))}
      <ellipse
        cx={x - 10}
        cy={y + 14}
        rx="74"
        ry="5"
        fill={urlRef(ids.cloud)}
        className="graveyard__moon-cloud"
      />
      <ellipse
        cx={x + 22}
        cy={y - 14}
        rx="52"
        ry="3"
        fill={urlRef(ids.cloud)}
        className="graveyard__moon-cloud"
      />
    </g>
  );
}

export interface BackdropProps {
  readonly ids: SceneIds;
  readonly width: number;
  readonly height: number;
  readonly rows: number;
}

// Req 2.1, 2.12, 20.3: sky, stars, moon, trees, fence and ground, back to front, all still (the
// twinkle of 12 stars is a stage layer above). Every group is
// decoration, so every group carries aria-hidden="true".
export function Backdrop({ ids, width, height, rows }: BackdropProps): ReactElement {
  const stars = useMemo(() => starField(width, HORIZON_Y), [width]);
  const rowTops = Array.from({ length: rows }, (_, row) => (row + 1) * CELL_HEIGHT - GROUND_RISE);
  const pickets = Array.from({ length: PICKET_COUNT }, (_, index) => index);
  return (
    <>
      <BackdropDefs ids={ids} />
      <g className="graveyard__layer graveyard__layer--sky" aria-hidden="true">
        <rect
          x={-OVERSCAN}
          y={-OVERSCAN}
          width={width + 2 * OVERSCAN}
          height={height + 2 * OVERSCAN}
          fill={urlRef(ids.sky)}
        />
        <ellipse
          cx={Math.round(width * 0.6)}
          cy={HORIZON_Y}
          rx="520"
          ry="96"
          fill={urlRef(ids.halo)}
          fillOpacity="0.5"
        />
      </g>
      <g className="graveyard__layer graveyard__layer--stars" aria-hidden="true">
        {stars.map((star, index) => (
          <circle
            key={`star-${String(index)}`}
            className={
              star.twinkle ? 'graveyard__star graveyard__star--twinkle' : 'graveyard__star'
            }
            cx={star.x}
            cy={star.y}
            r={star.radius}
          />
        ))}
      </g>
      <Moon ids={ids} x={Math.round(width * 0.84)} y={58} />
      <g className="graveyard__layer graveyard__layer--trees" aria-hidden="true">
        <path className="graveyard__hills graveyard__hills--far" d={ridgePath(FAR_RIDGE, width)} />
        {FAR_TREE_FOOT.map((foot) => (
          <path key={foot.x} className="graveyard__far-tree" d={farTreePath(foot.x, foot.y)} />
        ))}
        <path
          className="graveyard__hills graveyard__hills--near"
          d={ridgePath(NEAR_RIDGE, width)}
        />
        {[LEFT_TREE, RIGHT_TREE].map((tree, treeIndex) => (
          <g
            key={treeIndex}
            className="graveyard__tree"
            // The right tree is drawn for a Scene 720 wide; it moves with the right edge.
            transform={
              treeIndex === 1 && width !== VIEW_WIDTH
                ? `translate(${String(width - VIEW_WIDTH)} 0)`
                : undefined
            }
          >
            {tree.map((branch) => (
              <path
                key={branch.d}
                className="graveyard__branch"
                d={branch.d}
                strokeWidth={branch.w}
              />
            ))}
          </g>
        ))}
      </g>
      <g className="graveyard__layer graveyard__layer--fence" aria-hidden="true">
        <rect
          className="graveyard__rail"
          x={-OVERSCAN}
          y={HORIZON_Y - 44}
          width={width + 2 * OVERSCAN}
          height="4"
        />
        <rect
          className="graveyard__rail"
          x={-OVERSCAN}
          y={HORIZON_Y - 22}
          width={width + 2 * OVERSCAN}
          height="4"
        />
        {pickets.map((index) => {
          const centre = -33 + index * PICKET_PITCH;
          const post = index % 6 === 0;
          const top = HORIZON_Y - (post ? 66 : 52 + ((index * 7) % 9));
          const lean = PICKET_LEAN[index % PICKET_LEAN.length] ?? 0;
          return (
            <g
              key={`picket-${String(index)}`}
              transform={
                lean === 0
                  ? undefined
                  : `rotate(${String(lean)} ${String(centre)} ${String(HORIZON_Y + 6)})`
              }
            >
              <path
                className="graveyard__picket"
                d={picketPath(centre, top, HORIZON_Y + 6, post ? 5 : 3)}
              />
              {post ? (
                <circle className="graveyard__picket" cx={centre} cy={top - 2} r="5" />
              ) : null}
            </g>
          );
        })}
      </g>
      <g className="graveyard__layer graveyard__layer--ground" aria-hidden="true">
        {rowTops.map((top, row) => {
          const last = row === rows - 1;
          return (
            <g key={`ground-${String(row)}`} className="graveyard__ground-row">
              <path className="graveyard__ground" d={groundPath(top, width)} />
              <rect x={-200} y={top} width={width + 400} height="60" fill={urlRef(ids.sheen)} />
              <rect
                x={-200}
                y={top}
                width={width + 400}
                height={CELL_HEIGHT}
                fill={urlRef(ids.fall)}
              />
              <rect
                className="graveyard__ground-texture"
                x={-200}
                y={top - 2}
                width={width + 400}
                height={last ? GROUND_RISE + 60 : CELL_HEIGHT}
                filter={urlRef(ids.groundTexture)}
              />
              <path className="graveyard__tufts" d={tuftsPath(top)} />
            </g>
          );
        })}
      </g>
    </>
  );
}
