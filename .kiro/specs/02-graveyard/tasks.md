# Implementation Plan: Module 2 - Graveyard

## Overview

This plan builds Module 2 in dependency order: pure analysis first (tasks 1 and 2), then the reducer (3), then the screens (4 to 8), then the integration of the whole flow (9), the remaining P2 properties (10), the README (11) and a final verification (12). Each task is one prompt-sized unit with its own tests. Test files sit next to their source files and follow the design's File layout. Test titles name the criteria they cover as "Req N.M", and property tests carry their Priority_Tag ("P1" or "P2") in the title, with at least 100 runs. No new dependency is added, `eslint.config.js` stays unchanged, and no work of a later module is done.

## Tasks

- [x] 1. Analysis part 1: normalise, group and recurring detection (src/core/analysis)
  - Create `normalise.ts` (`normaliseDescription`), `group.ts` (`Tombstone`, `groupOutflows`, `currenciesWithOutflow`) and `recurring.ts` (`Ghost`, `detectGhosts`, Ghost_Id as `currency|normalised|minor`, Month_Index runs of at least 3 consecutive months, December to January counts as consecutive). Integer arithmetic only, no `Date`, no `any`, imports only from `src/core/model` and from the analysis folder.
  - Create `recurring.testkit.ts` with an independent reference model of Ghost detection (group by currency, description and amount, sort Month_Index, scan for a run of 3). Testkits are never exported by the barrel.
  - Write example tests `normalise.test.ts`, `group.test.ts`, `recurring.test.ts`. Include a December to January example, a gap-month example, a same-month duplicate example, a same-description different-amount example, an empty-input example, and the CSV sample giving exactly the three Ghosts "Spectral Streaming" (1599), "Gloom Gym" (2900), "Moonlight Cloud Storage" (299) in USD (Req 3.11).
  - Write P1 property tests: `normalise.property.test.ts` (Property 1: idempotence, no leading or trailing space, no doubled whitespace, no A-Z, case and whitespace insensitivity, never throws), `group.property.test.ts` (Property 2 partition, total preserved, determinism, no cross-currency mixing; Property 3 ordering), `recurring.property.test.ts` (Property 4 model-based match and inflow-invariance; Property 5 Ghost ordering).
  - Do not remove `src/core/analysis/.gitkeep` (`tests/repo-conformance.test.ts` requires it).
  - Owner mutation check on recurring detection happens after this task (see Notes).
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 3.11, 17.1, 17.2, 17.3, 17.8, 17.10, 18.1, 18.2, 18.12_

- [x] 2. Analysis part 2: totals, average month, fog, savings, Soul Score, tombstone size, buckets, orchestration and barrel exports
  - Create `totals.ts` (`monthlyTotals`, `latestMonth`, `averageMonthlyOutflow` counting every calendar month from first to last Outflow month, rounded down), `fog.ts` (`fogLevel`, budget below 1 treated as 1, clamped 0 to 100), `savings.ts` (`yearlySavings`, `savingsTotal`), `soul-score.ts` (`ghostShare`, `soulScore`, average 0 gives 100), `tombstone-size.ts` (`MIN_TOMBSTONE_SIZE` 48, `MAX_TOMBSTONE_SIZE` 160, integer base-2 logarithm, largest total gives MAX).
  - Create `certificate-text.ts` with only the Bucket functions `ghostShareBucket` and `fogLevelBucket` (the SVG text builder comes in task 8). Create `analyse.ts` (`CurrencyView`, `buildCurrencyViews`, `defaultBudgetMinor` as max(average, 1)) and `index.ts`.
  - Edit `src/core/index.ts` to add only the new analysis exports; keep every existing export unchanged.
  - Write example tests `totals.test.ts`, `fog.test.ts`, `savings.test.ts`, `soul-score.test.ts`, `tombstone-size.test.ts`, `certificate-text.test.ts` (bucket edges 0, 9, 10, 24, 25, 49, 50, 100 and fog edges 24, 25, 74, 75), `analyse.test.ts`. Include CSV sample and SMS sample examples for the Soul Score before and after banishing and for the Savings_Total (Req 18.9).
  - Write P1 property tests: `totals.property.test.ts` (Property 6 total preserved and rounding bound), `fog.property.test.ts` (Property 7), `savings.property.test.ts` (Property 8 linearity and incremental add), `soul-score.property.test.ts` (Property 9), `tombstone-size.property.test.ts` (Property 10).
  - Add a barrel test in `src/core/index.test.ts` style that the new exports exist and the old ones are unchanged (Req 17.9). Edit only the barrel assertions; keep existing tests.
  - Owner mutation check on Soul Score and fog happens after this task (see Notes).
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 10.3, 10.4, 10.5, 10.6, 14.5, 14.6, 17.1, 17.2, 17.9, 18.2, 18.9_

