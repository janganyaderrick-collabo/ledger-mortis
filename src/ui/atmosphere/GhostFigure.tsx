import type { CSSProperties, ReactElement } from 'react';
import { DEPTH_TABLE } from './ghost-depth';
import type { GhostDepth } from './ghost-depth';
import type { GhostVariant } from './ghost-variant';
import { urlOf } from './GhostDefs';
import type { GhostIds } from './GhostDefs';
import './GhostFigure.css';

// One film-style ghost, drawn in a box of 60 by 96 units: a tattered translucent shroud with a
// torn hem and trailing wisps that fade to nothing, a hollow face with dark eye sockets and a
// gaping mouth, a cold glow in the sockets and a soft outer glow (the shared "tatter" filter of
// GhostDefs). The Scene, the Landing_Backdrop and the Guide_Ghost all draw it, so that a ghost
// looks the same everywhere. It is decoration: the caller labels the group around it.

// Half of the 60 unit box: the figure is centred on x = 0 and hangs from y = 0.
const HALF_WIDTH = 30;
// How large one figure is in the Scene at 100 percent (Req 5.13 to 5.21 scale it from here).
const BASE_SCALE = 0.7;

// Req 5.15: the hem is a row of ragged tears. Each tear hangs from the hem line, tip to a lean
// position inside its slot, with a depth from 6 to 22 units and never the same depth twice in a row.
interface HemSpec {
  readonly left: number;
  readonly right: number;
  readonly y: number;
  readonly depths: readonly number[];
  readonly leans: readonly number[];
}

// Req 5.15: a trailing wisp: a thin blade that starts inside the cloth and tapers to a point.
interface WispSpec {
  readonly x0: number;
  readonly y0: number;
  readonly cx: number;
  readonly cy: number;
  readonly x1: number;
  readonly y1: number;
}

interface HairSpec extends WispSpec {
  readonly width: number;
}

interface SocketSpec {
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
}

// Req 5.14: two dark eye sockets (rx 4 to 5, ry 6 to 8) and a gaping mouth (at least 10 tall,
// at least 16 for the lady), inside a hollow of soft darkness. The tilt turns the head.
interface FaceSpec {
  readonly hollow: SocketSpec;
  readonly sockets: readonly [SocketSpec, SocketSpec];
  readonly mouth: SocketSpec;
  readonly tilt: number;
  readonly tiltOriginY: number;
}

interface VariantArt {
  // The silhouette of the body (closed, ending on the hem line).
  readonly body: string;
  // Parts that are drawn in the same shroud fill, mirrored for the second one (sleeves, arms).
  readonly arms: readonly string[];
  // The head, drawn tilted together with the face (the lady only).
  readonly head: string | null;
  readonly hem: HemSpec;
  readonly wisps: readonly WispSpec[];
  readonly hair: readonly HairSpec[];
  readonly folds: readonly string[];
  // Cold light along the edges of the cloth, strongest at the head.
  readonly rims: readonly string[];
  readonly face: FaceSpec;
}

