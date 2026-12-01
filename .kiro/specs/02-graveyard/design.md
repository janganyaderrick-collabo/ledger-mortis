# Design Document

## Overview

Module 2 turns the `ImportResult` of Module 1 into a graveyard the user can read and act on. It adds
pure analysis in `src/core/analysis` (normalisation, grouping, recurring-charge detection, totals,
fog, savings, Soul Score, tombstone size, Death Certificate buckets), a `useReducer`-based state
layer in `src/ui`, and the Summon / Seance / Exorcism screens: an import screen, an SVG graveyard, a
Lights-On table, a ghost guide, and a Death Certificate PNG export. `LandingScreen`'s heading,
tagline and Lights-On toggle become the Summon-stage shell; its existing tests keep passing because
`App.tsx` composes the new flow around the same heading and toggle rather than replacing them.

Everything stays in the browser (`privacy.md`, `graveyard.md`). All money is integer minor units
with an explicit currency (`tech.md`, `parsing.md`). The analysis layer follows the same purity
rules as the rest of `src/core`.

## Architecture

```mermaid
flowchart LR
    subgraph core["src/core (pure)"]
        IT["importText (Module 1)"] --> AN["src/core/analysis\n(normalise, group, recurring,\ntotals, fog, savings, soulScore)"]
    end
    subgraph ui["src/ui (React)"]
        RD["Reducer (useReducer)\nApp_State + actions"]
        VS["Views\nImportScreen / GraveyardView /\nGhostGuide / LightsOnTable / DeathCertificate"]
    end
    AN -->|"CurrencyView[]"| RD
    RD -->|"state"| VS
    VS -->|"dispatch(action)"| RD
```

**Purity statement for `src/core/analysis`.** Every file under `src/core/analysis` is plain
TypeScript with named exports only. It imports only from `src/core/model` and from itself. It
contains no `import React`, no JSX, no DOM global (`window`, `document`, `navigator`), no `Date`,
no `Math.random`, no `crypto`, no `performance`, no `parseFloat`/`Number.parseFloat`, and no network
global. All division is integer (`Math.floor` of an exact integer quotient, or a hand-rolled integer
division helper); no function returns or compares a non-integer number for money, counts, fog or
score. This is the same ESLint boundary that already applies to `src/core` (`eslint.config.js`
blocks 6 and 6b, scoped to `src/core/**`), so analysis files need no new lint rule — only
`src/core/analysis/*.test.ts` files reusing the existing `tests/eslint-purity.test.ts` style of
proof is in scope if the design calls for it (it does not add new lint rules here).

## Components and Interfaces

### File layout

