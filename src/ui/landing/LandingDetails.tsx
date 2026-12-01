import { useId } from 'react';
import type { ReactElement, ReactNode } from 'react';
import './LandingDetails.css';

// Below the landing hero: what happens next, what each spooky shape means, and the privacy
// pledge. Each piece of text sits inside the thing it talks about: the three steps glow in the
// carved mouths of three jack-o'-lanterns, the legend is written on a tombstone, a ghost, a
// cauldron of fog and a soul lantern, and the pledge is nailed into a coffin lid. The drawings
// are decoration (aria-hidden); the text stays real, selectable text.

const STEPS = [
  {
    numeral: 'I',
    name: 'Summon',
    text: 'Paste a bank CSV export or your mobile-money SMS messages, or use the haunted sample.',
  },
  {
    numeral: 'II',
    name: 'Séance',
    text: 'Your spending rises as tombstones. Charges that come back every month appear as ghosts.',
  },
  {
    numeral: 'III',
    name: 'Exorcism',
    text: 'Banish a ghost to see what you would save in a year, and watch your Soul Score climb.',
  },
] as const;

// A jack-o'-lantern: five lobes, a stem, two carved eyes and one wide carved mouth whose
// candlelight holds the text. The view box matches the aspect ratio of `.vessel--pumpkin`.
function PumpkinArt(): ReactElement {
  const id = `pk${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const lobes: ReadonlyArray<readonly [number, number, number, number]> = [
    [92, 196, 88, 124],
    [308, 196, 88, 124],
    [140, 192, 98, 138],
    [260, 192, 98, 138],
    [200, 190, 96, 146],
  ];
  return (
    <svg className="vessel__art" aria-hidden="true" focusable="false" viewBox="0 0 400 340">
      <defs>
        <radialGradient id={`${id}-rind`} cx="0.45" cy="0.4" r="0.7">
          <stop offset="0" className="pumpkin-stop--light" />
          <stop offset="0.65" className="pumpkin-stop--mid" />
          <stop offset="1" className="pumpkin-stop--dark" />
        </radialGradient>
        <radialGradient id={`${id}-fire`} cx="0.5" cy="0.55" r="0.65">
          <stop offset="0" className="pumpkin-stop--flame" />
          <stop offset="1" className="pumpkin-stop--ember" />
        </radialGradient>
      </defs>
      <path
        className="pumpkin__stem"
        d="M188 56C184 34 194 16 212 8L222 18C208 26 203 40 206 58Z"
      />
      <path className="pumpkin__vine" d="M214 22C232 12 250 18 254 34C246 26 236 26 228 32" />
      {lobes.map(([cx, cy, rx, ry]) => (
        <ellipse
          key={cx}
          className="pumpkin__lobe"
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          fill={`url(#${id}-rind)`}
        />
      ))}
      <path
        className="pumpkin__rib"
        d="M140 70C120 140 120 250 140 320M260 70C280 140 280 250 260 320"
      />
      <path
        className="pumpkin__carve"
        d="M118 114L150 62L180 114Z M220 114L250 62L282 114Z"
        fill={`url(#${id}-fire)`}
      />
      <path
        className="pumpkin__carve"
        fill={`url(#${id}-fire)`}
        d="M64 150Q64 126 88 126H118L130 140L142 126H258L270 140L282 126H312Q336 126 336 150V282Q336 306 312 306H282L270 292L258 306H142L130 292L118 306H88Q64 306 64 282Z"
      />
    </svg>
  );
}

// A small row of stones from small to large: bigger stone, bigger spend.
function StoneSizes(): ReactElement {
  return (
    <svg className="vessel__sizes" aria-hidden="true" focusable="false" viewBox="0 0 120 40">
      <path className="vessel__size-stone" d="M8 40V30A6 6 0 0 1 20 30V40Z" />
      <path className="vessel__size-stone" d="M38 40V22A10 10 0 0 1 58 22V40Z" />
      <path className="vessel__size-stone" d="M78 40V14A16 16 0 0 1 110 14V40Z" />
    </svg>
  );
}