const VARIANT_ART: Readonly<Record<GhostVariant, VariantArt>> = {
  // A pointed hood and a long cloak that flares to 56 units at the hem, no visible arms.
  wraith: {
    body: 'M30 2 C24 6 16 12 14 22 C12 30 14 38 10 50 C7 60 4 68 2 76 L58 76 C56 68 53 60 50 50 C46 38 48 30 46 22 C44 12 36 6 30 2 Z',
    arms: [],
    head: null,
    hem: {
      left: 2,
      right: 58,
      y: 76,
      depths: [14, 8, 20, 11, 22, 7, 17, 12],
      leans: [0.35, 0.6, 0.4, 0.7, 0.3, 0.55, 0.45, 0.65],
    },
    wisps: [
      { x0: 14, y0: 62, cx: 6, cy: 84, x1: 9, y1: 104 },
      { x0: 30, y0: 66, cx: 36, cy: 88, x1: 28, y1: 108 },
      { x0: 46, y0: 60, cx: 54, cy: 82, x1: 51, y1: 102 },
    ],
    hair: [],
    folds: ['M22 32 C20 46 14 60 8 74', 'M30 40 C30 54 30 64 30 76', 'M38 32 C40 46 46 60 52 74'],
    rims: [
      'M30 2 C24 6 16 12 14 22 C12 30 14 38 10 50 C7 60 4 68 2 76',
      'M30 2 C36 6 44 12 46 22 C48 30 46 38 50 50 C53 60 56 68 58 76',
      'M17 22 C17 12 24 7 30 7 C36 7 43 12 43 22 C43 36 38 44 30 44 C22 44 17 36 17 22 Z',
    ],
    face: {
      hollow: { cx: 30, cy: 28, rx: 12, ry: 19 },
      sockets: [
        { cx: 24, cy: 22, rx: 4.5, ry: 7 },
        { cx: 36, cy: 22, rx: 4.5, ry: 7 },
      ],
      mouth: { cx: 30, cy: 35, rx: 4.5, ry: 6.5 },
      tilt: 0,
      tiltOriginY: 30,
    },
  },
  // A round head, narrow shoulders and two raised arms with three tattered tips each.
  spectre: {
    body: 'M30 5 C37 5 43 10 43 18 C43 25 40 29 38 32 C42 34 45 40 47 50 C49 60 52 70 54 80 L6 80 C8 70 11 60 13 50 C15 40 18 34 22 32 C20 29 17 25 17 18 C17 10 23 5 30 5 Z',
    arms: [
      'M40 36 C46 33 50 28 51 21 L49 12 L52 17 L53.5 7 L55 16 L58 10 L57 21 C57 29 53 38 47 44 Z',
    ],
    head: null,
    hem: {
      left: 6,
      right: 54,
      y: 80,
      depths: [12, 20, 7, 16, 10, 22, 13],
      leans: [0.4, 0.65, 0.3, 0.55, 0.7, 0.35, 0.5],
    },
    wisps: [
      { x0: 12, y0: 62, cx: 4, cy: 86, x1: 8, y1: 106 },
      { x0: 24, y0: 68, cx: 20, cy: 90, x1: 25, y1: 108 },
      { x0: 38, y0: 68, cx: 42, cy: 90, x1: 36, y1: 108 },
      { x0: 50, y0: 62, cx: 56, cy: 86, x1: 52, y1: 104 },
    ],
    hair: [],
    folds: ['M24 36 C21 50 16 64 10 78', 'M30 40 C31 54 30 66 30 80', 'M36 36 C39 50 44 64 50 78'],
    rims: [
      'M30 5 C23 5 17 10 17 18 C17 25 20 29 22 32 C18 34 15 40 13 50 C11 60 8 70 6 80',
      'M30 5 C37 5 43 10 43 18 C43 25 40 29 38 32 C42 34 45 40 47 50 C49 60 52 70 54 80',
    ],
    face: {
      hollow: { cx: 30, cy: 19, rx: 12, ry: 15 },
      sockets: [
        { cx: 24, cy: 17, rx: 4.5, ry: 7 },
        { cx: 36, cy: 17, rx: 4.5, ry: 7 },
      ],
      mouth: { cx: 30, cy: 29, rx: 5, ry: 6.5 },
      tilt: 0,
      tiltOriginY: 30,
    },
  },
  // Six long strands of hair, a long gown and a head tilted by 8 degrees, wailing.
  lady: {
    body: 'M24 28 C22 32 21 36 19 44 C15 56 9 68 4 80 L56 80 C51 68 45 56 41 44 C39 36 38 32 36 28 Z',
    arms: ['M22 34 C14 44 10 56 7 68 L10 64 L12 72 L15 63 C16 53 19 46 24 40 Z'],
    head: 'M19 18 C19 8 24 2 30 2 C36 2 41 8 41 18 C41 28 36 34 30 34 C24 34 19 28 19 18 Z',
    hem: {
      left: 4,
      right: 56,
      y: 80,
      depths: [10, 18, 7, 21, 12, 16, 8, 22, 14],
      leans: [0.4, 0.55, 0.35, 0.65, 0.5, 0.3, 0.6, 0.45, 0.7],
    },
    wisps: [
      { x0: 13, y0: 62, cx: 6, cy: 84, x1: 9, y1: 104 },
      { x0: 24, y0: 66, cx: 18, cy: 88, x1: 22, y1: 108 },
      { x0: 32, y0: 64, cx: 36, cy: 86, x1: 31, y1: 108 },
      { x0: 42, y0: 66, cx: 48, cy: 88, x1: 45, y1: 106 },
      { x0: 50, y0: 62, cx: 56, cy: 84, x1: 53, y1: 102 },
    ],
    hair: [
      { x0: 21, y0: 10, cx: 9, cy: 34, x1: 8, y1: 70, width: 2.4 },
      { x0: 20, y0: 16, cx: 13, cy: 40, x1: 15, y1: 64, width: 2 },
      { x0: 23, y0: 7, cx: 15, cy: 28, x1: 21, y1: 56, width: 2 },
      { x0: 39, y0: 10, cx: 51, cy: 34, x1: 52, y1: 70, width: 2.4 },
      { x0: 40, y0: 16, cx: 47, cy: 40, x1: 45, y1: 64, width: 2 },
      { x0: 37, y0: 7, cx: 45, cy: 28, x1: 39, y1: 56, width: 2 },
    ],
    folds: ['M26 38 C24 52 18 66 12 78', 'M30 42 C30 56 30 68 30 80', 'M34 38 C36 52 42 66 48 78'],
    rims: [
      'M24 28 C22 32 21 36 19 44 C15 56 9 68 4 80',
      'M36 28 C38 32 39 36 41 44 C45 56 51 68 56 80',
    ],
    face: {
      hollow: { cx: 30, cy: 20, rx: 11, ry: 17 },
      sockets: [
        { cx: 25, cy: 13, rx: 4, ry: 8 },
        { cx: 35, cy: 13, rx: 4, ry: 8 },
      ],
      mouth: { cx: 30, cy: 30, rx: 5, ry: 9 },
      tilt: 8,
      tiltOriginY: 34,
    },
  },
};