```text
src/core/analysis/
  normalise.ts            Normaliser: trim, collapse whitespace, lowercase ASCII letters
  normalise.test.ts        example tests for the Normaliser
  normalise.property.test.ts   property tests: idempotence, case/whitespace insensitivity, never throws
  group.ts                Tombstone grouping per currency from Transactions
  group.test.ts            example tests for grouping
  group.property.test.ts   property tests: partition, total-preserved, determinism
  recurring.ts             Ghost detection on consecutive Month_Keys
  recurring.test.ts        example tests for recurring detection
  recurring.property.test.ts  property tests: model-based match, metamorphic (inflow-invariance)
  recurring.testkit.ts     a reference/model implementation of Ghost detection for property tests
  totals.ts                Monthly_Outflow_Total, Average_Monthly_Outflow, Latest_Month
  totals.test.ts           example tests for totals and averages
  totals.property.test.ts  property tests: total-preserved, rounding bound
  fog.ts                   Fog_Level computation
  fog.test.ts              example tests for fog
  fog.property.test.ts     property tests: range, monotonic in total, monotonic in budget
  savings.ts               Yearly_Savings, Savings_Total
  savings.test.ts          example tests for savings
  savings.property.test.ts property tests: linearity, incremental-add
  soul-score.ts            Ghost_Share, Soul_Score
  soul-score.test.ts        example tests for Soul Score
  soul-score.property.test.ts  property tests: range, monotonic on banish, all-banished -> 100
  tombstone-size.ts        integer log-scaled Tombstone_Size
  tombstone-size.test.ts   example tests for tombstone size
  tombstone-size.property.test.ts  property tests: range, monotonic in total
  certificate-text.ts      Ghost_Share/Fog_Level Bucket text, Death_Certificate SVG text builder (pure)
  certificate-text.test.ts example tests for buckets and certificate text
  certificate-text.property.test.ts  property tests: no forbidden digit groups, no description leakage
  analyse.ts               buildCurrencyViews(importResult): CurrencyView[] — orchestrates the above
  analyse.test.ts          example tests for the orchestration function
  index.ts                 re-exports the public analysis API (imported by src/core/index.ts)
  .gitkeep                 (removed once analysis/ has real files; folder stays non-empty)

src/core/index.ts           barrel — add only the new analysis exports the UI/tests need

src/ui/state/
  app-state.ts             App_State, Action, initialState, Reducer (pure, no React import)
  app-state.test.ts         example tests for the Reducer
  app-state.property.test.ts  property tests: never-throws, determinism, Banished_Set invariant,
                            banish/bring-back round trip
  app-state.testkit.ts      arbitraries for actions and action sequences
  AppStateProvider.tsx      thin React context wrapping useReducer(appStateReducer, initialState)

src/ui/guide/
  guide-text.ts             GUIDE_LINES constants (Requirement 11.2-11.9) + guideStateFor(state)
  guide-text.test.ts         exact-string tests for every Guide_State line
  GhostGuide.tsx             renders the current line in role="status", with the aria-hidden icon

src/ui/import/
  ImportScreen.tsx           paste box, Summon/sample buttons, format feedback, issues list
  ImportScreen.test.tsx       RTL tests for Requirement 9
  CurrencySelect.tsx          the currency picker of Requirement 9.11

src/ui/graveyard/
  GraveyardView.tsx           SVG graveyard, budget input, summary, Banish/Bring-back list
  GraveyardView.test.tsx       RTL tests for Requirement 10, 12
  GraveyardView.css            graveyard-only styles (fog opacity, ghost float, tokens only)
  BudgetInput.tsx              the labeled budget field of Requirement 10.11-10.12
  tombstone-layout.ts          pure layout helper: positions for <=12 tombstones + ghosts (SVG coords)
  tombstone-layout.test.ts     example/property tests for layout (counts, bounds, no NaN)
  LightsOnTable.tsx            the accessible table of Requirement 13
  LightsOnTable.test.tsx        RTL tests for Requirement 13

src/ui/exorcism/
  DeathCertificate.tsx         "Download Death Certificate" button + error alert (Requirement 14)
  DeathCertificate.test.tsx     RTL tests using fakes for canvas/Image/download
  certificate-export.ts        thin browser layer: SVG text -> canvas -> blob: URL -> PNG download
  certificate-export.testkit.ts fakes for canvas context, Image and the download link

src/ui/GraveyardApp.tsx        top-level component: owns the reducer, renders Landing/Import/
                                Graveyard/LightsOnTable/GhostGuide/DeathCertificate by Stage
src/ui/GraveyardApp.test.tsx    RTL integration tests across Summon -> Seance -> Exorcism

src/App.tsx                    renders <GraveyardApp /> (replaces the bare <LandingScreen />)
```

`LandingScreen.tsx` is unchanged; `GraveyardApp` renders it (or its heading/tagline/toggle markup)
as the Summon-stage shell so `LandingScreen.test.tsx` keeps passing unmodified. Test-only helpers
end in `.testkit.ts` (`recurring.testkit.ts`, `app-state.testkit.ts`, `certificate-export.testkit.ts`),
matching the Module 1 convention, and are never exported by `src/core/index.ts`.

`src/core/index.ts` additions are limited to what the UI and tests need: the `CurrencyView`,
`Tombstone`, `Ghost` types, `buildCurrencyViews`, `yearlySavings`/`savingsTotal`, `soulScore`,
`fogLevel`, `tombstoneSize`, `ghostShareBucket`, `fogLevelBucket`, and `buildCertificateText`. Pure
internal helpers (`normaliseDescription` may or may not need export — see Decisions) stay module-
private unless the UI needs them directly.

### Interfaces

Signatures only, no bodies. Types reused from Module 1 (`Money`, `Transaction`, `ImportResult`,
`Currency`) are imported from `src/core/model/types` / `src/core/index`.