- [x] 3. State: reducer, actions and context (src/ui/state)
  - Create `app-state.ts` with `Stage`, `GuideState`, `AppState`, `Action`, `initialState(lightsOn?)`, `appStateReducer`, `guideStateFor`. No React or DOM import. The Reducer calls `importText` with format "auto" (sample buttons use the matching format) and `buildCurrencyViews`, picks the currency with the largest total outflow, resets Banished_Set and budget text on import and on select-currency, parses the budget as a positive amount with `parseAmountText` (invalid text keeps the previous Budget and sets `budgetError`), and keeps `lightsOn` on start-over.
  - Create `AppStateProvider.tsx`: a thin context around `useReducer(appStateReducer, initialState())` that sets `data-theme` on the document element using `Theme` and `nextTheme` from `src/ui/theme.ts`.
  - Create `app-state.testkit.ts` with arbitraries for actions and action sequences (used by task 10).
  - Write `app-state.test.ts` example tests for every action and every guard: set-text, summon, both load-sample formats, import with no Transaction, import with no Outflow, select-currency known and unknown, set-budget valid and invalid, banish known, unknown and repeated, bring-back that empties the set (Stage back to "seance"), toggle-lights-on, start-over keeping `lightsOn`, and `guideStateFor` for each Guide_State.
  - `src/ui/state` is a new folder with real files, so it needs no `.gitkeep`.
  - Owner mutation check on the reducer happens after this task (see Notes).
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.9, 8.10, 8.11, 8.12, 8.13, 8.14, 8.15, 8.16, 13.1, 17.4, 17.5, 17.8, 18.12_

- [x] 4. GhostGuide with the text constants module (src/ui/guide)
  - Create `guide-text.ts` with the seven `GUIDE_LINES` constants, written exactly as in Requirement 11.2 to 11.9 (the two "ghosts-found" variants as a function of N), and a function that maps a `GuideState` and a ghost count to the line. No brand name, no insult, no digit group of 7 or more digits.
  - Create `GhostGuide.tsx`: one line in `role="status"`, an inline SVG ghost icon with `aria-hidden="true"`, styled only with token variables, in Lights-On mode only `--surface-bg` and `--surface-text`.
  - Write `guide-text.test.ts`: every line compared with the exact string of Requirement 11, each line names an existing button label, no 7-digit group, no brand name.
  - Write `GhostGuide.test.tsx` with React Testing Library: one `role="status"` element, one line, icon hidden from assistive technology, Lights-On colours.
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.8, 11.9, 11.10, 11.11, 11.12, 11.13, 13.9, 15.10, 18.6, 18.7_

- [x] 5. ImportScreen and BudgetInput with React Testing Library tests (src/ui/import, src/ui/graveyard)
  - Create `src/ui/import/ImportScreen.tsx`: labelled paste box, "Summon" button, "Try with haunted sample data (CSV)" as the first and largest button, "Try with haunted sample data (Mobile-money SMS)", format feedback line ("Detected format: CSV", "Detected format: Mobile-money SMS", "Format not recognised", none for empty or whitespace text) using `detectFormat`, issues list with line, exact message and excerpt under the heading "Lines I could not read", and a "Start over" button in the Seance and Exorcism stages. No file input, no drop zone, no clipboard permission request.
  - Create `src/ui/import/CurrencySelect.tsx`: labelled select, shown only when several currencies have Outflows.
  - Create `src/ui/graveyard/BudgetInput.tsx`: label "Monthly budget (CODE)", `role="alert"` message "That budget is not a positive amount. Type a number like 500 or 500.00." in `--blood-text`.
  - Write `ImportScreen.test.tsx`, `CurrencySelect.test.tsx` and `BudgetInput.test.tsx` with `@testing-library/user-event`: sample buttons reach the graveyard in one click, format feedback cases, issues list in input order, import with issues keeps the list above the graveyard, no-Outflow and no-Transaction cases show the right Guide_State, text edits keep the last result, Start over, and keyboard-only operation (Tab order, Enter and Space).
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 9.9, 9.10, 9.11, 9.12, 9.13, 9.14, 10.11, 10.12, 15.3, 15.9, 16.6, 18.6_