function round(value: number): string {
  return String(Math.round(value * 10) / 10);
}

// Req 5.15: the torn hem as separate tears, so that each one can be counted and drawn on its own.
function hemTears(spec: HemSpec): string[] {
  const width = (spec.right - spec.left) / spec.depths.length;
  return spec.depths.map((depth, index) => {
    const start = spec.left + index * width;
    const end = start + width;
    const tip = start + width * (spec.leans[index] ?? 0.5);
    const top = spec.y - 0.8;
    const belly = spec.y + depth * 0.55;
    return [
      `M${round(start)} ${round(top)}`,
      `Q${round(start + (tip - start) * 0.2)} ${round(belly)} ${round(tip)} ${round(spec.y + depth)}`,
      `Q${round(end - (end - tip) * 0.2)} ${round(belly)} ${round(end)} ${round(top)} Z`,
    ].join(' ');
  });
}

// A thin blade from (x0, y0) to a point at (x1, y1), as wide as w0 at the start and w1 at the end.
function blade(spec: WispSpec, w0: number, w1: number): string {
  const middle = (w0 + w1) / 4;
  return [
    `M${round(spec.x0 - w0 / 2)} ${round(spec.y0)}`,
    `Q${round(spec.cx - middle)} ${round(spec.cy)} ${round(spec.x1 - w1 / 2)} ${round(spec.y1)}`,
    `L${round(spec.x1 + w1 / 2)} ${round(spec.y1)}`,
    `Q${round(spec.cx + middle)} ${round(spec.cy)} ${round(spec.x0 + w0 / 2)} ${round(spec.y0)} Z`,
  ].join(' ');
}