```ts
// src/core/analysis/normalise.ts
export function normaliseDescription(description: string): string;

// src/core/analysis/group.ts
export interface Tombstone {
  readonly normalisedDescription: string;
  readonly name: string;
  readonly total: number; // minor units, positive
  readonly monthsSeen: number;
  readonly monthKeys: readonly string[]; // ascending, distinct
}
export function groupOutflows(
  transactions: readonly Transaction[],
  currency: string,
): readonly Tombstone[];
export function currenciesWithOutflow(transactions: readonly Transaction[]): readonly string[];

// src/core/analysis/recurring.ts
export interface Ghost {
  readonly id: string;
  readonly name: string;
  readonly normalisedDescription: string;
  readonly monthlyAmount: Money;
  readonly monthsSeen: number;
  readonly monthKeys: readonly string[]; // ascending
}
export function detectGhosts(transactions: readonly Transaction[], currency: string): readonly Ghost[];

// src/core/analysis/totals.ts
export interface MonthlyTotal {
  readonly monthKey: string;
  readonly total: number; // minor units
}
export function monthlyTotals(transactions: readonly Transaction[], currency: string): readonly MonthlyTotal[];
export function latestMonth(monthlyTotals: readonly MonthlyTotal[]): string | null;
export function averageMonthlyOutflow(monthlyTotals: readonly MonthlyTotal[]): number;

// src/core/analysis/fog.ts
export function fogLevel(latestMonthTotal: number, budgetMinor: number): number;

// src/core/analysis/savings.ts
export function yearlySavings(ghost: Ghost): number; // minor units
export function savingsTotal(ghosts: readonly Ghost[], banishedIds: ReadonlySet<string>): number;

// src/core/analysis/soul-score.ts
export function ghostShare(ghosts: readonly Ghost[], banishedIds: ReadonlySet<string>, averageMonthlyOutflow: number): number;
export function soulScore(ghostSharePercent: number): number;

// src/core/analysis/tombstone-size.ts
export const MIN_TOMBSTONE_SIZE = 48;
export const MAX_TOMBSTONE_SIZE = 160;
export function tombstoneSize(total: number, maxTotal: number): number;

// src/core/analysis/certificate-text.ts
export type GhostShareBucket = '0%' | 'under 10%' | '10% to 24%' | '25% to 49%' | '50% or more';
export type FogBucket = 'clear' | 'misty' | 'thick';
export function ghostShareBucket(ghostSharePercent: number): GhostShareBucket;
export function fogLevelBucket(fogLevelPercent: number): FogBucket;
export interface CertificateCounts {
  readonly tombstoneCount: number;
  readonly ghostsFoundCount: number;
  readonly ghostsBanishedCount: number;
  readonly ghostShareBucket: GhostShareBucket;
  readonly fogBucket: FogBucket;
  readonly soulScore: number;
}
export function buildCertificateSvgText(counts: CertificateCounts): string;

// src/core/analysis/analyse.ts
export interface CurrencyView {
  readonly currency: string;
  readonly tombstones: readonly Tombstone[]; // ordered by total desc, tie by description
  readonly ghosts: readonly Ghost[]; // ordered by monthlyAmount desc, tie by id
  readonly monthlyTotals: readonly MonthlyTotal[];
  readonly averageMonthlyOutflow: number;
  readonly latestMonth: string; // "YYYY-MM"
  readonly latestMonthTotal: number;
}
export function buildCurrencyViews(result: ImportResult): readonly CurrencyView[];
export function defaultBudgetMinor(view: CurrencyView): number; // max(average, 1)

// src/ui/state/app-state.ts
export type Stage = 'summon' | 'seance' | 'exorcism';
export type GuideState =
  | 'summon' | 'import-error' | 'empty-result' | 'graveyard-ready'
  | 'ghosts-found' | 'banished' | 'all-banished';

export interface AppState {
  readonly stage: Stage;
  readonly pastedText: string;
  readonly importResult: ImportResult | null;
  readonly views: readonly CurrencyView[];
  readonly selectedCurrency: string | null;
  readonly budgetText: string;
  readonly budgetMinor: number;
  readonly budgetError: boolean;
  readonly banishedSet: ReadonlySet<string>;
  readonly lightsOn: boolean;
}

export type Action =
  | { readonly type: 'set-text'; readonly text: string }
  | { readonly type: 'summon'; readonly text: string }
  | { readonly type: 'load-sample'; readonly sample: 'csv' | 'mobile-money-sms' }
  | { readonly type: 'select-currency'; readonly currency: string }
  | { readonly type: 'set-budget'; readonly text: string }
  | { readonly type: 'banish'; readonly ghostId: string }
  | { readonly type: 'bring-back'; readonly ghostId: string }
  | { readonly type: 'toggle-lights-on' }
  | { readonly type: 'start-over' };

export function initialState(lightsOn?: boolean): AppState;
export function appStateReducer(state: AppState, action: Action): AppState;
export function guideStateFor(state: AppState): GuideState;
```

## Data Models

- **Money** — unchanged from Module 1: `{ minor: number, currency: string }`.
- **Tombstone / Ghost / MonthlyTotal / CurrencyView** — as above; all plain readonly objects, all
  amounts in minor units, no `Date`.
- **AppState** — the single source of UI truth; `banishedSet` holds `Ghost.id` strings; `views` is
  the cached `buildCurrencyViews` output for the current `importResult` so screens never recompute
  analysis from `Transaction[]` directly.
- **GuideState** — derived, not stored; computed by `guideStateFor(state)` from `stage`, `views`,
  `selectedCurrency` and `banishedSet` so it can never drift out of sync with the rest of the state.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a
system — essentially, a formal statement about what the system should do. Properties serve as the
bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: [P1] Normaliser is idempotent, case- and whitespace-insensitive, and total

