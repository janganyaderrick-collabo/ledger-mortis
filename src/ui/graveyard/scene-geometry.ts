// Pure geometry of the layered graveyard stage (owner revision 6). The Scene is drawn as a stack
// of layers that share one box; a moving part (a Ghost, a sheet of mist) lives in its own layer
// placed in percent of that box, so the browser can move it without painting the Scene again.
// No React, no DOM, no clock, no randomness.

export interface SceneBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

// A box in percent of the Scene: left, top, width and height, rounded to 0.01.
export interface PercentBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

function hundredths(value: number): number {
  return Math.round(value * 100) / 100;
}

function positive(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 1;
}

// Req 20.2: where a layer box sits in the stage, in percent of the Scene width and height.
export function percentBox(box: SceneBox, sceneWidth: number, sceneHeight: number): PercentBox {
  const width = positive(sceneWidth);
  const height = positive(sceneHeight);
  return {
    left: hundredths((box.x * 100) / width),
    top: hundredths((box.y * 100) / height),
    width: hundredths((box.width * 100) / width),
    height: hundredths((box.height * 100) / height),
  };
}

// Req 20.4: the box of one Ghost layer around its home (the top middle of the figure). The figure
// is at most about 50 units wide and 110 tall with its glow, so this box holds it with room for the
// glow, the mist pocket and the sway.
export const GHOST_BOX_WIDTH = 160;
export const GHOST_BOX_HEIGHT = 170;
const GHOST_BOX_ABOVE = 30;

export function ghostBox(homeX: number, homeY: number): SceneBox {
  return {
    x: homeX - GHOST_BOX_WIDTH / 2,
    y: homeY - GHOST_BOX_ABOVE,
    width: GHOST_BOX_WIDTH,
    height: GHOST_BOX_HEIGHT,
  };
}

// Req 20.4: a distance in Scene units as a percent of the Ghost layer width or height, which is
// what a CSS translate in percent of the layer itself needs. Rounded to 0.1.
export function layerPercent(distance: number, boxSize: number): number {
  if (!Number.isFinite(distance)) return 0;
  return Math.round((distance * 1000) / positive(boxSize)) / 10;
}

// Req 20.5: Ghosts rise from their graves one by one after the graveyard appears. The first rises
// after the stage has faded in; each next one 0.45 seconds later, and never later than 4.8 s.
export const FIRST_RISE_SECONDS = 1.2;
const RISE_STEP_SECONDS = 0.45;
const LAST_RISE_SECONDS = 4.8;

export function riseDelaySeconds(order: number): number {
  const whole = Number.isFinite(order) && order > 0 ? Math.floor(order) : 0;
  const delay = FIRST_RISE_SECONDS + whole * RISE_STEP_SECONDS;
  return Math.round(Math.min(delay, LAST_RISE_SECONDS) * 100) / 100;
}

// Req 20.6: the moon bleeds when the latest month spent more than the budget. Both amounts are
// integer minor units; a budget below 1 counts as 1, as in fogLevel.
export function isBloodMoon(latestMonthTotal: number, budgetMinor: number): boolean {
  const budget = budgetMinor < 1 ? 1 : budgetMinor;
  return latestMonthTotal > budget;
}
