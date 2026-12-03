# Ledger Mortis

Paste your transactions. Summon the ghosts of your money. Banish the ones that haunt you.

**Try it live:** ledger-mortis.vercel.app (no sign-up; tap "Try with haunted sample data" to see the graveyard in two clicks).

**Watch the demo (under 3 minutes):** youtu.be/qa_MS1yR1ns

## What it is

Ledger Mortis is a browser app that turns a bank statement into a haunted graveyard, so you can see at a glance where your money goes and which charges keep coming back. It was built for the Kiroween 2026 hackathon, Costume Contest category: a working finance tool wearing a Halloween costume, where every spooky element carries a piece of your data.

The app has two pages and three steps.

1. **The gate.** A moonlit graveyard behind an iron fence, the name, and one button: "Enter the realm of expenditure".
2. **Summon.** You walk through creaking gates into a séance room. A talking board spells "FEED ME YOUR RECEIPTS" and answers YES when it can read what you paste and NO when it cannot. Paste a bank CSV or mobile-money SMS messages into the open ledger and press the wax seal, or tap one of the two sample buttons, "Try with haunted sample data (CSV)" or "(Mobile-money SMS)", to see the whole thing in two clicks. The sample data is fictional.
3. **Seance and Exorcism.** The room shudders and the graveyard rises. Each place you spent money is a tombstone; each recurring charge is a ghost that claws out of its grave and roams. Below the graveyard, every ghost waits in a coffin with one Banish button that shows what it costs you in a year. Banish it, and it shrieks as it flees while your yearly savings and your Soul Score go up live. "Bring back" undoes it. Banish every ghost and the graveyard breathes out: the watching eyes close, the dark lifts and fireflies rise. The fog and the red moon stay, because banishing a charge does not undo what you already spent this month. Once a ghost is banished you can download a Death Certificate image.

Out of scope: accounts and persistence, other import formats (PDF, spreadsheets, bank APIs), currency conversion, a haunted-house view, sharing to social sites and real payments.

### How to read the graveyard

| You see                    | It means                                                                        |
| -------------------------- | ------------------------------------------------------------------------------- |
| A tombstone                | One place your money went. The taller the stone, the more you spent there.      |
| A ghost                    | A charge with the same description and amount in at least 3 consecutive months. |
| Fog rising from the ground | How much of this month's budget is gone, from clear (0%) to thick (100%).       |
| A red moon                 | This month spent more than your budget. It turns pale again within budget.      |
| A glowing grave            | A grave that still has a ghost.                                                 |
| The soul lantern           | Your Soul Score: 100 means no recurring charge haunts you.                      |
| Fireflies                  | Every ghost is banished.                                                        |

Every visual has a text equivalent: the scene has a full description, every tombstone and ghost has an accessible name, and a legend, a summary and the ghost list say the same thing in words.

### The numbers behind it

- **Ghost (recurring charge):** the same normalised description and the same amount, in one currency, in at least 3 consecutive months.
- **Yearly saving of a ghost:** its monthly amount times 12.
- **Fog level:** the latest month's spending as a percentage of the budget, rounded down and clamped to 0 to 100. The budget starts at your average month and you can change it.
- **Soul Score:** 100 minus the share of an average month that unbanished ghosts take, clamped to 0 to 100.
- **Tombstone height:** log-scaled to the amount, never below a readable minimum. At most 12 tombstones are drawn; the rest are counted in text.
- Currencies are never added together. With several currencies, you pick one graveyard at a time.

## Privacy

User transaction data never leaves the browser. There is no backend, no account, no analytics and no third-party script. This is enforced mechanically by lint rules and tests: no network APIs are allowed anywhere in `src`, and `src/core` may not import React or touch the DOM. Nothing is stored: a reload forgets everything. Phone and account numbers (any group of 7 or more digits) are masked as `[number]` during import. The Death Certificate image shows only counts, ranges and the Soul Score, never an amount, a name or a description.

## Accessibility

- Full keyboard use with a visible focus ring; the page heading takes focus when the realm opens.
- Text colour pairs are checked at WCAG AA (4.5:1) by tests that compute each pair from the design tokens.
- Under `prefers-reduced-motion` every animation stops, the gate entrance is skipped and the scene is drawn still.
- On a phone the graveyard uses 2 columns instead of 4, so every tombstone name stays readable.
- The ghost voices can be silenced with the "Mute the ghosts" button on both pages. Nothing flashes more than 3 times a second.

## Atmosphere and sound

