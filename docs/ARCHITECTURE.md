# Ledger Mortis: architecture

Ledger Mortis is a static single-page app built with Vite, React and strict TypeScript. There is no backend: the browser parses the pasted text, analyses it and draws the result. This document describes the layers, the data flow, the state, the graveyard stage and the decisions behind them. The specs in `.kiro/specs` hold the detailed requirements and designs; this is the map.

## Layers

```mermaid
flowchart LR
  text["Pasted text<br/>(CSV or mobile-money SMS)"] --> core
  subgraph core["src/core (pure TypeScript)"]
    model["model<br/>money, calendar, masking, ids"]
    parsers["parsers<br/>detect, CSV, SMS, importText"]
    analysis["analysis<br/>groups, ghosts, fog, Soul Score, savings"]
    parsers --> model
    analysis --> model
  end
  core --> state["src/ui/state<br/>reducer and provider"]
  state --> pages["src/ui pages<br/>gate and realm"]
  pages --> scene["graveyard stage<br/>tombstones, ghosts, mist, moon"]
  pages --> exorcism["Exorcism<br/>Banish, Soul Score, certificate"]
```

| Layer             | Folder              | May use                            | Must not use                                             |
| ----------------- | ------------------- | ---------------------------------- | -------------------------------------------------------- |
| Model             | `src/core/model`    | plain TypeScript                   | React, DOM, network, storage, `Date`, randomness, floats |
| Parsers           | `src/core/parsers`  | the model                          | the analysis, React, DOM, network, storage               |
| Analysis          | `src/core/analysis` | the model                          | React, DOM, network, storage, `Date`, randomness         |
| State             | `src/ui/state`      | the core API (`src/core/index.ts`) | network, storage                                         |
| Pages and scenes  | `src/ui/*`          | React, the state, pure UI helpers  | network, storage, external fonts, images or scripts      |
| Repository checks | `tests/`            | Node file system                   | (they never run in the browser)                          |

The boundaries are enforced, not just agreed: ESLint rules forbid React, DOM and network globals in `src/core` and network APIs anywhere in `src`, and the tests in `tests/` scan the sources for network calls, storage, brand names, hard-coded colours and Node imports.

## Data flow

1. **Import.** `importText(text, options)` detects the format (`detectFormat`), reads the lines and returns `{ format, transactions, issues }`. It never throws on user text: a line it cannot read becomes an issue with a line number, a message and a masked excerpt.
2. **Money and dates.** Amounts are signed integers in minor units with an explicit currency (`{ minor, currency }`), read digit by digit; the exponent is 0 for JPY, KRW, UGX and RWF and 2 otherwise. Dates are validated `YYYY-MM-DD` strings. There is no floating point, no `Date` and no time zone anywhere in the core.
3. **Privacy at the edge.** Any group of 7 or more digits in free text becomes `[number]` while parsing, so phone and account numbers are never stored.
4. **Identity.** A transaction id is an FNV-1a hash of the source format, date, amount, currency and description, plus a counter for identical rows. The same text always gives the same ids.
5. **Analysis.** `buildCurrencyViews(result)` returns one view per currency with an outflow, never mixing currencies. Each view holds the tombstones (spending grouped by normalised description), the ghosts (the same description and amount in at least 3 consecutive months), the monthly totals, the average month and the latest month.
6. **Derived numbers.** `fogLevel` (latest month as a share of the budget, 0 to 100), `soulScore` (100 minus the share of an average month that unbanished ghosts take), `yearlySavings` (monthly amount times 12), `tombstoneSize` (log-scaled, never below a readable minimum) and the certificate buckets are pure functions with property-based tests.

## State

One reducer in `src/ui/state/app-state.ts` holds the whole visit:

- `stage`: `summon`, `seance` or `exorcism`.
- `pastedText`, `importResult` and the `views`.
- `selectedCurrency`, `budgetText`, `budgetMinor` and `budgetError`.
- `banishedSet`: the ids of the banished ghosts.

Actions are `set-text`, `summon`, `load-sample`, `select-currency`, `set-budget`, `banish`, `bring-back` and `start-over`. The guide line, the calm ending and the step markers are derived from the state (`guideStateFor`), so there is one source of truth. Nothing is stored: a reload forgets everything.

## Pages

The app has two pages chosen by the location hash (`src/ui/page-route.ts`), which works on any static host and keeps the Back button working:

- **The gate** (no hash): the haunted scene, the name and one button, with a short explanation below the first screen.
- **The realm** (`#/realm`): the séance room with the Summon controls, then the graveyard, the legend, the budget ward, the Exorcism and the Death Certificate.

## The graveyard stage

The first graveyard drew everything inside one svg. Every moving ghost, mist sheet and star made the browser repaint the whole scene, with its turbulence filters, on every frame: about 15 frames per second while scrolling. The stage was rebuilt as a stack of layers that share one box with the aspect ratio of the view box:

1. The still scene svg: sky, moon, trees, fence and the fog rectangle whose opacity is the fog level. It carries the scene's `role="img"`, title and description.
2. Sky effects: star glints, the moon halo and the watching eyes, each a small box over the still drawing.
3. Ground fog, then up to five mist layers and the light shafts. The number of layers follows the fog level.
4. The vignette.
5. The stones svg (the group "Tombstones"), with one focusable, labelled group per tombstone.
6. The ghosts: one HTML layer per ghost, with a still figure inside wrapper boxes for the rise, the roam, the bob and the sway.
7. The dissolve copies of banished ghosts and, when every ghost is banished, the fireflies.

Every moving layer changes only `transform` or `opacity`, so the browser composites it without repainting the scene. Layer boxes are placed in percent by the pure `percentBox` and `ghostBox` (`scene-geometry.ts`). After the rebuild the graveyard measured about 45 to 50 frames per second and the gate 58 to 59, in headless Chrome on the built app. Large graveyards drop to a lighter effect tier (`effect-budget.ts`) with fewer mist layers.

## Meaning, accessibility and motion

- Every visual carries data: tombstone size is the amount, a ghost is a recurring charge, fog is the budget used, the red moon is overspending and fireflies mean every ghost is banished. Decorations are `aria-hidden`.
- Every visual has a text equivalent: the scene description, the tombstone and ghost labels, the legend "How to read the graveyard", the summary and the guide's `role="status"` line.
- All controls are real buttons and inputs with names, with a visible focus ring. Text colour pairs are computed from the seven design tokens and tested at 4.5:1.
- Under `prefers-reduced-motion` every style sheet sets `animation: none`, components render no moving element and the scenes are drawn still. Nothing flashes more than 3 times a second.

## Sound

The voices are two short Pixabay recordings bundled as inline data in lazily loaded chunks, so no audio request leaves the page. `voice-engine.ts` creates one Web Audio context, decodes each recording once and plays recipes from `voice-recipes.ts`: playback rate, gain, pan, echo and reverb, with a limiter. If the browser blocks autoplay, the waiting cue starts at the first tap or key press. "Mute the ghosts" mutes every voice; the choice lives in memory only.

## Death Certificate

The certificate is a standalone SVG rendered to a PNG in the browser. It shows only buckets, counts and the Soul Score, never an amount, a name or a description. Because a standalone SVG cannot read CSS variables, `certificate-text.ts` copies five token colours, and a test keeps them equal to `tokens.css`.

## Testing

- Unit and component tests with Vitest and React Testing Library sit next to the code.
- Property-based tests with fast-check cover the parsers (round trips, never throwing on arbitrary text, determinism, preserved totals), the analysis rules and the pure layout helpers.
- Repository tests in `tests/` check the steering rules mechanically: no network or storage, no brand names in the app, tokens only in CSS, contrast of every text pair, reduced motion in every style sheet, transform and opacity only in stage animations, and that every live acceptance criterion of every spec is named by a test of that spec (`tests/spec-coverage.test.ts`).
- CI (`.github/workflows/ci.yml`) runs Prettier, ESLint, the tests and the build on every push to `main` and every pull request.

## Key decisions

| Decision                                | Why                                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------- |
| No backend, nothing stored              | Bank data never leaves the browser; there is nothing to leak.                         |
| Integer minor units, no floats          | Totals and savings are exact; rounding never changes a ghost's cost.                  |
| No `Date`, no randomness in the core    | The same text always gives the same result and the same ids, so tests are exact.      |
| Hash routing                            | Two pages on any static host, with no rewrite rule.                                   |
| A stage of composited layers            | Smooth scrolling: from about 15 to about 45 to 50 frames per second.                  |
| Bundled recordings instead of synthesis | Deeper, creepier voices, still with no network request; licensed and disclosed.       |
| Lights-On mode removed                  | One dark theme; the legend, summary and ghost list carry the same data as plain text. |
| Calm ending keeps the fog and the moon  | Banishing a charge does not undo what was already spent this month.                   |
