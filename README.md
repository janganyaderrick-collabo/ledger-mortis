# Ledger Mortis

Paste your transactions. Summon the ghosts of your money. Banish the ones that haunt you.

## What it is

Ledger Mortis is a browser app for seeing where your money goes, built for the Kiroween 2026 hackathon, Costume Contest category. This repository currently contains the Module 0 foundation (project scaffold, tooling, design tokens, and an accessible landing screen) and the Module 1 import parsers. Status: import parsing exists, so pasted CSV or mobile-money SMS text becomes transactions. The graveyard and banishing features do not exist yet.

## Privacy

User transaction data never leaves the browser. There is no backend, no analytics and no third-party script. This is enforced mechanically by lint rules and tests: no network APIs are allowed anywhere in `src`, and `src/core` may not import React or touch the DOM.

## Requirements

- Node.js ^22.12.0 || ^24.0.0 || >=26.0.0
- npm

## How to run

```sh
npm install     # install dependencies
npm run dev     # start the dev server; it prints a local address to open in a browser
npm run build   # type-check and build the static site
npm test        # run the test suite once
npm run lint    # run ESLint with zero warnings allowed
npm run format  # format the repository with Prettier
```

## Project structure

```text
index.html                     HTML entry point
package.json                   scripts, dependencies, Node engines
tsconfig.json                  TypeScript project references
tsconfig.app.json              TypeScript config for the app
tsconfig.node.json             TypeScript config for tooling files
vite.config.ts                 Vite and Vitest config
vitest.setup.ts                test setup
eslint.config.js               lint rules, including the privacy and purity boundaries
src/
  main.tsx                     app entry point
  App.tsx                      root component
  vite-env.d.ts                Vite type declarations
  styles/
    tokens.css                 design tokens, reduced-motion rule
  core/
    index.ts                   public API of the core (the barrel)
    index.test.ts              tests for the barrel exports
    model/
      types.ts                 shared types and format labels
      types.test.ts            type and label tests
      issues.ts                the fixed list of issue messages
      issues.test.ts           issue message tests
      chars.ts                 ASCII character helpers
      chars.test.ts            character helper tests
      money.ts                 money type, amount grammar, formatting
      money.testkit.ts         test generators for money
      money.test.ts            example tests for money
      money.property.test.ts   property-based tests for money
      calendar.ts              date and time validation and parsing
      calendar.testkit.ts      test generators for dates and times
      calendar.test.ts         example tests for the calendar
      calendar.property.test.ts    property-based tests for the calendar
      masking.ts               digit-group masking and excerpts
      masking.testkit.ts       test generators for masking
      masking.test.ts          example tests for masking
      masking.property.test.ts     property-based tests for masking
      ids.ts                   deterministic transaction ids
      ids.testkit.ts           reference hash for tests
      ids.test.ts              example and property tests for ids
    parsers/
      csv-reader.ts            CSV tokenizer
      csv-reader.testkit.ts    CSV writer for tests
      csv-reader.test.ts       CSV tokenizer tests
      csv-parser.ts            CSV rows to transactions
      csv-parser.test.ts       CSV parser tests
      sms-parser.ts            mobile-money SMS messages to transactions
      sms-parser.testkit.ts    SMS writer for tests
      sms-parser.test.ts       SMS parser tests
      detect.ts                format detection
      detect.test.ts           format detection tests
      import-text.ts           the importer entry point
      import-text.test.ts      importer tests
    analysis/                  empty, reserved for a later module
    placeholder.property.test.ts   placeholder property-based test
  ui/
    graveyard/                 empty, reserved for a later module
    exorcism/                  empty, reserved for a later module
    import/                    empty, reserved for a later module
    a11y/
      contrast.ts              WCAG contrast calculation
      contrast.example.test.ts     example tests for contrast
      contrast.property.test.ts    property-based tests for contrast
    LandingScreen.tsx          landing page: haunted scene and the entrance button
    LandingScreen.css          landing screen styles
    LandingScreen.test.tsx     landing screen tests
  samples/
    csv-sample.ts              fictional CSV demo text
    sms-sample.ts              fictional mobile-money SMS demo text
    samples.test.ts            tests for the demo texts
tests/
  eslint-purity.test.ts        tests that enforce the lint boundaries
  repo-conformance.test.ts     tests that check the repository against the spec
.github/
  workflows/ci.yml             runs the checks on every push to main and every pull request
  pull_request_template.md     checklist every module pull request fills in
.kiro/
  steering/                    project rules (tech, product, privacy, design language, parsing)
  specs/                       module specs
  hooks/
    core-tests-on-save.json    runs the core and samples tests when such a file is saved
    requirement-coverage-after-task.json   reports criterion coverage after each spec task
docs/
  CLAUDE_GUIDE.md              notes on working with the assistant
  PROJECT_STATUS.md            project status log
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

`blood` is for fills, borders, graphics and large text only; `blood-text` is for normal-size red text; normal-text pairs are verified at WCAG AA (4.5:1) by tests.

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

## Built with Kiro

- Steering documents in `.kiro/steering` define the tech standards, product, privacy rules and design language.
- A spec in `.kiro/specs/00-foundation` holds the requirements, design and tasks for the foundation module.
- The steering file `.kiro/steering/parsing.md` sets the money, date, error, privacy and identity rules for parsers.
- A spec in `.kiro/specs/01-parsers` holds the requirements, design and tasks for the import parsers.
- Two hooks live in `.kiro/hooks`:
  - `core-tests-on-save.json` runs the `src/core` and `src/samples` tests when such a file is saved.
  - `requirement-coverage-after-task.json` reports criterion coverage after each spec task.
- Property-based tests use fast-check.
- A test suite enforces the lint boundary (no network APIs in `src`, no React or DOM in `src/core`).

## Disclosures

- This project was newly created during the Kiroween 2026 submission period (starting 30 October 2026).
- It uses these starter tools and libraries: Vite, React, TypeScript, Vitest, fast-check, React Testing Library, ESLint, Prettier.
- No pre-existing code from other projects is included.
- Two sound effects are third-party media from Pixabay, used under the Pixabay Content License (free use and modification, no attribution required): "Evil Laugh" (Pixabay id 89423, uploaded by freesound_community) and "Scary Laugh" (Pixabay id 377526, by oliper18). They were trimmed, converted to mono and loudness-normalised with ffmpeg into `src/assets/audio/realm-laugh.mp3` and `src/assets/audio/gate-laugh.mp3`, and the app slows, deepens, layers and echoes them at runtime. They are not covered by the MIT license of this repository; see `src/assets/audio/LICENSE-AUDIO.md`.

## License

MIT. See the [LICENSE](LICENSE) file. The two sound effects in `src/assets/audio/` are excluded: see the Disclosures.