- **The gate.** A moonlit graveyard behind an iron fence, drawn as layered inline SVG. Stars, eyes, embers and ghosts move in small layers of their own, and the scene pauses while it is off screen.
- **The entrance.** Creaking gates open into a séance room, where a talking board spells "FEED ME YOUR RECEIPTS" and answers YES or NO to what you paste.
- **The graveyard.** Ghosts claw out of their graves one after another and roam the whole scene. Grave mist rises with the share of the budget used: one thin layer below 10%, up to five thick layers at 70% or more. The moon bleeds when this month is over budget, and haunted graves leak cold light.
- **Banish.** The ghost dissolves with a shriek. Banish them all and the calm ending plays: the eyes in the trees close, the dark lifts and fireflies rise. The fog and the moon keep showing the budget.
- **Sound.** The voices are two bundled recordings played through the Web Audio API, slowed, deepened, layered and echoed, with no network request: a long laugh at the gate (or at the first tap if the browser blocks autoplay), a short laugh when the realm opens, a deep laugh when the ghosts appear, and a shriek for each Banish. "Mute the ghosts" sits on both pages.
- **Reduced motion.** Under `prefers-reduced-motion` the scenes are drawn still, the entrance is skipped and the fireflies stand still.

Limits: at most 12 tombstones are drawn (the rest are counted in text) and at most 8 ghosts roam. The graveyard holds at most 100 animated elements and the gate at most 72; a large graveyard falls back to a lighter effect tier with fewer mist layers. The voices need a browser with the Web Audio API, and the mute choice is not saved.

## Requirements

- Node.js ^22.12.0 || ^24.0.0 || >=26.0.0
- npm

## How to run

```sh
npm install     # install dependencies
npm run dev     # start the dev server; it prints a local address to open in a browser
npm run build   # type-check and build the static site into dist/
npm test        # run the test suite once
npm run lint    # run ESLint with zero warnings allowed
npm run format  # format the repository with Prettier
```

The build is a static site: any static host can serve `dist/`. Pages are chosen by the address hash (`#/realm`), so no server rewrite rule is needed.

## Project structure

Tests sit next to the files they test (`*.test.ts`, `*.test.tsx` and `*.property.test.ts`); repository-wide checks live in `tests/`.

```text
index.html                     HTML entry point
package.json                   scripts, dependencies, Node engines
vite.config.ts                 Vite and Vitest config
eslint.config.js               lint rules, including the privacy and purity boundaries
src/
  main.tsx                     app entry point
  App.tsx                      root component
  styles/
    tokens.css                 design tokens, scene colours, reduced-motion rule
  core/                        pure TypeScript: no React, no DOM, no network, no clock
    index.ts                   public API of the core
    model/                     money, calendar dates, masking and deterministic ids
    parsers/                   CSV and mobile-money SMS parsers, format detection, importer
    analysis/                  grouping, recurring charges, fog, Soul Score, savings, certificate text
  samples/
    csv-sample.ts              fictional CSV demo text
    sms-sample.ts              fictional mobile-money SMS demo text
  assets/
    audio/                     the two licensed laugh recordings and their licence
  ui/
    GraveyardApp.tsx           the two pages and the app state
    page-route.ts              hash routing between the gate and the realm
    LandingScreen.tsx          the gate: haunted scene, name and the entrance button
    RealmPage.tsx              the realm: séance room, Summon, graveyard and certificate
    landing/                   the gate scene, drawn as layered inline SVG, and its details
    realm/                     séance room, gate entrance, spirit board and séance table
    graveyard/                 the graveyard stage, tombstones, mist, ghosts, legend and Exorcism
    atmosphere/                shared ghost figure, fog sheets, effect budget, reduced motion
    exorcism/                  Death Certificate button and PNG export
    import/                    import summary, format feedback and currency choice
    guide/                     the guide ghost and its lines
    audio/                     voice engine, recipes, mute toggle and the synthesised fallback
    state/                     the app reducer and its provider
    a11y/
      contrast.ts              WCAG contrast calculation
tests/
  repo-conformance.test.ts     checks the repository against the foundation spec
  eslint-purity.test.ts        checks the lint boundaries
  network-scan.test.ts         fails on any network, storage or external URL in the source
  no-brand-names.test.ts       fails on a third-party brand name in the app
  atmosphere-assets.test.ts    fails on an emoji, an image file or a data URI in the art
  audio-assets.test.ts         checks the bundled recordings
  graveyard-atmosphere-css.test.ts   motion, colour and reduced-motion rules of every style sheet
  graveyard-contrast.test.ts   text contrast of the graveyard and the Exorcism
  graveyard-css.test.ts        the Module 2 style sheet rules of the graveyard
  contrast-tokens.test.ts      contrast of the seven design tokens
  landing-contrast.test.ts     text contrast of the gate
  landing-css.test.ts          style sheet rules of the gate
  realm-contrast.test.ts       text contrast of the séance room
  scene-token-contrast.test.ts contrast of the scene colours on the stones
  no-fs-import.test.ts         fails if browser code imports the Node file system
  spec-coverage.test.ts        fails if an acceptance criterion has no test or a README fact is missing
  foundation.test.ts           checks the scaffold, scripts, tokens and README against the foundation spec
.github/
  workflows/ci.yml             runs the checks on every push to main and every pull request
.kiro/
  steering/                    project rules: product, tech, privacy, design language, parsing, graveyard
  specs/                       one spec per module: requirements, design and tasks
  agents/
    haunt-auditor.md           read-only custom agent that audits a change against the steering
  settings/
    mcp.json                   the Playwright MCP server, used for accessibility snapshots
  hooks/
    core-tests-on-save.json    runs the core and samples tests when such a file is saved
    css-and-contrast-on-save.json   reruns the style sheet and contrast tests when a CSS file is saved
    brand-and-network-scan-on-save.json   runs the brand-name and network scans on UI saves
    requirement-coverage-after-task.json   reports criterion coverage after each spec task
docs/
  ARCHITECTURE.md              layers, data flow, state, the graveyard stage and the key decisions
  KIRO_USAGE.md                how Kiro was used: specs, steering, hooks, the agent, MCP
  PROJECT_STATUS.md            project status and hand-off
```