// Req 5.15: the length of a wisp along its curve (a quadratic curve, measured in 12 steps).
function wispLength(spec: WispSpec): number {
  let length = 0;
  let previousX = spec.x0;
  let previousY = spec.y0;
  for (let step = 1; step <= 12; step += 1) {
    const t = step / 12;
    const keep = 1 - t;
    const x = keep * keep * spec.x0 + 2 * keep * t * spec.cx + t * t * spec.x1;
    const y = keep * keep * spec.y0 + 2 * keep * t * spec.cy + t * t * spec.y1;
    length += Math.hypot(x - previousX, y - previousY);
    previousX = x;
    previousY = y;
  }
  return Math.round(length);
}

// The names of CSS custom properties are not part of CSSProperties, so one cast lives here.
export function cssVars(values: Readonly<Record<string, string>>): CSSProperties {
  return values as CSSProperties;
}

// Req 5.20, 5.21: the scale of one figure: the base scale times the depth size times ghostScalePercent.
function figureScale(scalePercent: number, depth: GhostDepth): number {
  return (BASE_SCALE * scalePercent * DEPTH_TABLE[depth].sizePercent) / 10000;
}

// Half of the drawn width of a figure in Scene units, so that a roaming Ghost can stop with its
// far side inside the edge of the view box (Req 5.6).
export function figureHalfWidth(scalePercent: number, depth: GhostDepth): number {
  return HALF_WIDTH * figureScale(scalePercent, depth);
}

interface FaceProps {
  readonly face: FaceSpec;
  readonly ids: GhostIds;
  readonly pulseSeconds: number | undefined;
}

// Req 5.2, 5.3, 5.14, 5.16: the hollow face. The sockets and their glow sit in one group with the
// class graveyard__ghost-eye; the glow of both sockets pulses together, slowly.
function Face({ face, ids, pulseSeconds }: FaceProps): ReactElement {
  const pulsing = pulseSeconds !== undefined;
  return (
    <g
      className="ghost-face"
      transform={
        face.tilt === 0 ? undefined : `rotate(${String(face.tilt)} 30 ${String(face.tiltOriginY)})`
      }
    >
      <ellipse
        className="ghost-hollow"
        cx={face.hollow.cx}
        cy={face.hollow.cy}
        rx={face.hollow.rx}
        ry={face.hollow.ry}
        fill={urlOf(ids.hollow)}
      />
      {face.sockets.map((socket, index) => (
        <path
          key={socket.cx}
          className="ghost-cheek"
          d={`M${round(socket.cx - 3.2)} ${round(socket.cy + socket.ry + 1.2)} Q${round(socket.cx)} ${round(socket.cy + socket.ry + 4.6)} ${round(socket.cx + (index === 0 ? 2.6 : 3.2))} ${round(socket.cy + socket.ry + 1.2)}`}
        />
      ))}
      <g className="graveyard__ghost-eye">
        {face.sockets.map((socket, index) => (
          <ellipse
            key={socket.cx}
            className="ghost-socket"
            cx={socket.cx}
            cy={socket.cy}
            rx={socket.rx}
            ry={socket.ry}
            transform={`rotate(${index === 0 ? '8' : '-8'} ${String(socket.cx)} ${String(socket.cy)})`}
          />
        ))}
        <g
          className={
            pulsing ? 'ghost-socket-glows ghost-socket-glows--pulse' : 'ghost-socket-glows'
          }
          data-motion={pulsing ? 'socket-glow' : undefined}
          style={pulsing ? cssVars({ '--pulse-period': `${String(pulseSeconds)}s` }) : undefined}
        >
          {face.sockets.map((socket) => (
            <circle
              key={socket.cx}
              className="ghost-socket-glow"
              cx={socket.cx}
              cy={socket.cy + 0.5}
              r={round(socket.rx * 0.85)}
              fill={urlOf(ids.socket)}
            />
          ))}
        </g>
      </g>
      <ellipse
        className="ghost-mouth"
        cx={face.mouth.cx}
        cy={face.mouth.cy}
        rx={face.mouth.rx}
        ry={face.mouth.ry}
      />
    </g>
  );
}