- [x] 6. GraveyardView SVG: tombstones, ghosts, fog and text equivalents (src/ui/graveyard)
  - Create `tombstone-layout.ts` (pure SVG coordinates for at most 12 tombstones and their ghosts, no NaN, inside the view box) and `GraveyardView.tsx` with `GraveyardView.css`.
  - The SVG has `role="img"`, an `aria-label` (tombstone count, ghost count, fog level), `<title>` and `<desc>`. Tombstone height from `tombstoneSize`; epitaph "name" plus "seen N months", name cut to 17 characters plus "…" in the SVG text only; "and N more tombstones in Lights-On mode" when more than 12; one ghost shape per unbanished Ghost in `--ghost`; fog layer with opacity 0 at fog 0 and at least 0.6 at fog 100, drawn under the epitaph text. Colours only through token variables. Every tombstone group has `tabindex="0"` and an `aria-label` with name, months seen, total with currency code and whether a Ghost haunts it.
  - Text summary: tombstone count, unbanished ghost count, "Fog N% of budget", "Soul Score N", Savings_Total with currency code. Include the `BudgetInput` and the `CurrencySelect`.
  - Banish list next to the SVG: "Banish" with "saves X CODE a year" and an accessible name with Tombstone_Name, Yearly_Savings and currency code; replaced by "Bring back" when banished; focus stays on the replacing button of the same Ghost. "Saved per year: X CODE" and "Soul Score: N" in `aria-live="polite"`. Amounts through `formatMoney` with the currency code.
  - CSS: ghost float animation of small vertical movement, with `@media (prefers-reduced-motion: reduce)` setting `animation: none`; no hard-coded colour; no outline removal.
  - Write `tombstone-layout.test.ts` and `GraveyardView.test.tsx` (SVG attributes, 12-tombstone cap, epitaph cut, fog opacity bounds, ghost hidden after banish, live Savings_Total and Soul Score updates, focus after Banish and Bring back, keyboard use, stylesheet text contains the reduced-motion block, stylesheet has no hard-coded colour and no external URL).
  - _Requirements: 10.1, 10.2, 10.7, 10.8, 10.9, 10.10, 10.13, 10.14, 10.15, 10.16, 10.17, 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 12.8, 15.1, 15.2, 15.4, 15.5, 15.7, 15.12, 16.4, 18.6_

- [x] 7. LightsOnTable with the same Banish buttons (src/ui/graveyard)
  - Create `LightsOnTable.tsx`: HTML `table` with a `caption`, `th scope="col"` headers "Tombstone", "Months seen", "Total spent", "Ghost", "Action", one row per Tombstone without the 12 limit, "Yes, X CODE a month" or "No" in the Ghost cell, the same Banish and Bring back buttons as task 6 (extract a shared button component only if needed, inside `src/ui/graveyard`), plus the Budget_Input, fog, Soul Score and Savings_Total texts. Only `--surface-bg` and `--surface-text` for colour. Wire the view so that Lights-On shows the table instead of the SVG.
  - Write `LightsOnTable.test.tsx`: columns and caption, all tombstones shown (more than 12 in the example), Ghost cell texts, Banish and Bring back work and update the totals, the set of Ghosts with Banish buttons equals the set in the SVG view for the sample data (Req 13.10), keyboard use, no colour tokens other than the two surface tokens in the table styles.
  - _Requirements: 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.8, 13.10, 12.1, 12.3, 15.3, 15.8, 18.6_

- [x] 8. DeathCertificate: SVG text builder, browser-only PNG function and privacy properties
  - Extend `src/core/analysis/certificate-text.ts` with `CertificateCounts` and the pure `buildCertificateSvgText`. The SVG shows only the title "Death Certificate", counts of tombstones, ghosts found and ghosts banished, the Ghost_Share Bucket, the Fog Bucket and the Soul Score. It has `<title>` and `<desc>` with the same items as text, token colours only (text pairs of at least 4.5:1), no external font, image or script, no amount, name, description, date or digit group of 4 or more digits.
  - Create `src/ui/exorcism/certificate-export.ts`: the thin browser layer (SVG text to `Blob`, `blob:` object URL, `Image`, canvas, PNG, anchor download "death-certificate.png", object URL revoked after the download starts, no network). Failure of the canvas context or the image load is reported to the caller.
  - Create `certificate-export.testkit.ts` (fakes for canvas context, `Image` and the download link) and `DeathCertificate.tsx` (button "Download Death Certificate", available in Lights-On mode, `role="alert"` message "The certificate would not rise. Tap Download Death Certificate to try again." on failure).
  - Write `certificate-text.property.test.ts` (Property 11, P1): with distinctive generated descriptions and amounts, the SVG text contains no description, no Tombstone_Name, no decimal text of an Outflow value, and no digit sequence other than counts, Soul Score and Bucket digits; also no phone-like digit group.
  - Extend `certificate-text.test.ts` with example tests for the exact SVG items, `<title>` and `<desc>`, token colours and the contrast of the used pairs.
  - Write `DeathCertificate.test.tsx` with the fakes: download name, `blob:` URL used and revoked, PNG failure alert, retry, no `fetch` call, keyboard activation.
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7, 14.8, 14.9, 14.10, 14.11, 14.12, 14.13, 13.11, 16.5, 18.5, 18.6, 18.11_