*For all* strings, `normaliseDescription(normaliseDescription(s)) === normaliseDescription(s)`,
`normaliseDescription` has no leading/trailing space, no doubled whitespace and no ASCII letter
A-Z in its result, two strings differing only in ASCII case or whitespace amount/kind normalise to
the same value, and the function never throws.

**Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7**

### Property 2: [P1] Grouping partitions outflows and preserves the currency total

*For all* lists of Transactions and a currency, every Outflow of that currency belongs to exactly
one Tombstone, the sum of `Tombstone.total` equals the sum of Outflow values of that currency, and
running `groupOutflows` twice on the same input gives an equal result.

**Validates: Requirements 2.1, 2.2, 2.4, 2.6, 2.7, 2.8, 2.9, 2.10**

### Property 3: [P1] Tombstone ordering is total-desc, tie-broken by description

*For all* lists of Transactions, the Tombstones returned for one currency are sorted by `total`
descending, and any equal-total pair is ordered by `normalisedDescription` ascending.

**Validates: Requirements 2.5**

### Property 4: [P1] Ghost detection matches a reference model and ignores inflows

*For all* lists of Transactions, `detectGhosts` returns exactly the pairs that a straightforward
reference implementation (grouping by description+amount+currency, then scanning sorted Month_Index
for a run of 3) reports, and adding an Inflow Transaction to the input never changes the Ghosts of
any currency.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.9, 3.10**

### Property 5: [P1] Ghost ordering is amount-desc, tie-broken by id

*For all* lists of Transactions, the Ghosts of one currency are sorted by `monthlyAmount.minor`
descending, ties broken by `id` ascending.

**Validates: Requirements 3.8**

### Property 6: [P1] Totals preserve the currency sum and the rounding bound holds

*For all* lists of Transactions and a currency, the sum of `MonthlyTotal.total` equals the sum of
`Tombstone.total`, and `averageMonthlyOutflow * countedMonths <= totalOutflow < averageMonthlyOutflow
* countedMonths + countedMonths`.

**Validates: Requirements 4.3, 4.4, 4.5, 4.6, 4.7**

### Property 7: [P1] Fog Level is bounded, clamped and monotonic in both directions

*For all* non-negative `latestMonthTotal` and positive `budgetMinor`, `fogLevel` returns an integer
in `[0, 100]`; for a fixed budget, `fogLevel` does not decrease as `latestMonthTotal` increases; for
a fixed total, `fogLevel` does not increase as `budgetMinor` increases; a total at or above the
budget gives 100 and a total of 0 gives 0.

**Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7**

### Property 8: [P1] Savings Total is linear in the banished set

*For all* sets of Ghosts of one currency and any subset banished, `savingsTotal` equals 12 times the
sum of the banished Ghosts' `monthlyAmount`, an empty banished set gives 0, an unknown Ghost_Id is
ignored, and adding one more (not-yet-banished, same-currency) Ghost increases the total by exactly
that Ghost's Yearly_Savings.

**Validates: Requirements 6.1, 6.2, 6.3, 6.4, 6.5, 6.6**

### Property 9: [P1] Soul Score is bounded and never drops when banishing

*For all* Ghosts, banished sets and an `averageMonthlyOutflow`, `soulScore` is an integer in
`[0, 100]`; adding a Ghost to the banished set never lowers the score; an average of 0 or no Ghost at
all gives 100; banishing every Ghost of the currency gives 100.

**Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8**

### Property 10: [P1] Tombstone Size is bounded and monotonic in the total

*For all* `(total, maxTotal)` pairs with `0 < total <= maxTotal`, `tombstoneSize` returns an integer
in `[MIN_TOMBSTONE_SIZE, MAX_TOMBSTONE_SIZE]`, a larger total never gives a smaller size than a
smaller total for the same `maxTotal`, and `total === maxTotal` gives `MAX_TOMBSTONE_SIZE`.

**Validates: Requirements 10.3, 10.4, 10.5, 10.6**

### Property 11: [P1] Certificate text never leaks a description or an exact amount

*For all* generated `CurrencyView`/banished-set pairs with distinctive descriptions and amounts not
equal to any count, the Soul Score or a bucket digit, `buildCertificateSvgText` contains none of
those descriptions, Tombstone names, or decimal Outflow texts, and contains no digit sequence other
than the counts, the Soul Score and the digits inside bucket names.

**Validates: Requirements 14.3, 14.4, 14.7, 14.8**

### Property 12: [P2] Reducer never throws and keeps the Banished_Set invariant

*For all* sequences of actions applied from the initial state, `appStateReducer` never throws, and
every resulting state's `banishedSet` contains only `Ghost.id`s belonging to Ghosts of the current
`selectedCurrency`.