// A witch's cauldron with fog spilling over the rim, bubbles of ghost light and a fire below.
function CauldronArt(): ReactElement {
  const id = `cd${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg className="vessel__art" aria-hidden="true" focusable="false" viewBox="0 0 400 380">
      <defs>
        <radialGradient id={`${id}-pot`} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" className="cauldron-stop--light" />
          <stop offset="1" className="cauldron-stop--dark" />
        </radialGradient>
      </defs>
      <path
        className="cauldron__flame"
        d="M150 372C140 352 152 338 160 330C162 346 170 350 176 340C182 356 176 366 170 372Z"
      />
      <path
        className="cauldron__flame"
        d="M226 372C214 350 230 334 240 326C240 344 250 348 256 338C262 356 254 366 248 372Z"
      />
      <path
        className="cauldron__leg"
        d="M96 318L80 366H104L116 326Z M304 318L320 366H296L284 326Z"
      />
      <path
        className="cauldron__pot"
        fill={`url(#${id}-pot)`}
        d="M44 132C18 196 34 292 118 332C170 356 230 356 282 332C366 292 382 196 356 132Z"
      />
      <ellipse className="cauldron__rim" cx="200" cy="132" rx="170" ry="26" />
      <ellipse className="cauldron__brew" cx="200" cy="130" rx="148" ry="16" />
      <circle className="cauldron__bubble" cx="146" cy="124" r="9" />
      <circle className="cauldron__bubble" cx="236" cy="120" r="12" />
      <circle className="cauldron__bubble" cx="282" cy="128" r="6" />
      <path
        className="cauldron__fog"
        d="M40 128C20 104 52 84 76 96C80 66 126 62 138 88C152 60 204 58 214 90C232 66 280 72 280 100C300 82 344 92 338 120C366 120 372 148 350 152C300 160 100 160 52 152C30 150 26 136 40 128Z"
      />
    </svg>
  );
}

// A soul lantern: a ring, a cap, a dark glass with a cold flame, and a base.
function LanternArt(): ReactElement {
  const id = `ln${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg className="vessel__art" aria-hidden="true" focusable="false" viewBox="0 0 320 420">
      <defs>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="lantern-stop--glow" />
          <stop offset="0.35" className="lantern-stop--glass" />
          <stop offset="1" className="lantern-stop--deep" />
        </linearGradient>
      </defs>
      <circle className="lantern__ring" cx="160" cy="22" r="16" />
      <path className="lantern__metal" d="M96 82L124 40H196L224 82Z" />
      <rect className="lantern__metal" x="40" y="78" width="240" height="14" rx="5" />
      <rect
        className="lantern__glass"
        x="54"
        y="92"
        width="212"
        height="270"
        rx="10"
        fill={`url(#${id}-glass)`}
      />
      <rect className="lantern__frame" x="54" y="92" width="212" height="270" rx="10" />
      <path
        className="lantern__soul"
        d="M160 106C144 128 146 146 160 156C174 146 176 128 160 106Z"
      />
      <rect className="lantern__metal" x="40" y="360" width="240" height="16" rx="5" />
      <path className="lantern__metal" d="M70 376H250L232 404H88Z" />
    </svg>
  );
}

function Vessel({
  kind,
  art,
  children,
}: {
  readonly kind: string;
  readonly art?: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <li className={`vessel vessel--${kind}`}>
      {art}
      <span className="vessel__light" aria-hidden="true" />
      <div className="vessel__body">{children}</div>
    </li>
  );
}

export function LandingDetails(): ReactElement {
  const id = useId();
  return (
    <section className="landing-details" aria-labelledby={`${id}-steps`}>
      <div className="landing-details__inner">
        <h2 id={`${id}-steps`} className="landing-details__heading">
          How the séance works
        </h2>
        <ol className="landing-steps">
          {STEPS.map((step) => (
            <Vessel key={step.name} kind="pumpkin" art={<PumpkinArt />}>
              <div className="vessel__title-row">
                <span className="landing-steps__numeral" aria-hidden="true">
                  {step.numeral}
                </span>
                <h3 className="landing-steps__name">{step.name}</h3>
              </div>
              <p className="landing-steps__text">{step.text}</p>
            </Vessel>
          ))}
        </ol>

        <h2 className="landing-details__heading">How to read the graveyard</h2>
        <ul className="landing-legend">
          <Vessel kind="tomb">
            <span className="vessel__rip" aria-hidden="true">
              R.I.P.
            </span>
            <p>
              <strong>Tombstone size</strong> How much you spent in that group. Bigger stone, bigger
              spend.
            </p>
            <StoneSizes />
          </Vessel>
          <Vessel kind="ghost">
            <span className="vessel__face" aria-hidden="true">
              <span className="vessel__eye" />
              <span className="vessel__eye" />
              <span className="vessel__mouth" />
            </span>
            <p>
              <strong>Ghost</strong> A charge with the same name and amount for 3 months or more.
            </p>
          </Vessel>
          <Vessel kind="cauldron" art={<CauldronArt />}>
            <p>
              <strong>Fog</strong> How much of your monthly budget is used. Thicker fog, less left.
            </p>
          </Vessel>
          <Vessel kind="lantern" art={<LanternArt />}>
            <p>
              <strong>Soul Score</strong> From 0 to 100: how free you are from charges that keep
              coming back. Banish ghosts to raise it.
            </p>
          </Vessel>
        </ul>

        <div className="landing-pledge-grave">
          <div className="landing-pledge">
            <h2 className="landing-details__heading landing-pledge__heading">
              Your secrets stay buried
            </h2>
            <p>
              Everything happens inside this browser tab. There is no account, no server and no
              tracking, and your transactions are never sent anywhere. Close the tab and the ghosts
              go with it.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