export interface GhostFigureProps {
  readonly ids: GhostIds;
  readonly variant: GhostVariant;
  readonly depth: GhostDepth;
  // Req 5.21: ghostScalePercent for a Ghost in the Scene; 100 draws the figure at its base size.
  readonly scalePercent: number;
  // Req 5.19: seconds of one sway; leave it out for a figure that does not sway.
  readonly swaySeconds?: number;
  // Req 5.3: seconds of one Socket_Glow pulse; leave it out for a still glow.
  readonly pulseSeconds?: number;
  // Req 5.17: an Echo_Trail is the shroud only, with no face, no filter and no sway.
  readonly echo?: boolean;
}

// Req 5.2, 5.13 to 5.16, 5.19, 5.20: one ghost, centred on x = 0 and hanging from y = 0.
export function GhostFigure({
  ids,
  variant,
  depth,
  scalePercent,
  swaySeconds,
  pulseSeconds,
  echo = false,
}: GhostFigureProps): ReactElement {
  const art = VARIANT_ART[variant];
  const scale = figureScale(scalePercent, depth);
  const swaying = swaySeconds !== undefined && !echo;
  return (
    <g
      className={`ghost-figure ghost-figure--${variant} ghost-depth--${depth}${echo ? ' ghost-figure--echo' : ''}`}
      transform={`translate(${round(-HALF_WIDTH * scale)} 0) scale(${String(Math.round(scale * 1000) / 1000)})`}
      aria-hidden="true"
    >
      <g
        className={swaying ? 'ghost-sway' : undefined}
        data-motion={swaying ? 'sway' : undefined}
        style={swaying ? cssVars({ '--sway-period': `${String(swaySeconds)}s` }) : undefined}
      >
        <g className="ghost-shroud" filter={echo ? undefined : urlOf(ids.tatter)}>
          <path className="ghost-body" d={art.body} fill={urlOf(ids.shroud)} />
          {art.arms.map((arm) => (
            <g key={arm}>
              <path className="ghost-arm" d={arm} fill={urlOf(ids.shroud)} />
              <path
                className="ghost-arm"
                d={arm}
                fill={urlOf(ids.shroud)}
                transform="translate(60 0) scale(-1 1)"
              />
            </g>
          ))}
          {hemTears(art.hem).map((tear) => (
            <path key={tear} className="ghost-tear" d={tear} fill={urlOf(ids.shroud)} />
          ))}
          {art.wisps.map((wisp) => (
            <path
              key={wisp.x0}
              className="ghost-wisp"
              d={blade(wisp, 3, 0.5)}
              data-length={wispLength(wisp)}
              fill={urlOf(ids.wisp)}
            />
          ))}
          {art.hair.map((strand) => (
            <path
              key={strand.x0}
              className="ghost-hair"
              d={blade(strand, strand.width, 0.5)}
              fill={urlOf(ids.wisp)}
            />
          ))}
          {art.head === null ? null : (
            <g transform={`rotate(${String(art.face.tilt)} 30 ${String(art.face.tiltOriginY)})`}>
              <path className="ghost-head" d={art.head} fill={urlOf(ids.shroud)} />
              <path className="ghost-rim" d={art.head} stroke={urlOf(ids.rim)} />
            </g>
          )}
          {echo
            ? null
            : art.folds.map((fold) => (
                <path key={fold} className="ghost-fold" d={fold} stroke={urlOf(ids.fold)} />
              ))}
          {echo
            ? null
            : art.rims.map((rim) => (
                <path key={rim} className="ghost-rim" d={rim} stroke={urlOf(ids.rim)} />
              ))}
        </g>
        {echo ? null : <Face face={art.face} ids={ids} pulseSeconds={pulseSeconds} />}
      </g>
    </g>
  );
}