**Validates: Requirements 8.17**

### Property 13: [P2] Reducer is deterministic

*For all* sequences of actions, applying the same sequence twice from `initialState()` produces two
equal states.

**Validates: Requirements 8.19**

### Property 14: [P2] Banish / bring-back is a round trip

*For all* states with a Ghost not in the Banished_Set, dispatching `banish` then `bring-back` for
that Ghost's id restores the Banished_Set that existed before.

**Validates: Requirements 8.18**

### Property 15: [P2] Select-currency on unknown currency is a no-op

*For all* states and any currency string that has no `CurrencyView`, dispatching `select-currency`
with it returns the identical state object (or a deep-equal one).

**Validates: Requirements 8.9**

### Redundancy check across properties

The incremental-add clause of Property 8 subsumes a separate "banish increases savings" example, so
no extra property is written for Requirement 12.2/12.4 beyond the RTL example tests in the Testing
Strategy. The monotonic clause of Property 9 subsumes a separate "never decreases" Requirement 7.6
property.

## Error Handling

| Situation | What the user sees | Guide_State / line |
| --- | --- | --- |
| Paste box empty/whitespace | No format feedback line; Summon/sample buttons still available | "summon" |
| Import returns no Transaction | Issues list with line/message/excerpt; stays on Summon | "import-error" |
| Import returns Transactions but no Outflow | Stays on Summon, no graveyard | "empty-result" |
| Import returns Transactions and Issues | Issues list ("Lines I could not read") above the graveyard; Seance shown | depends on ghosts |
| Budget text does not parse as positive amount | `role="alert"` message in `--blood-text`; previous valid Budget kept | unchanged |
| Selected currency has no Ghost | Graveyard with tombstones only | "graveyard-ready" |
| Selected currency has Ghosts, none banished | Banish buttons shown | "ghosts-found" |
| At least one Ghost banished, at least one remains | Savings/Soul Score updated live | "banished" |
| Every Ghost of the currency banished | Certificate call-to-action | "all-banished" |
| Canvas/Image unavailable during PNG export | `role="alert"`: "The certificate would not rise. Tap Download Death Certificate to try again." | unchanged |
| `select-currency` with unknown currency | State unchanged, no visible change | unchanged |
| `banish` with unknown/already-banished Ghost_Id | State unchanged | unchanged |

## Testing Strategy

**Analysis generators.** `recurring.testkit.ts` builds a reference model (group by
`currency|normalisedDescription|minor`, sort Month_Index, scan for a run of 3 consecutive values)
independent of `recurring.ts`'s implementation, used by Property 4. Other analysis tests reuse
`fc.array` of a `TransactionSpec` arbitrary (date within a bounded calendar range, signed minor
amount, small description alphabet) built locally in each `*.property.test.ts`, following the
Module 1 pattern of one arbitrary per axis (`money.testkit.ts`, `calendar.testkit.ts`).

**React Testing Library.** One `*.test.tsx` per screen component (`ImportScreen`, `GraveyardView`,
`LightsOnTable`, `GhostGuide` via `GraveyardApp`, `DeathCertificate`) using
`@testing-library/user-event` for clicks, typing and keyboard interaction (Tab, Enter, Space),
mirroring `LandingScreen.test.tsx`'s structure (`afterEach(cleanup)`, `data-theme` reset).

**Keyboard tests.** Every actionable screen gets at least one test that tabs to each control in
order and activates it with Enter/Space instead of a click, per Requirement 15.3.

**Reduced motion.** `GraveyardView.css` declares the ghost-float animation; a CSS-level test is not
feasible in jsdom, so Requirement 15.5 is covered by a static assertion test
(`GraveyardView.test.tsx`) that reads the stylesheet text and asserts it contains a
`@media (prefers-reduced-motion: reduce)` block that sets `animation: none`, the same technique
`tokens.css`'s own reduced-motion block uses.

**Contrast test.** No new Token_Pair is introduced (Requirement 15.6 lists pairs already defined in
`tokens.css`), so the existing `src/ui/a11y/contrast.example.test.ts` and
`contrast.property.test.ts` are reused; the design does not add a second contrast test file. Reading
`tokens.css` from disk only happens in files whose first line is `// @vitest-environment node`,
matching the existing `contrast.example.test.ts`.

**"Req N.M" naming rule.** Every test title that covers an acceptance criterion contains the literal
tag `Req N.M` (e.g. `Req 3.11`), following the Module 1 convention in `samples.test.ts` and
`src/core/index.test.ts`.

**Lint rules unchanged.** `eslint.config.js` is not edited; Module 2 files must pass the existing
`src/core/**` and `src/ui/**` blocks unmodified (Requirement 17.6).