## Design tokens

| Token        | Value     | Role                                          |
| ------------ | --------- | --------------------------------------------- |
| `ink`        | `#0b0b14` | background                                    |
| `fog`        | `#1b1b2e` | surfaces                                      |
| `bone`       | `#e8e2d0` | text                                          |
| `ember`      | `#ff7a1a` | accent and warnings                           |
| `ghost`      | `#7fe3d0` | recurring charges                             |
| `blood`      | `#c0392b` | debt and overspend (fills, borders, graphics) |
| `blood-text` | `#ff6b5b` | red for normal-size text                      |

`blood` is for fills, borders, graphics and large text only; `blood-text` is for normal-size red text; normal-text pairs are verified at WCAG AA (4.5:1) by tests. Every scene colour (sky, stone, mist, the blood moon) is a `color-mix` of these seven tokens, so the file holds exactly seven hex values.

## Money convention

Money is stored as an integer number of minor units (for example cents) together with an explicit currency code, never as a floating-point number. Amounts are signed: negative is money out, positive is money in. The `Money` type holds `minor` (the integer) and `currency` (an uppercase three-letter code). The currency exponent is 0 for JPY, KRW, UGX and RWF and 2 for every other currency. Decimal text is read digit by digit, never with a floating-point parser.

## Import parsing and known limits

`importText(text, options)` turns pasted text into transactions and issues. It never throws on user text: a line it cannot read becomes an issue with a line number, a message and a short excerpt, and the rest is still parsed. The supported formats are "CSV" and "Mobile-money SMS".

Import options and defaults:

- `format`: `"auto"` (also `"csv"` or `"mobile-money-sms"`)
- `defaultCurrency`: `"USD"`
- `dateOrder`: `"dmy"` (day first; `"mdy"` is the alternative)

Known limits:

- Any group of 7 or more digits in free text is replaced with `[number]`. A single space or a single hyphen joins digit runs into one group. Two spaces, dots or slashes do not.
- Date-like groups such as 2026-11-05 are masked when they appear in free text.
- In SMS names, a digit group glued to a name is masked, not dropped. The whole trailing group after one space is dropped.
- An amount larger than 100,000,000,000 minor units is an import issue.
- The CSV header must be the first non-blank line.
- A CSV debit and credit pair needs exactly one filled cell per row.
- A ghost needs an equal amount every month; a price change splits it.
- Monthly averages use whole months, including a partial first or last month.
- Nothing is saved between visits, and there is no currency conversion.

## Built with Kiro

The whole project was built with Kiro, from a spec-driven foundation to the haunted scenes.

**Steering.** Six documents in `.kiro/steering` are loaded into every session and act as the project's constitution:

- `product.md`: the pitch, the audience, the three-step flow and what is out of scope.
- `tech.md`: Vite, React and strict TypeScript, a pure core, integer money, property-based tests for every parser and analysis function.
- `privacy.md`: no data leaves the browser, no third-party scripts, fictional samples, private exports.
- `design-language.md`: the seven tokens, the contrast rule, and the rule that every visual carries data.
- `parsing.md`: money, dates, errors, masking, deterministic ids, and the tests every parser needs.
- `graveyard.md`: the meaning of every visual, the guide ghost's tone, Banish, accessibility, smooth scrolling and the atmosphere.

**Specs.** Each module has its own spec in `.kiro/specs`, with numbered requirements in EARS form ("WHEN …, THE … SHALL …"), a design with correctness properties, and a task list:

| Spec            | What it built                                                                       |
| --------------- | ----------------------------------------------------------------------------------- |
| `00-foundation` | scaffold, tooling, design tokens, lint boundaries and the repository checks         |
| `01-parsers`    | the CSV and mobile-money SMS importers, money, calendar, masking and ids            |
| `02-graveyard`  | the analysis (ghosts, fog, Soul Score, savings), the graveyard, Banish, certificate |
| `03-atmosphere` | the gate, the séance room, the haunted graveyard stage, the voices                  |

Together they hold about 800 acceptance criteria, and test titles name the criteria they cover ("Req 20.6: …"). `tests/spec-coverage.test.ts` fails the build if any criterion that is not superseded has no test of its own spec; eight criteria that no test can decide are listed there with the reason.

**Prototype, then spec.** For the look and feel we worked in a loop: Kiro built a prototype, the owner judged it in the browser, and the accepted design was written back into the spec as an owner revision with an amendment log. The gate, the séance room and the haunted graveyard (spec 03, Requirements 14, 19 and 20) were made this way, so the spec always describes what is really built, and an outdated criterion is marked "Superseded" instead of silently ignored.

**Hooks.** Four hooks in `.kiro/hooks` keep the work honest:

- `core-tests-on-save.json` runs the `src/core` and `src/samples` tests whenever such a file is saved.
- `css-and-contrast-on-save.json` reruns the style sheet rules and every contrast test when a CSS file is saved.
- `brand-and-network-scan-on-save.json` runs the brand-name and network scans when a file in `src/ui` or `index.html` is saved.
- `requirement-coverage-after-task.json` runs after each spec task and reports which of the task's criteria have a test and which do not.

**Custom agent.** `.kiro/agents/haunt-auditor.md` is a read-only reviewer. It reads the steering files, audits a change (or the whole repository) against nine rules and reports each finding with file and line. Its first full audit found 8 issues, among them dead exports, pure helpers without property tests and stale comments; the fixes are in the history.

**MCP.** The Playwright MCP server (`.kiro/settings/mcp.json`) opened the app, loaded the sample and took an accessibility snapshot of the graveyard. It found an unnamed image around the tombstones, which is now the group "Tombstones".

The full story, with the numbers, is in `docs/KIRO_USAGE.md`; the architecture is in `docs/ARCHITECTURE.md`.

**Tests.** More than 1,200 tests run on every push, including property-based tests with fast-check for the parsers, the analysis rules and the pure layout helpers (round trips, never throwing on arbitrary text, determinism, preserved totals, bounds). Further tests enforce the rules from steering: no network or storage, no brand names, no hard-coded colours, contrast of every text pair, reduced motion in every style sheet, and smooth-scroll rules such as "animate only transform and opacity".

## Disclosures

- This project was newly created during the Kiroween 2026 submission period (starting 30 October 2026).
- It uses these starter tools and libraries: Vite, React, TypeScript, Vitest, fast-check, React Testing Library, ESLint, Prettier.
- No pre-existing code from other projects is included.
- The app was built in the Kiro IDE. For three mutation checks in the parser spec (`01-parsers`, tasks 3, 6 and 8), another AI assistant, Claude, gave the steps, and the owner ran every command by hand in PowerShell in this repository.
- All art is drawn in code as inline SVG and CSS; no image files are used.
- Two sound effects are third-party media from Pixabay, used under the Pixabay Content License (free use and modification, no attribution required): "Evil Laugh" (Pixabay id 89423, uploaded by freesound_community) and "Scary Laugh" (Pixabay id 377526, by oliper18). They were trimmed, converted to mono and loudness-normalised with ffmpeg into `src/assets/audio/realm-laugh.mp3` and `src/assets/audio/gate-laugh.mp3`, and the app slows, deepens, layers and echoes them at runtime. They are not covered by the MIT license of this repository; see `src/assets/audio/LICENSE-AUDIO.md`.

## License

MIT. See the [LICENSE](LICENSE) file. The two sound effects in `src/assets/audio/` are excluded: see the Disclosures.
