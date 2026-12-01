import { useEffect, useId, useMemo, useRef } from 'react';
import type { ReactElement } from 'react';
import { useReducedMotion } from '../atmosphere/use-reduced-motion';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  anchorPoint,
  answerAnchor,
  boardGlyphs,
  spellPlan,
} from './spirit-board';
import type { Anchor, Answer, BoardPoint } from './spirit-board';
import './SpiritBoard.css';

// The talking board on the séance table. When the realm opens, the planchette slides by itself
// and spells the message letter by letter, the letters burn into the top of the board, and then
// it turns to point at the visitor. While the visitor pastes, it slides to YES when the board can
// read the text and to NO when it cannot. Everything here is decoration: the board and the
// planchette are aria-hidden, and one visually hidden sentence says what the board spells.

// The spelling starts when the gate entrance has opened and the candles have caught.
export const SPELL_DELAY_SECONDS = 3.2;
const ANSWER_MS = 1100;

function driftTransform(point: BoardPoint): string {
  return `translate(${String(point.x)}%, ${String(point.y)}%)`;
}

function turnTransform(tilt: number, turn: number): string {
  return `translate(-50%, -55%) rotate(${String(tilt + turn)}deg)`;
}

const canAnimate = (element: Element | null): element is HTMLElement =>
  element instanceof HTMLElement && typeof element.animate === 'function';