**Owner mutation checks (three places).** Recurring detection (`recurring.ts`), Soul Score and fog
(`soul-score.ts`, `fog.ts`), and the Reducer (`app-state.ts`) get an explicit manual mutation check
during implementation review: the owner introduces one deliberate bug in each (e.g. off-by-one in
the consecutive-month run length, a `<=` flipped to `<` in the fog clamp, forgetting to clear
`budgetError` on `select-currency`) and confirms the property/example tests fail, then reverts.
This is a review step, not an automated test, and is recorded as a task-completion check in the
tasks document.

## Traceability

| Requirement | Source file(s) | Test file(s) |
| --- | --- | --- |
| 1 Normalisation | `src/core/analysis/normalise.ts` | `normalise.test.ts`, `normalise.property.test.ts` |
| 2 Grouping | `src/core/analysis/group.ts` | `group.test.ts`, `group.property.test.ts` |
| 3 Recurring detection | `src/core/analysis/recurring.ts`, `recurring.testkit.ts` | `recurring.test.ts`, `recurring.property.test.ts`, `samples.test.ts` |
| 4 Totals and averages | `src/core/analysis/totals.ts` | `totals.test.ts`, `totals.property.test.ts` |
| 5 Fog | `src/core/analysis/fog.ts` | `fog.test.ts`, `fog.property.test.ts` |
| 6 Savings | `src/core/analysis/savings.ts` | `savings.test.ts`, `savings.property.test.ts` |
| 7 Soul Score | `src/core/analysis/soul-score.ts` | `soul-score.test.ts`, `soul-score.property.test.ts` |
| 8 State reducer | `src/ui/state/app-state.ts` | `app-state.test.ts`, `app-state.property.test.ts` |
| 9 Import screen | `src/ui/import/ImportScreen.tsx`, `CurrencySelect.tsx` | `ImportScreen.test.tsx` |
| 10 Graveyard SVG | `src/ui/graveyard/GraveyardView.tsx`, `tombstone-layout.ts`, `BudgetInput.tsx`, `src/core/analysis/tombstone-size.ts` | `GraveyardView.test.tsx`, `tombstone-layout.test.ts`, `tombstone-size.test.ts`, `tombstone-size.property.test.ts` |
| 11 Ghost guide texts | `src/ui/guide/guide-text.ts`, `GhostGuide.tsx` | `guide-text.test.ts` |
| 12 Banish and undo | `src/ui/graveyard/GraveyardView.tsx`, `src/core/analysis/savings.ts` | `GraveyardView.test.tsx`, `savings.test.ts` |
| 13 Lights-On table | `src/ui/graveyard/LightsOnTable.tsx` | `LightsOnTable.test.tsx` |
| 14 Death Certificate | `src/core/analysis/certificate-text.ts`, `src/ui/exorcism/DeathCertificate.tsx`, `certificate-export.ts` | `certificate-text.test.ts`, `certificate-text.property.test.ts`, `DeathCertificate.test.tsx` |
| 15 Accessibility | all `src/ui` view files, `src/ui/a11y/contrast.ts` (reused) | `GraveyardView.test.tsx`, `ImportScreen.test.tsx`, `LightsOnTable.test.tsx`, `contrast.example.test.ts` |
| 16 Privacy and no network | all Module 2 files; scan test | new file in `tests/` (see Open issues) |
| 17 Lint boundaries | `eslint.config.js` (unchanged) | `tests/eslint-purity.test.ts` (reused, unchanged) |
| 18 Tests | all `*.test.ts(x)` and `*.property.test.ts` files above | same files |
| 19 README and scope | `README.md` | `tests/repo-conformance.test.ts` (reused) |

## Sample data change

**Problem.** `CSV_SAMPLE` (`src/samples/csv-sample.ts`) ends with one lonely April row
(`2026-04-02,Crypt Cafe,-10.60`). Under Requirement 4.7, the Latest_Month is `2026-04` and its
`Monthly_Outflow_Total` is only 1060 minor units, far below the default Budget (the
`Average_Monthly_Outflow` across January–April), so the demo's Fog_Level renders near 0% on first
load — a weak first impression of the "fog" visual. The owner decision: keep the fog rule exactly as
specified (Requirement 5) and instead make the sample's April look like a real month by adding
roughly 10–12 more April rows.

**Constraints that the added rows must satisfy** (so `samples.test.ts` keeps passing unmodified
except where noted):
- `Req 17.2`: total CSV transaction count must stay in `[30, 40]`. The file currently has 30 rows
  (29 data rows after the header... counted: 30 data lines, i.e. 30 transactions). Adding 10 rows
  would reach 40 (the allowed maximum); adding 12 would reach 42 and **break** the existing bound.
  **Only 9 or 10 rows may be added**, not the full "10 to 12" the brief allows, or `Req 17.2`'s
  `toBeLessThanOrEqual(40)` assertion fails. This is flagged below as an Open issue rather than
  silently narrowing the brief.