- [x] 9. App integration: full flow, CSV sample change, contrast test, network-scan test and end-to-end test
  - Create `src/ui/GraveyardApp.tsx`: provides the state, renders `LandingScreen` (heading, tagline and Lights-On toggle, unchanged) as the first state, then ImportScreen, GhostGuide, GraveyardView or LightsOnTable and DeathCertificate by Stage. One `h1` ("Ledger Mortis"), landmark `main`, logical heading order. Edit `src/App.tsx` only as far as needed to render `GraveyardApp`. Do not edit `LandingScreen.tsx`.
  - Edit `src/samples/csv-sample.ts` as in the design's "Sample data change" section: add 9 fictional April rows dated `2026-04-01` or `2026-04-02` for the merchants "Hollow Hill Grocers", "Crypt Cafe" and "Raven Rides" with new amounts, so the total is 39 rows, the span stays 90 days and the three Ghosts are unchanged. Do not edit `src/samples/sms-sample.ts`. Adjust `src/samples/samples.test.ts` only if an assertion fails (the design expects none; if a bound changes, document why in a comment with the Req tag).
  - Create `tests/contrast-tokens.test.ts` (first line `// @vitest-environment node`): read the token values from `src/styles/tokens.css` and check with `src/ui/a11y/contrast.ts` that bone on ink, bone on fog, ghost on ink, ghost on fog, ember on ink, ember on fog, blood-text on ink, blood-text on fog and ink on bone are at least 4.5:1; check that `--blood` is not used for text color in the Module 2 style sheets.
  - Create `tests/network-scan.test.ts` (first line `// @vitest-environment node`): scan `src/ui` and `src/core/analysis` for `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`, `localStorage`, `sessionStorage`, `indexedDB`, `document.cookie`, `<script` and external URLs, excluding the scan test itself and test files that name the strings as data (state the exclusion rule in a comment).
  - Create `src/ui/GraveyardApp.test.tsx`: end-to-end flow with the CSV sample (click sample button, graveyard shown, three ghosts found, banish all three, Soul Score 100, Savings_Total equals 12 times the three amounts, Bring back undoes, Lights-On shows the table, Start over returns to Summon), the same with the SMS sample, a keyboard-only run through the flow, and `LandingScreen.test.tsx` left unchanged and passing.
  - _Requirements: 8.15, 9.3, 13.1, 13.9, 13.11, 15.3, 15.6, 15.8, 15.11, 16.1, 16.2, 16.3, 16.4, 16.7, 16.8, 16.9, 17.4, 18.8, 18.9, 19.7, 19.8_

- [x] 10. All remaining P2 properties, one bullet per test file
  - Done on 2 Dec: `src/ui/state/app-state.property.test.ts` (Properties 12 to 15, at least 120 runs each); `tombstone-layout.property.test.ts` existed already.
  - `src/ui/state/app-state.property.test.ts`: Property 12 [P2] (never throws on arbitrary action sequences and the Banished_Set only holds Ghost_Ids of the Selected_Currency), Property 13 [P2] (determinism: the same sequence twice from the initial state gives equal states), Property 14 [P2] (banish then bring-back restores the previous Banished_Set), Property 15 [P2] (select-currency with an unknown currency leaves the state unchanged). Use `app-state.testkit.ts` from task 3; at least 100 runs each.
  - `src/ui/graveyard/tombstone-layout.property.test.ts`: [P2] layout positions are finite integers inside the view box for any 0 to 12 tombstones and any ghost counts, and the layout is deterministic (supports Req 10.1 and Req 10.2).
  - Check that every P2 title contains "P2" and its Req tags, and that each property file runs at least 100 cases.
  - _Requirements: 8.17, 8.18, 8.19, 8.9, 10.1, 10.2, 18.3, 18.4_

