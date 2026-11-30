import type { ReactElement } from 'react';
import './FogSheet.css';

// One recipe per mist layer and one for the ground fog. Every sheet is one rectangle whose alpha
// comes from fractal noise: feTurbulence makes the cloud, an alpha matrix (slope times the noise
// plus a bias) cuts it into patches, a composite keeps the fill inside the patches and a blur
// softens the edges.
export interface FogRecipe {
  readonly frequency: string; // baseFrequency "x y"
  readonly churnPeak: string; // baseFrequency at the middle of the Churn, at most 15 percent higher
  readonly octaves: number;
  readonly seed: number;
  readonly slope: string;
  readonly bias: string;
  readonly blur: number;
}

// Req 4.8, 4.9: layers 0 to 4, from the slowest and widest to the fastest and finest.
export const LAYER_RECIPES: readonly FogRecipe[] = [
  {
    frequency: '0.0060 0.0180',
    churnPeak: '0.00672 0.0198',
    octaves: 4,
    seed: 3,
    slope: '2.2',
    bias: '-0.80',
    blur: 4,
  },
  {
    frequency: '0.0075 0.0210',
    churnPeak: '0.0084 0.0231',
    octaves: 4,
    seed: 11,
    slope: '2.3',
    bias: '-0.84',
    blur: 4,
  },
  {
    frequency: '0.0090 0.0240',
    churnPeak: '0.01008 0.0264',
    octaves: 4,
    seed: 19,
    slope: '2.4',
    bias: '-0.88',
    blur: 3,
  },
  {
    frequency: '0.0110 0.0280',
    churnPeak: '0.01232 0.0308',
    octaves: 3,
    seed: 27,
    slope: '2.6',
    bias: '-0.95',
    blur: 3,
  },
  {
    frequency: '0.0130 0.0320',
    churnPeak: '0.01456 0.0352',
    octaves: 3,
    seed: 35,
    slope: '2.8',
    bias: '-1.02',
    blur: 2,
  },
];

// Req 4.13: the vertical frequency is more than 3 times the horizontal one, so the fog streaks.
export const GROUND_RECIPE: FogRecipe = {
  frequency: '0.012 0.05',
  churnPeak: '0.012 0.05',
  octaves: 4,
  seed: 43,
  slope: '3.0',
  bias: '-1.0',
  blur: 3,
};

export interface FogFilterProps {
  readonly id: string;
  readonly recipe: FogRecipe;
  // Req 4.16: seconds of one Churn cycle, or null for a still turbulence.
  readonly churnSeconds: number | null;
}

// Req 4.8, 4.9: turbulence, alpha matrix, composite "in" and a blur of 2 to 4 units.
export function FogFilter({ id, recipe, churnSeconds }: FogFilterProps): ReactElement {
  return (
    <filter id={id} x="-5%" y="-20%" width="110%" height="140%" colorInterpolationFilters="sRGB">
      <feTurbulence
        type="fractalNoise"
        baseFrequency={recipe.frequency}
        numOctaves={recipe.octaves}
        seed={recipe.seed}
        result="noise"
      >
        {churnSeconds === null ? null : (
          <animate
            attributeName="baseFrequency"
            values={`${recipe.frequency}; ${recipe.churnPeak}; ${recipe.frequency}`}
            keyTimes="0;0.5;1"
            calcMode="spline"
            keySplines="0.4 0 0.6 1;0.4 0 0.6 1"
            dur={`${String(churnSeconds)}s`}
            repeatCount="indefinite"
          />
        )}
      </feTurbulence>
      <feColorMatrix
        in="noise"
        type="matrix"
        values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${recipe.slope} 0 0 0 ${recipe.bias}`}
        result="alpha"
      />
      <feComposite in="SourceGraphic" in2="alpha" operator="in" result="patches" />
      <feGaussianBlur in="patches" stdDeviation={recipe.blur} />
    </filter>
  );
}

export interface FadeMaskProps {
  readonly id: string;
  readonly gradientId: string;
  // Where the fade from clear (top) to solid ends, from 0 to 1 of the rectangle height.
  readonly solidFrom: number;
}

// Req 4.13: a mask with a vertical gradient that fades the top edge of a sheet, so no straight
// edge shows. Its coordinates are fractions of the masked rectangle.
export function FadeMask({ id, gradientId, solidFrom }: FadeMaskProps): ReactElement {
  return (
    <>
      <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" className="fog-stop" stopOpacity="0" />
        <stop offset={solidFrom} className="fog-stop" stopOpacity="1" />
        <stop offset="1" className="fog-stop" stopOpacity="1" />
      </linearGradient>
      <mask
        id={id}
        className="fog-mask"
        maskUnits="objectBoundingBox"
        maskContentUnits="objectBoundingBox"
        x="0"
        y="0"
        width="1"
        height="1"
      >
        <rect x="0" y="0" width="1" height="1" fill={`url(#${gradientId})`} />
      </mask>
    </>
  );
}

export interface FogRectProps {
  readonly filterId: string;
  readonly maskId: string;
  readonly className: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  // The value of data-motion when the rectangle itself is animated.
  readonly motion?: string;
}

export function FogRect({
  filterId,
  maskId,
  className,
  x,
  y,
  width,
  height,
  motion,
}: FogRectProps): ReactElement {
  return (
    <rect
      className={`fog-sheet ${className}`}
      data-motion={motion}
      x={x}
      y={y}
      width={width}
      height={height}
      filter={`url(#${filterId})`}
      mask={`url(#${maskId})`}
    />
  );
}

export interface FogSheetProps extends FogRectProps {
  readonly recipe: FogRecipe;
  readonly churnSeconds: number | null;
}

// Req 4.8, 4.9: one Fog_Sheet is one rectangle with its own filter.
export function FogSheet({ recipe, churnSeconds, ...rect }: FogSheetProps): ReactElement {
  return (
    <>
      <defs>
        <FogFilter id={rect.filterId} recipe={recipe} churnSeconds={churnSeconds} />
      </defs>
      <FogRect {...rect} />
    </>
  );
}