- `Req 17.4` (span 80–100 days): the sample currently spans from `2026-01-03` to `2026-04-02`, a
  90-day span. New April rows must land on or before `2026-04-02` (the existing last date) — using
  that same date or earlier April dates keeps the span at 90 days. Do not add any row after
  `2026-04-02`.
- `Req 17.5` (exactly the three existing Ghosts, unchanged amounts): do **not** add a fourth
  `2026-04` occurrence of "Spectral Streaming" (-15.99), "Gloom Gym" (-29.00) or "Moonlight Cloud
  Storage" (-2.99) — each already has its third consecutive occurrence in March, so a Ghost's
  3-month run is already satisfied Jan–Mar or Feb–Apr depending on data; adding a fourth same-amount
  row in April is harmless to Requirement 3's "at least 3 consecutive months" rule but must keep the
  *same* amount (any new row for one of these three names must use a different amount, or be left
  out, to avoid accidentally creating ambiguity about which occurrences form the Ghost run — simplest
  is to not touch these three names at all in the new rows).
- `Req 17.6` (irregular spending, `>= 10` distinct amounts across `Hollow Hill Grocers`, `Crypt
  Cafe`, `Raven Rides`; exactly 2 inflows, 1 refund, 1 salary; every `|minor| <= salary`): new rows
  should draw only from the existing three irregular merchant names (or reuse `Crypt Cafe`, already
  present in April) with new fictional amounts, and must add no new inflow, refund or salary row.
- `Req 17.7` (merchant list present): unaffected — no new merchant name is introduced.
- `Req 17.8` (no 7+ digit group): new amounts must stay low (under $1,000) like existing rows, so no
  digit-group risk.
- `Req 11.9` (exact three Ghost amounts in USD): unaffected since the three Ghost names/amounts are
  not touched.