function BoardArt({ base }: { readonly base: string }): ReactElement {
  const rays = Array.from({ length: 12 }, (_, index) => index * 30);
  return (
    <svg
      className="spirit-board__art"
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${String(BOARD_WIDTH)} ${String(BOARD_HEIGHT)}`}
    >
      <defs>
        <linearGradient id={`${base}-wood`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className="board-stop--wood-light" />
          <stop offset="1" className="board-stop--wood-dark" />
        </linearGradient>
        <radialGradient id={`${base}-burn`} cx="0.5" cy="0.5" r="0.7">
          <stop offset="0.55" className="board-stop--ink" stopOpacity="0" />
          <stop offset="1" className="board-stop--ink" stopOpacity="0.75" />
        </radialGradient>
      </defs>
      <rect width={BOARD_WIDTH} height={BOARD_HEIGHT} rx="70" fill={`url(#${base}-wood)`} />
      <path
        className="spirit-board__grain"
        d="M0 120C400 90 900 150 1600 110M0 260C500 230 1000 290 1600 250M0 420C420 400 1100 450 1600 410M0 600C500 570 1000 640 1600 590M0 780C450 750 1050 810 1600 770M0 920C600 900 1000 950 1600 915"
      />
      <rect width={BOARD_WIDTH} height={BOARD_HEIGHT} rx="70" fill={`url(#${base}-burn)`} />
      <rect
        className="spirit-board__frame"
        x="34"
        y="34"
        width={BOARD_WIDTH - 68}
        height={BOARD_HEIGHT - 68}
        rx="48"
      />
      <rect
        className="spirit-board__frame spirit-board__frame--thin"
        x="54"
        y="54"
        width={BOARD_WIDTH - 108}
        height={BOARD_HEIGHT - 108}
        rx="34"
      />

      {/* The sun with a face, beside YES. */}
      <g transform="translate(205 190)">
        {rays.map((degrees) => (
          <path
            key={degrees}
            className="spirit-board__ink"
            d="M-9 -64L0 -96L9 -64Z"
            transform={`rotate(${String(degrees)})`}
          />
        ))}
        <circle className="spirit-board__ink-line" r="56" />
        <path
          className="spirit-board__ink-line"
          d="M-26 -10Q-18 -20 -8 -10M8 -10Q18 -20 26 -10M-24 18Q0 40 24 18"
        />
      </g>
      {/* The crescent moon, beside NO. */}
      <g transform="translate(1395 190)">
        <path className="spirit-board__ink" d="M20 -70A72 72 0 1 0 20 70A56 56 0 1 1 20 -70Z" />
        <circle className="spirit-board__ink" cx="90" cy="-80" r="5" />
        <circle className="spirit-board__ink" cx="104" cy="58" r="4" />
      </g>
      <text
        className="spirit-board__word spirit-board__word--yes"
        x="400"
        y="232"
        textAnchor="middle"
      >
        YES
      </text>
      <text
        className="spirit-board__word spirit-board__word--no"
        x="1200"
        y="232"
        textAnchor="middle"
      >
        NO
      </text>

      {boardGlyphs().map((glyph) => (
        <text
          key={glyph.char}
          className={/\d/.test(glyph.char) ? 'spirit-board__digit' : 'spirit-board__letter'}
          x={glyph.x}
          y={glyph.y}
          textAnchor="middle"
          dominantBaseline="central"
          transform={`rotate(${String(glyph.rotate)} ${String(glyph.x)} ${String(glyph.y)})`}
        >
          {glyph.char}
        </text>
      ))}

      <path className="spirit-board__ink-line" d="M450 922H560M1040 922H1150" />
      <text
        className="spirit-board__word spirit-board__word--goodbye"
        x="800"
        y="918"
        textAnchor="middle"
      >
        GOODBYE
      </text>

      {/* Someone was here before you. */}
      <g className="spirit-board__hand" transform="translate(1360 780) rotate(-24)">
        <ellipse cx="0" cy="40" rx="46" ry="54" />
        <rect x="-44" y="-58" width="18" height="74" rx="9" />
        <rect x="-20" y="-78" width="19" height="92" rx="9.5" />
        <rect x="5" y="-74" width="19" height="88" rx="9.5" />
        <rect x="29" y="-54" width="17" height="70" rx="8.5" />
        <rect x="40" y="10" width="16" height="56" rx="8" transform="rotate(48 48 38)" />
      </g>
    </svg>
  );
}

function Planchette({ base }: { readonly base: string }): ReactElement {
  return (
    <svg
      className="spirit-board__planchette"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 200 230"
    >
      <defs>
        <radialGradient id={`${base}-lens`} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" className="board-stop--lens-light" />
          <stop offset="1" className="board-stop--lens-dark" />
        </radialGradient>
        <linearGradient id={`${base}-bone`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="board-stop--bone-light" />
          <stop offset="1" className="board-stop--bone-dark" />
        </linearGradient>
      </defs>
      <path
        className="planchette__body"
        fill={`url(#${base}-bone)`}
        d="M100 6C142 60 196 96 196 150C196 196 156 224 100 224C44 224 4 196 4 150C4 96 58 60 100 6Z"
      />
      <path
        className="planchette__edge"
        d="M100 22C138 70 182 104 182 150C182 186 150 210 100 210C50 210 18 186 18 150C18 104 62 70 100 22Z"
      />
      <circle className="planchette__rim" cx="100" cy="126" r="38" />
      <circle cx="100" cy="126" r="32" fill={`url(#${base}-lens)`} />
      <path className="planchette__glint" d="M80 112Q88 98 104 100" />
      <circle className="planchette__foot" cx="40" cy="190" r="7" />
      <circle className="planchette__foot" cx="160" cy="190" r="7" />
      <circle className="planchette__foot" cx="100" cy="34" r="5" />
    </svg>
  );
}

export interface SpiritBoardProps {
  readonly message: string;
  readonly answer: Answer;
}

export function SpiritBoard({ message, answer }: SpiritBoardProps): ReactElement {
  const base = `sb${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const reducedMotion = useReducedMotion();
  const plan = useMemo(() => spellPlan(message), [message]);
  const root = useRef<HTMLDivElement>(null);
  const drift = useRef<HTMLDivElement>(null);
  const turn = useRef<HTMLDivElement>(null);
  const spelling = useRef<Animation[]>([]);
  const answered = useRef(false);

  // Where the planchette stands when nothing moves it: the end of the spelling, or the answer.
  const resting: Anchor =
    answer === 'listening' ? (reducedMotion ? 'rest' : 'you') : answerAnchor(answer);
  const restingTurn = resting === 'you' ? 180 : 0;

  // Spell the message once, when the board appears.
  useEffect(() => {
    const driftElement = drift.current;
    const turnElement = turn.current;
    if (reducedMotion || !canAnimate(driftElement) || !canAnimate(turnElement)) return undefined;
    const timing: KeyframeAnimationOptions = {
      duration: plan.seconds * 1000,
      delay: SPELL_DELAY_SECONDS * 1000,
      fill: 'both',
      easing: 'linear',
    };
    const frames = plan.frames;
    spelling.current = [
      driftElement.animate(
        frames.map((frame) => ({
          offset: frame.offset,
          transform: driftTransform(frame),
          easing: 'ease-in-out',
        })),
        timing,
      ),
      turnElement.animate(
        frames.map((frame) => ({
          offset: frame.offset,
          transform: turnTransform(frame.tilt, frame.turn),
          easing: 'ease-in-out',
        })),
        timing,
      ),
    ];
    const running = spelling.current;
    return () => {
      for (const animation of running) animation.cancel();
    };
  }, [plan, reducedMotion]);

  // Answer: break off the spelling and slide to YES, NO or back to rest.
  useEffect(() => {
    if (!answered.current && answer === 'listening') return;
    answered.current = true;
    root.current?.classList.add('spirit-board--answered');
    const driftElement = drift.current;
    const turnElement = turn.current;
    if (reducedMotion || !canAnimate(driftElement) || !canAnimate(turnElement)) {
      for (const animation of spelling.current) animation.cancel();
      return;
    }
    const fromDrift = getComputedStyle(driftElement).transform;
    const fromTurn = getComputedStyle(turnElement).transform;
    for (const animation of spelling.current) animation.cancel();
    spelling.current = [];
    const target = anchorPoint(resting);
    const options: KeyframeAnimationOptions = {
      duration: ANSWER_MS,
      easing: 'cubic-bezier(0.5, -0.25, 0.3, 1.3)',
    };
    driftElement.animate(
      [{ transform: fromDrift }, { transform: driftTransform(target) }],
      options,
    );
    turnElement.animate(
      [
        { transform: fromTurn },
        { transform: turnTransform(-14, 0) },
        { transform: turnTransform(0, restingTurn) },
      ],
      options,
    );
  }, [answer, reducedMotion, resting, restingTurn]);

  return (
    <div ref={root} className="spirit-board" data-answer={answer}>
      <BoardArt base={base} />
      <p className="spirit-board__message" aria-hidden="true">
        {Array.from(message).map((char, index) => {
          const arrival = plan.arrivals.find((candidate) => candidate.index === index);
          return (
            <span
              key={`${String(index)}-${char}`}
              className={char === ' ' ? 'spirit-board__space' : 'spirit-board__burn'}
              style={
                arrival === undefined || reducedMotion
                  ? undefined
                  : { animationDelay: `${String(SPELL_DELAY_SECONDS + arrival.at)}s` }
              }
            >
              {char}
            </span>
          );
        })}
      </p>
      <p className="seance-sr-only">{`The spirit board spells: ${message.toLowerCase()}.`}</p>
      <div
        ref={drift}
        className="spirit-board__drift"
        style={{ transform: driftTransform(anchorPoint(resting)) }}
      >
        <div
          ref={turn}
          className="spirit-board__turn"
          style={{ transform: turnTransform(0, restingTurn) }}
        >
          <Planchette base={base} />
        </div>
      </div>
    </div>
  );
}
