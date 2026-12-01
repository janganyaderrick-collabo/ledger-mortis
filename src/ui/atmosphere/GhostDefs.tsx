import type { ReactElement } from 'react';
import './GhostFigure.css';

// Height of the box that every ghost is drawn in. The gradients below are laid over this box in
// user space, so the body, the hem tears and the wisps of one ghost share one fade.
export const FIGURE_HEIGHT = 96;

export interface GhostIds {
  readonly shroud: string;
  readonly rim: string;
  readonly fold: string;
  readonly wisp: string;
  readonly socket: string;
  readonly hollow: string;
  readonly pocket: string;
  readonly tatter: string;
}

// Req 12.12: every id starts with one base that the caller builds from useId, so two svg elements
// on one page never share an id.
export function ghostIds(base: string): GhostIds {
  return {
    shroud: `${base}-shroud`,
    rim: `${base}-rim`,
    fold: `${base}-fold`,
    wisp: `${base}-wisp`,
    socket: `${base}-socket`,
    hollow: `${base}-hollow`,
    pocket: `${base}-pocket`,
    tatter: `${base}-tatter`,
  };
}

export function urlOf(id: string): string {
  return `url(#${id})`;
}

export interface GhostDefsProps {
  readonly ids: GhostIds;
  // Req 4.17: false in the "minimal" tier, which drops the turbulence and the displacement and
  // keeps the glow.
  readonly displace: boolean;
}

// Req 5.2, 5.14 to 5.16: the gradients and the one shared "tatter" filter of every ghost in an svg.
export function GhostDefs({ ids, displace }: GhostDefsProps): ReactElement {
  const bottom = String(FIGURE_HEIGHT);
  return (
    <defs>
      {/* Req 5.15: opacity 0.85 at the head, 0.6 at 45 percent of the height, 0 at the tail end. */}
      <linearGradient
        id={ids.shroud}
        gradientUnits="userSpaceOnUse"
        x1="0"
        y1="0"
        x2="0"
        y2={bottom}
      >
        <stop offset="0" className="ghost-stop ghost-stop--shroud-top" stopOpacity="0.85" />
        <stop offset="0.45" className="ghost-stop ghost-stop--shroud-mid" stopOpacity="0.6" />
        <stop offset="1" className="ghost-stop ghost-stop--shroud-bottom" stopOpacity="0" />
      </linearGradient>
      {/* A thin cold rim along the edges of the cloth, strongest at the head. */}
      <linearGradient id={ids.rim} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="84">
        <stop offset="0" className="ghost-stop ghost-stop--shroud-top" stopOpacity="0.85" />
        <stop offset="1" className="ghost-stop ghost-stop--shroud-top" stopOpacity="0" />
      </linearGradient>
      {/* Folds of the cloth: dark lines that fade out before the hem. */}
      <linearGradient id={ids.fold} gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="84">
        <stop offset="0" className="ghost-stop ghost-stop--fold" stopOpacity="0.4" />
        <stop offset="1" className="ghost-stop ghost-stop--fold" stopOpacity="0" />
      </linearGradient>
      {/* Wisps and hair strands: 0.7 where they start, 0 at the end of the tail. */}
      <linearGradient id={ids.wisp} gradientUnits="userSpaceOnUse" x1="0" y1="6" x2="0" y2="106">
        <stop offset="0" className="ghost-stop ghost-stop--shroud-top" stopOpacity="0.7" />
        <stop offset="1" className="ghost-stop ghost-stop--shroud-bottom" stopOpacity="0" />
      </linearGradient>
      {/* Req 5.16: the cold glow inside a dark eye socket. */}
      <radialGradient id={ids.socket}>
        <stop offset="0" className="ghost-stop ghost-stop--socket" stopOpacity="0.8" />
        <stop offset="0.55" className="ghost-stop ghost-stop--socket" stopOpacity="0.3" />
        <stop offset="1" className="ghost-stop ghost-stop--socket" stopOpacity="0" />
      </radialGradient>
      {/* The hollow of the face: dark in the middle, soft at the edge. */}
      <radialGradient id={ids.hollow}>
        <stop offset="0" className="ghost-stop ghost-stop--ink" stopOpacity="0.7" />
        <stop offset="0.6" className="ghost-stop ghost-stop--ink" stopOpacity="0.4" />
        <stop offset="1" className="ghost-stop ghost-stop--ink" stopOpacity="0" />
      </radialGradient>
      {/* Req 4.14: the Ghost_Pocket, a patch of thicker mist that moves with a roaming Ghost. */}
      <radialGradient id={ids.pocket}>
        <stop offset="0" className="ghost-stop ghost-stop--mist" stopOpacity="0.35" />
        <stop offset="1" className="ghost-stop ghost-stop--mist" stopOpacity="0" />
      </radialGradient>
      {/* Req 5.15, 5.16: the torn edge (turbulence drives a displacement map) and the soft outer
          glow in the ghost colour (blur 6, boosted, flooded, merged under the torn cloth). */}
      <filter
        id={ids.tatter}
        x="-30%"
        y="-10%"
        width="160%"
        height="150%"
        colorInterpolationFilters="sRGB"
      >
        {displace ? (
          <>
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.035 0.07"
              numOctaves={2}
              seed={5}
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={6}
              xChannelSelector="R"
              yChannelSelector="G"
              result="torn"
            />
          </>
        ) : null}
        <feGaussianBlur in={displace ? 'torn' : 'SourceGraphic'} stdDeviation={6} result="blur" />
        <feComponentTransfer in="blur" result="boost">
          <feFuncA type="linear" slope={1.8} />
        </feComponentTransfer>
        <feFlood className="ghost-flood" floodOpacity="0.55" result="tint" />
        <feComposite in="tint" in2="boost" operator="in" result="glow" />
        <feMerge>
          <feMergeNode in="glow" />
          <feMergeNode in={displace ? 'torn' : 'SourceGraphic'} />
        </feMerge>
      </filter>
    </defs>
  );
}