**Concretely, add 9 new April data rows** (keeping total at 39, within `[30, 40]`), each dated
`2026-04-01` or `2026-04-02` (on or before the existing last date, so the span stays 90 days), using
only `Hollow Hill Grocers`, `Crypt Cafe` and `Raven Rides` with new fictional amounts not otherwise
used by those merchants in the file (to keep "irregular spending" visibly irregular), for example
(illustrative only — exact amounts are a later task's choice, not fixed by this design):
`-41.15, -19.80, -6.40, -27.90, -33.20, -8.15, -52.60, -16.75, -24.05`. No new merchant, no new
Ghost, no change to any of the three existing Ghost amounts, no row after `2026-04-02`.

**Test file changes required:**
- `samples.test.ts` `Req 17.2` assertion bound (`toBeLessThanOrEqual(40)`) does not need to change —
  39 fits. No edit needed there.
- `Req 17.6`'s `toBeGreaterThanOrEqual(10)` distinct-amount check for the three irregular merchants
  is satisfied more easily with 9 more irregular rows; no edit needed.
- No other assertion in `samples.test.ts` needs to change, **provided** the implementer adds at most
  9–10 rows (not up to 12) and keeps every new row on or before `2026-04-02`.

**SMS sample.** `SMS_SAMPLE` already ends with an April **reversal** row
(`MRT30QXZ9K ... Reversal of MRT29QXZ9K ... on 2/4/26`), which is the sample's one refund/reversal
and is already accounted for in `Req 17.6`. The brief's fog concern is specific to the CSV sample
(used as the first/default Summon path in the UI); the design makes **no change** to
`sms-sample.ts`, since the SMS sample's April already carries a transaction and an equivalent "weak
fog" problem is not identified for it. If the owner wants the SMS sample's April also fleshed out for
visual parity when a user picks the SMS sample, that is an open question, listed below.

The edit to `csv-sample.ts` (and, if the owner answers the open question below, `sms-sample.ts`) is a
later implementation task, not performed in this design step.

## Risks

1. **Consecutive-month detection across year boundaries and gaps.** Off-by-one errors in Month_Index
   arithmetic (December→January, or a gap month breaking a run that should not break) are the most
   likely source of a wrong Ghost list. Mitigated by the model-based Property 4 and a hand-picked
   December/January example test.
2. **Integer log-scaled tombstone size with no `Math.log`.** Computing an integer base-2 logarithm
   without `Math.log2` (which is fine numerically but the requirement insists on "integer method")
   needs a bit-shift loop (`while (v >>= 1) bits++`) or `Number.prototype` bit tricks; getting the
   `MIN`/`MAX` mapping and the "largest total → exactly MAX" boundary exactly right needs care, shown
   precisely in Property 10 and the single-tombstone special case (Requirement 10.6).
3. **SVG → canvas → PNG export in jsdom.** jsdom does not implement canvas 2D context or image
   decoding, so `certificate-export.ts` must be a thin, fully mockable layer; the test suite replaces
   `HTMLCanvasElement.prototype.getContext`, the `Image` constructor and the anchor `download` click
   with fakes (`certificate-export.testkit.ts`), and the pure `buildCertificateSvgText` is tested
   without any of this.
4. **Average_Monthly_Outflow's "gap months" rule.** Counting calendar months between first and last
   Outflow month inclusive — even ones with zero Outflow — requires care distinct from simply
   counting distinct Month_Keys present; getting this wrong silently skews both the default Budget
   and the Soul Score (which divides by this average).
5. **Reducer invariant across `select-currency`, `banish` and `start-over` interacting.** Keeping
   `banishedSet` scoped to the current currency while supporting round-trip banish/bring-back and a
   deterministic `start-over` that preserves only `lightsOn` is the most state-heavy piece of logic;
   Properties 12–14 target exactly this.

## Decisions

- **D1 — `src/ui/state` is a new folder not listed in `tests/repo-conformance.test.ts`'s folder-
  layout block E.** That test only requires specific folders to *exist and contain `.gitkeep`*; it
  does not forbid new folders. `src/ui/state`, `src/ui/guide`, `src/ui/exorcism` additions (exorcism
  already exists per block E) need no test change, but `src/ui/import` and `src/ui/graveyard`
  already exist (with `.gitkeep`) and will stop being empty — Requirement 19.13 already anticipates
  this ("replace that description with a description of the folder content" in the README).
  `src/ui/state` and `src/ui/guide` are new and must be added to README's "Project structure" block
  (Requirement 19.11) for `tests/repo-conformance.test.ts`'s "lists only paths that exist" check to
  keep passing, and no test needs editing for the new folders themselves.
- **D2 — No new npm dependency.** The SVG-to-PNG export uses only the browser `Image`, `canvas`,
  `Blob`/`URL.createObjectURL`/`URL.revokeObjectURL` and an anchor `download` click, all native
  Web APIs, consistent with `tech.md` and Requirement 17.6.
- **D3 — `tombstone-layout.ts` is pure and framework-free**, kept in `src/ui` (not
  `src/core/analysis`) because it returns SVG pixel coordinates, a presentation concern, even though
  it contains no React/DOM code; this keeps `src/core/analysis` focused on money/date/count logic
  only, per `graveyard.md`'s "Analysis lives in src/core/analysis ... UI lives in src/ui".
- **D4 — `normaliseDescription` is exported from `src/core/analysis/index.ts`** but not necessarily
  re-exported through the top-level `src/core/index.ts` barrel, since no UI code outside `analyse.ts`
  needs it directly; final barrel surface is confirmed during implementation against actual UI
  import needs (Requirement 17.9 only requires "without changing the existing exports", not an
  exhaustive new list here).

## Open issues

1. **Requirement 16.9 needs file access, so it cannot live in `src/ui` or `src/core/analysis`.** As
   flagged in the task brief: criterion 16.9 ("THE Test_Suite SHALL scan the files of `src/ui` and
   `src/core/analysis` for the forbidden network names and for the storage names of criterion 3")
   describes a test that reads source files from disk, which `src/`-tree test files cannot do under
   this project's environment split (jsdom, no `node:fs`). The design places this test in
   `tests/network-scan.test.ts` with `// @vitest-environment node` as its first line, following the
   existing pattern of `tests/eslint-purity.test.ts` and `tests/repo-conformance.test.ts`. The
   requirements document was not changed for this; the owner decides whether to accept this location
   or to amend Requirement 16.9's wording to say `tests/` explicitly.
2. **CSV sample row count: "10 to 12" rows vs. the existing "30 to 40" total bound.** The brief asks
   for "about 10 to 12 more April rows," but the sample already has 30 rows, and `Req 17.2` cwaps the
   total at 40. Adding 12 rows would reach 42 and fail that existing assertion unless `samples.test.ts`
   is also edited to raise the cap — which the brief says should not be needed ("samples.test.ts
   keeps passing"). This design resolves the conflict by capping the addition at **9 rows** (reaching
   39 total), inside both the "about 10" tolerance and the existing `<= 40` bound, and flags this
   rather than silently stretching the test's cap. The owner should confirm 9 rows is acceptable, or
   explicitly authorize raising `Req 17.2`'s upper bound to accommodate a full 12-row addition.
3. **Should `sms-sample.ts` also get fuller April data for visual parity?** The fog-fix brief only
   discusses the CSV sample. The SMS sample's April already has a transaction (the reversal), so no
   test bound is at risk either way; the owner should confirm whether parity is wanted or the SMS
   sample is left as is.