- [x] 11. README updates and hooks mention
  - Done on 2 Dec together with spec 03 task 8. The Project structure block lists folders and the main files instead of every file, to stay readable; `tests/repo-conformance.test.ts` still checks that every listed path exists.
  - Edit `README.md` only. Describe the flow Summon, Seance, Exorcism and the two sample buttons. Document the ghost rule (same normalised description and same amount in at least 3 consecutive months, one currency), the Soul Score formula, the fog formula, the Yearly_Savings rule and the default Budget. Document the known limits (one currency at a time, at most 12 tombstones in the SVG, whole-month averaging that includes a partial first or last month, ghosts found only with an equal amount, no persistence). State that the Death Certificate shows only counts, Buckets and the Soul Score. List the out-of-scope items (persistence, other import formats, a haunted-house view, currency conversion, sharing to social sites).
  - Keep the existing privacy statement, the words "integer" and "minor units", the Node range line equal to `engines.node`, and all ten headings checked by `tests/repo-conformance.test.ts`.
  - Update the "Project structure" block: list every file and folder that Module 2 adds (source files, test files, testkits, `src/ui/state/`, `src/ui/guide/`, `tests/contrast-tokens.test.ts`, `tests/network-scan.test.ts`) with two-space indentation per level, a trailing "/" on folders and a short description; replace "empty, reserved for a later module" for `src/core/analysis/`, `src/ui/import/`, `src/ui/graveyard/` and `src/ui/exorcism/` with real descriptions; list no path that does not exist.
  - Add a short mention of the two Kiro hooks `core-tests-on-save` and `requirement-coverage-after-task` in the README section where Kiro usage is described ("Built with Kiro").
  - Run no new test file; `tests/repo-conformance.test.ts` must pass unchanged.
  - _Requirements: 19.1, 19.2, 19.3, 19.4, 19.5, 19.6, 19.9, 19.10, 19.11, 19.12, 19.13, 16.7_

- [x] 12. Final verification: lint, tests, types, build, format, scope check and coverage script
  - Done on 2 Dec with spec 03 task 8. The coverage script leaves only 18.13 (the task split, checked by inspection). Requirement 13 and criteria 8.15 and 15.8 are marked superseded: Lights-On mode is removed (03-atmosphere Requirement 18).
  - Run `npm run lint`, `npm run test` (single run), `npx tsc --noEmit -p tsconfig.app.json` (or the project's type-check script), `npm run build` and `npx prettier --check .`; fix every failure in Module 2 files only (format Module 2 files with prettier if the check fails on them).
  - Scope check: list the files changed by Module 2 and confirm that nothing outside `src/core/analysis`, `src/ui`, `src/core/index.ts`, `src/core/index.test.ts`, `src/App.tsx`, `src/samples/csv-sample.ts`, `src/samples/samples.test.ts`, `tests/contrast-tokens.test.ts`, `tests/network-scan.test.ts`, `README.md` and `.kiro/specs/02-graveyard` changed; confirm `eslint.config.js` and `package.json` are unchanged; confirm the `.gitkeep` files required by `tests/repo-conformance.test.ts` still exist.
  - Run a read-only Node script passed on stdin (no file written, nothing modified): it reads `.kiro/specs/02-graveyard/requirements.md`, extracts every acceptance criterion number N.M, scans all `*.test.ts`, `*.test.tsx` and `*.property.test.ts` files under `src` and `tests` for "Req N.M" tags (accepting ranges only if written as separate tags), and prints every criterion without a tag. Fix by adding missing tests or tags until the list is empty (Req 18.1, 18.13).
  - _Requirements: 17.6, 17.7, 17.11, 18.1, 18.10, 18.13_

## Notes

- Tasks run one at a time, in order. The owner verifies each task before the next one starts.
- The owner runs the mutation checks by hand: on recurring detection after task 1, on Soul Score and fog after task 2, and on the reducer after task 3 (introduce one deliberate bug, confirm that tests fail, revert).
- The hooks `core-tests-on-save` and `requirement-coverage-after-task` apply to every task.
- The existing `LandingScreen` tests (`src/ui/LandingScreen.test.tsx`) must keep passing after every task.
- No new dependency, no change to `eslint.config.js`, no persistence, no network, no work of a later module.
- Every test title or comment names the criteria it covers as "Req N.M".

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5"] },
    { "id": 5, "tasks": ["6"] },
    { "id": 6, "tasks": ["7"] },
    { "id": 7, "tasks": ["8"] },
    { "id": 8, "tasks": ["9"] },
    { "id": 9, "tasks": ["10"] },
    { "id": 10, "tasks": ["11"] },
    { "id": 11, "tasks": ["12"] }
  ]
}
```
