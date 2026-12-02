# Requirements Document

## Introduction

This specification covers Module 2 of Ledger Mortis: the analysis of imported transactions, the graveyard screen and the Banish action. The module is the "Seance" and "Exorcism" part of the product flow (Summon, Seance, Exorcism). It turns the `ImportResult` of Module 1 into tombstones (groups of outflows), ghosts (recurring charges), a fog level, a Soul Score and a savings total, and it lets the user banish ghosts and see the effect live.

The module delivers three things. First, pure analysis code in `src/core/analysis`: description normalisation, grouping per currency, recurring-charge detection, monthly totals and averages, fog level, yearly savings, Soul Score and tombstone size. Second, the user interface in `src/ui`: an import screen, a graveyard drawn as SVG, a budget input, a ghost guide, Banish and "Bring back" buttons, a Lights-On table and a Death Certificate PNG export. Third, plain React state management with `useReducer` and no new dependency. The existing `LandingScreen` becomes the first state (Summon) of this flow.

The binding rules are in `.kiro/steering/graveyard.md`, `parsing.md`, `design-language.md`, `privacy.md`, `tech.md` and `product.md`. Where this document adds a rule that those files do not state, the rule fills a gap and does not override them. The owner decisions for this module (ghost definition, one currency at a time, log-scaled tombstones, Soul Score formula, fog formula, Death Certificate contents) are written into the requirements below.

Scope boundary: files outside `src/core/analysis`, `src/ui`, `src/core/index.ts` (barrel exports only), `src/App.tsx`, `README.md`, the new test files and this spec directory stay untouched. `eslint.config.js` stays unchanged. The `.gitkeep` files that `tests/repo-conformance.test.ts` requires stay in place. Out of scope: persistence, other import formats, a haunted-house view, currency conversion, sharing to social sites, and the "lit window" visual of `design-language.md`.

### Mapping from areas to requirements

| Area | Requirement |
| --- | --- |
| Normalisation | 1 |
| Grouping | 2 |
| Recurring detection | 3 |
| Totals and averages | 4 |
| Fog | 5 |
| Savings | 6 |
| Soul Score | 7 |
| State reducer | 8 |
| Import screen | 9 |
| Graveyard SVG | 10 |
| Ghost guide texts | 11 |
| Banish and undo | 12 |
| Lights-On table | 13 |
| Death Certificate | 14 |
| Accessibility | 15 |
| Privacy and no network | 16 |
| Lint boundaries | 17 |
| Tests | 18 |
| README and scope | 19 |

## Glossary

- **Module_2**: The scope defined by this specification.
- **Analysis_Module**: The pure TypeScript code in `src/core/analysis`, with no React, DOM, network, storage, randomness or clock.
- **Core_Library**: The pure TypeScript code in `src/core`, as defined by Module 1.
- **Money**: A value `{ minor, currency }` as defined by Module 1: `minor` is a safe integer (negative is money out, positive is money in) and `currency` is three uppercase letters.
- **Transaction**: The record defined by Module 1, with `id`, `occurredOn` (Iso_Date), `amount` (Money), `description` and further fields.
- **ImportResult**: The record defined by Module 1, with `format`, `transactions` and `issues`.
- **Issue**: The record defined by Module 1, with `line`, `message` and `excerpt`.
- **Importer**: The function `importText` of Module 1.
- **Format_Detector**: The function `detectFormat` of Module 1.
- **Outflow**: A Transaction whose `amount.minor` is less than 0. The Outflow value of a Transaction is the absolute value of `amount.minor`.
- **Inflow**: A Transaction whose `amount.minor` is greater than 0. A Transaction with `amount.minor` equal to 0 is neither an Outflow nor an Inflow and is ignored by the Analysis_Module.
- **Month_Key**: The text "YYYY-MM" made of the first 7 characters of an Iso_Date.
- **Month_Index**: The integer `year * 12 + (month - 1)` of a Month_Key. Two Month_Keys are consecutive when their Month_Index values differ by exactly 1.
- **Normalised_Description**: The result of the Normaliser: the description trimmed, with every run of whitespace replaced by one space, and with every ASCII letter A to Z changed to a to z. Other characters stay unchanged.
- **Normaliser**: The function in the Analysis_Module that produces a Normalised_Description.
- **Tombstone**: One group of Outflows that have the same currency and the same Normalised_Description.
- **Tombstone_Name**: The description of the first Outflow of the Tombstone in input order, trimmed and with whitespace runs collapsed to one space, in its original letter case. The Normalised_Description with the empty text uses the Tombstone_Name "(no description)".
- **Tombstone_Total**: The sum of the Outflow values of a Tombstone, in minor units.
- **Months_Seen**: The number of distinct Month_Keys in which a Tombstone has at least one Outflow.
- **Ghost**: A recurring charge: a pair of one Normalised_Description and one Outflow value in one currency that occurs in at least 3 consecutive months (Requirement 3).
- **Ghost_Id**: The text `currency`, "|", the Normalised_Description, "|", and the decimal Outflow value, joined without spaces.
- **Ghost_Monthly_Amount**: The Outflow value of a Ghost.
- **Banished_Set**: The set of Ghost_Ids that the user has banished in the current session.
- **Currency_View**: The analysis of the Transactions of one currency: Tombstones, Ghosts, monthly totals, average monthly outflow and latest month.
- **Selected_Currency**: The one currency whose Currency_View the screens show. Amounts of different currencies are never added.
- **Monthly_Outflow_Total**: The sum of the Outflow values of one currency in one Month_Key.
- **Latest_Month**: The greatest Month_Key that has at least one Outflow in the currency.
- **Average_Monthly_Outflow**: The sum of all Outflow values of the currency divided by the number of calendar months from the first to the Latest_Month inclusive that have an Outflow or lie between two such months, rounded down to an integer. The result is in minor units.
- **Budget**: A Money in the Selected_Currency that the user enters. The default Budget is the Average_Monthly_Outflow, but at least 1 minor unit.
- **Fog_Level**: An integer from 0 to 100: the percentage of the Budget that the Monthly_Outflow_Total of the Latest_Month uses, rounded down and clamped (Requirement 5).
- **Yearly_Savings**: The Ghost_Monthly_Amount multiplied by 12.
- **Savings_Total**: The sum of the Yearly_Savings of all Ghosts in the Banished_Set that belong to the Selected_Currency.
- **Ghost_Share**: The integer percentage of the Average_Monthly_Outflow that the unbanished Ghosts of the Selected_Currency use (Requirement 7).
- **Soul_Score**: An integer from 0 to 100 equal to 100 minus the Ghost_Share, clamped.
- **Tombstone_Size**: An integer height in SVG user units, between MIN_TOMBSTONE_SIZE and MAX_TOMBSTONE_SIZE, computed from the Tombstone_Total with integer arithmetic (Requirement 10).
- **App_State**: The record held by the reducer: stage, pasted text, import result, import feedback, Selected_Currency, budget text, Banished_Set and Lights-On flag.
- **Stage**: One of "summon", "seance" or "exorcism".
- **Reducer**: The pure function `(state, action) => state` that is passed to `useReducer`.
- **Import_Screen**: The Summon-stage user interface: paste box, buttons, format feedback and issues list.
- **Graveyard_View**: The SVG that shows Tombstones, Ghosts and fog, together with its text summary.
- **Budget_Input**: The text field in which the user enters the Budget.
- **Ghost_Guide**: The one friendly ghost that shows one short line of text for the current guide state.
- **Guide_State**: One of "summon", "import-error", "empty-result", "graveyard-ready", "ghosts-found", "banished" or "all-banished".
- **Lights_On_Mode**: The plain mode that uses `data-theme="lights-on"` and shows the data as a table.
- **Lights_On_Table**: The HTML table of Lights_On_Mode.
- **Banish_Button**: A button with the label "Banish" for one Ghost, whose accessible name includes the Ghost name and the Yearly_Savings.
- **Bring_Back_Button**: A button with the label "Bring back" for one banished Ghost.
- **Death_Certificate**: The PNG image that the user can download, built from an SVG drawn in the browser (Requirement 14).
- **Bucket**: A named range of a count or a percentage that the Death_Certificate shows instead of an exact value.
- **Token_Pair**: A text colour and a background colour from `src/styles/tokens.css` that are used together for text.
- **Contrast_Module**: The module `src/ui/a11y/contrast.ts` of Module 0.
- **Linter**: ESLint as configured in `eslint.config.js`.
- **Test_Suite**: The Vitest tests of Module_2, including fast-check property tests and React Testing Library example tests.
- **Req_Tag**: A text of the form "Req N.M" in a test title, where N.M is the number of an acceptance criterion of this document.
- **Priority_Tag**: The text "P1" or "P2" that the design document assigns to each property test.
- **README_File**: The `README.md` file in the repository root.

## Requirements

### Requirement 1: Description Normalisation

**User Story:** As a user, I want "Spectral  Streaming " and "spectral streaming" to count as the same thing, so that one charge is not split into several tombstones.

#### Acceptance Criteria

1. THE Normaliser SHALL remove leading and trailing whitespace from a description.
2. THE Normaliser SHALL replace every run of one or more whitespace characters inside a description with one space character.
3. THE Normaliser SHALL change every ASCII letter A to Z to the matching letter a to z and SHALL keep every other character unchanged.
4. FOR ALL texts, normalising the Normalised_Description SHALL produce the same Normalised_Description (idempotence).
5. FOR ALL texts, THE Normaliser SHALL return a text that has no leading space, no trailing space, no two consecutive whitespace characters and no ASCII letter A to Z.
6. WHEN the Normaliser receives a text of any content, THE Normaliser SHALL return a text and SHALL NOT throw.
7. WHEN two descriptions differ only in ASCII letter case or in the amount or kind of whitespace, THE Normaliser SHALL return the same Normalised_Description for both.

### Requirement 2: Grouping per Currency

**User Story:** As a user, I want my spending grouped into one tombstone per payee, so that I see where my money goes without mixing currencies.

#### Acceptance Criteria

1. WHEN the Analysis_Module receives the Transactions of an ImportResult, THE Analysis_Module SHALL group the Outflows into Tombstones by currency and Normalised_Description.
2. THE Analysis_Module SHALL exclude every Inflow and every Transaction with `amount.minor` equal to 0 from the Tombstones.
3. THE Analysis_Module SHALL produce one Currency_View for every currency that has at least one Outflow, ordered by currency code in ascending ASCII order.
4. THE Analysis_Module SHALL compute the Tombstone_Name, the Tombstone_Total and the Months_Seen of every Tombstone.
5. THE Analysis_Module SHALL order the Tombstones of a Currency_View by Tombstone_Total from largest to smallest, and SHALL break a tie by the Normalised_Description in ascending code-unit order.
6. FOR ALL lists of Transactions, the sum of the Tombstone_Totals of a currency SHALL equal the sum of the Outflow values of that currency (total preserved).
7. FOR ALL lists of Transactions, every Outflow SHALL belong to exactly one Tombstone (partition property).
8. THE Analysis_Module SHALL NOT add, compare or combine amounts of different currencies.
9. WHEN the same list of Transactions is analysed twice, THE Analysis_Module SHALL return equal results (determinism).
10. WHEN the list of Transactions is empty or has no Outflow, THE Analysis_Module SHALL return no Currency_View and SHALL NOT throw.

### Requirement 3: Recurring-Charge Detection

**User Story:** As a user, I want charges that repeat every month found automatically, so that I can see the ghosts that haunt my money.

#### Acceptance Criteria

1. WHEN an Outflow value occurs under one Normalised_Description in one currency in at least 3 consecutive calendar months, THE Analysis_Module SHALL report one Ghost for that pair.
2. WHEN a pair occurs only in fewer than 3 consecutive calendar months, THE Analysis_Module SHALL report no Ghost for that pair, even when the pair occurs in 3 or more non-consecutive months.
3. WHEN a pair occurs more than once in the same Month_Key, THE Analysis_Module SHALL count that Month_Key once.
4. THE Analysis_Module SHALL treat two Outflows with the same Normalised_Description but different Outflow values as different pairs.
5. THE Analysis_Module SHALL treat a December and the following January as consecutive months, using the Month_Index.
6. THE Analysis_Module SHALL give every Ghost the Ghost_Id, the Tombstone_Name, the Ghost_Monthly_Amount as a Money, the Months_Seen of the pair and the list of Month_Keys in ascending order.
7. THE Analysis_Module SHALL attach every Ghost to the Tombstone that has the same currency and Normalised_Description.
8. THE Analysis_Module SHALL order the Ghosts of a Currency_View by Ghost_Monthly_Amount from largest to smallest, and SHALL break a tie by Ghost_Id in ascending code-unit order.
9. FOR ALL lists of Transactions, the Ghosts that the Analysis_Module reports SHALL equal the Ghosts that a straightforward reference implementation in the test code reports (model-based property).
10. FOR ALL lists of Transactions, adding a Transaction that is an Inflow SHALL NOT change the Ghosts of any currency (metamorphic property).
11. WHEN the Analysis_Module analyses the CSV sample of `src/samples`, THE Analysis_Module SHALL report exactly the three Ghosts "Spectral Streaming" (1599 minor units), "Gloom Gym" (2900 minor units) and "Moonlight Cloud Storage" (299 minor units) in USD.

### Requirement 4: Totals and Averages

**User Story:** As a user, I want monthly totals and an average month, so that the budget and the fog have a fair reference.

#### Acceptance Criteria

1. THE Analysis_Module SHALL compute the Monthly_Outflow_Total of every Month_Key that has an Outflow in the currency, as an integer in minor units.
2. THE Analysis_Module SHALL list the Monthly_Outflow_Totals in ascending Month_Key order.
3. FOR ALL lists of Transactions, the sum of the Monthly_Outflow_Totals of a currency SHALL equal the sum of the Tombstone_Totals of that currency.
4. THE Analysis_Module SHALL compute the Average_Monthly_Outflow with integer division that rounds down.
5. WHEN the Average_Monthly_Outflow is computed, THE Analysis_Module SHALL count every calendar month between the first and the last Month_Key that has an Outflow, including months in between that have no Outflow.
6. FOR ALL Currency_Views, THE Average_Monthly_Outflow multiplied by the number of counted months SHALL be less than or equal to the total outflow, and the total outflow SHALL be less than that product plus the number of counted months (rounding bound).
7. THE Analysis_Module SHALL determine the Latest_Month as the greatest Month_Key that has an Outflow in the currency.
8. IF an Outflow value or a sum would exceed the safe integer range, THEN THE Analysis_Module SHALL still return a result without throwing, because the Amount_Limit of Module 1 keeps each Outflow value at or below 100,000,000,000 minor units.
9. THE Analysis_Module SHALL use no floating-point number, no `Date` object and no division that produces a fraction for any amount, total or average.

### Requirement 5: Fog Level

**User Story:** As a user, I want fog that grows as I use up my budget, so that I feel how close I am to the limit.

#### Acceptance Criteria

1. THE Analysis_Module SHALL compute the Fog_Level as the Monthly_Outflow_Total of the Latest_Month multiplied by 100, divided by the Budget in minor units, rounded down, and clamped to 0 up to 100.
2. IF the Budget in minor units is less than 1, THEN THE Analysis_Module SHALL treat the Budget as 1 minor unit.
3. FOR ALL non-negative totals and positive budgets, THE Fog_Level SHALL be an integer from 0 to 100.
4. FOR ALL positive budgets, the Fog_Level SHALL not decrease when the Monthly_Outflow_Total of the Latest_Month increases (monotonic property).
5. FOR ALL positive totals, the Fog_Level SHALL not increase when the Budget increases (monotonic property).
6. WHEN the Monthly_Outflow_Total of the Latest_Month is greater than or equal to the Budget, THE Analysis_Module SHALL return a Fog_Level of 100.
7. WHEN the Monthly_Outflow_Total of the Latest_Month is 0, THE Analysis_Module SHALL return a Fog_Level of 0.
8. THE Analysis_Module SHALL use only integer arithmetic for the Fog_Level.

### Requirement 6: Yearly Savings

**User Story:** As a user, I want to see how much a banished ghost saves me in a year, so that the choice feels real.

#### Acceptance Criteria

1. THE Analysis_Module SHALL compute the Yearly_Savings of a Ghost as the Ghost_Monthly_Amount in minor units multiplied by 12, in the currency of the Ghost.
2. THE Analysis_Module SHALL compute the Savings_Total as the sum of the Yearly_Savings of the Ghosts of the Selected_Currency whose Ghost_Id is in the Banished_Set.
3. WHEN the Banished_Set is empty, THE Analysis_Module SHALL return a Savings_Total of 0.
4. IF the Banished_Set contains a Ghost_Id that is not a Ghost of the Selected_Currency, THEN THE Analysis_Module SHALL ignore that Ghost_Id for the Savings_Total.
5. FOR ALL Banished_Sets, THE Savings_Total SHALL equal 12 multiplied by the sum of the Ghost_Monthly_Amounts of the banished Ghosts of the Selected_Currency (linearity property).
6. FOR ALL Banished_Sets, adding one more Ghost to the Banished_Set SHALL increase the Savings_Total by exactly the Yearly_Savings of that Ghost, when that Ghost was not in the set before and is a Ghost of the Selected_Currency.

### Requirement 7: Soul Score

**User Story:** As a user, I want one number that shows how haunted my money is, so that I can watch it improve when I banish ghosts.

#### Acceptance Criteria

1. THE Analysis_Module SHALL compute the Ghost_Share as the sum of the Ghost_Monthly_Amounts of the Ghosts of the Selected_Currency that are not in the Banished_Set, multiplied by 100, divided by the Average_Monthly_Outflow, rounded down.
2. THE Analysis_Module SHALL compute the Soul_Score as 100 minus the Ghost_Share, clamped to 0 up to 100.
3. IF the Average_Monthly_Outflow is 0, THEN THE Analysis_Module SHALL return a Soul_Score of 100.
4. WHEN the Selected_Currency has no Ghost, THE Analysis_Module SHALL return a Soul_Score of 100.
5. FOR ALL inputs, THE Soul_Score SHALL be an integer from 0 to 100.
6. FOR ALL Banished_Sets, adding a Ghost to the Banished_Set SHALL NOT lower the Soul_Score (monotonic property).
7. WHEN every Ghost of the Selected_Currency is in the Banished_Set, THE Analysis_Module SHALL return a Soul_Score of 100.
8. THE Analysis_Module SHALL use only integer arithmetic for the Soul_Score.

### Requirement 8: State Reducer

**User Story:** As a developer, I want all screen state in one pure reducer, so that the flow is easy to test and needs no extra dependency.

#### Acceptance Criteria

1. THE App_State SHALL be managed with the React `useReducer` hook and a Reducer that is a pure function in a file that imports neither React nor the DOM.
2. THE Reducer SHALL start in the Stage "summon" with empty text, no import result, an empty Banished_Set and the Lights-On flag off.
3. WHEN the action "set text" is dispatched, THE Reducer SHALL store the text and SHALL leave the Stage unchanged.
4. WHEN the action "summon" is dispatched with a text, THE Reducer SHALL call the Importer with the format "auto" and SHALL store the ImportResult.
5. WHEN the action "load sample" is dispatched with "csv" or "mobile-money-sms", THE Reducer SHALL store the matching sample text from `src/samples` as the text and SHALL import that text with the matching format.
6. WHEN an import produces at least one Transaction, THE Reducer SHALL set the Stage to "seance", SHALL set the Selected_Currency to the currency with the largest total outflow (and on a tie the first currency in ascending code order), SHALL reset the Banished_Set to empty and SHALL set the budget text to the default Budget.
7. WHEN an import produces no Transaction, THE Reducer SHALL keep the Stage "summon" and SHALL keep the issues in the App_State.
8. WHEN the action "select currency" is dispatched with a currency that has a Currency_View, THE Reducer SHALL set the Selected_Currency, SHALL reset the budget text to the default Budget of that currency and SHALL clear the Banished_Set.
9. IF the action "select currency" is dispatched with a currency that has no Currency_View, THEN THE Reducer SHALL return the state unchanged.
10. WHEN the action "set budget" is dispatched with a text that parses as a positive amount in the Selected_Currency, THE Reducer SHALL store the text and the parsed Budget.
11. IF the action "set budget" is dispatched with a text that does not parse as a positive amount in the Selected_Currency, THEN THE Reducer SHALL store the text, keep the previous valid Budget and set a budget error flag.
12. WHEN the action "banish" is dispatched with the Ghost_Id of a Ghost of the Selected_Currency, THE Reducer SHALL add the Ghost_Id to the Banished_Set and SHALL set the Stage to "exorcism".
13. WHEN the action "bring back" is dispatched with a Ghost_Id in the Banished_Set, THE Reducer SHALL remove the Ghost_Id from the Banished_Set, and WHEN the Banished_Set becomes empty THE Reducer SHALL set the Stage to "seance".
14. IF the action "banish" is dispatched with an unknown Ghost_Id or a Ghost_Id that is already banished, THEN THE Reducer SHALL return the state unchanged.
15. (Superseded by 03-atmosphere Requirement 18: Lights-On mode is removed.) WHEN the action "toggle Lights-On" is dispatched, THE Reducer SHALL flip the Lights-On flag, and THE App_State SHALL use the `Theme` type and `nextTheme` function of `src/ui/theme.ts` to set the attribute `data-theme` on the document element.
16. WHEN the action "start over" is dispatched, THE Reducer SHALL return the initial state but SHALL keep the Lights-On flag.
17. FOR ALL sequences of actions, THE Reducer SHALL NOT throw and SHALL return a state in which the Banished_Set contains only Ghost_Ids of the Selected_Currency (invariant).
18. FOR ALL states, banishing a Ghost and then bringing the same Ghost back SHALL return the Banished_Set that existed before (round trip property).
19. WHEN the same sequence of actions is applied twice from the initial state, THE Reducer SHALL produce equal states (determinism).

### Requirement 9: Import Screen

**User Story:** As a user, I want to paste my transactions or try sample data with one click, so that I see my graveyard in two clicks.

#### Acceptance Criteria

1. WHILE the Stage is "summon", THE Import_Screen SHALL show a paste box with a visible label, a button "Summon", a button "Try with haunted sample data (CSV)" and a button "Try with haunted sample data (Mobile-money SMS)".
2. THE Import_Screen SHALL show the button "Try with haunted sample data (CSV)" as the largest and first button of the screen.
3. WHEN the user presses "Try with haunted sample data (CSV)" or "Try with haunted sample data (Mobile-money SMS)", THE Import_Screen SHALL import the matching sample and SHALL show the graveyard without a further click.
4. WHILE the paste box contains text that is not only whitespace, THE Import_Screen SHALL call the Format_Detector and SHALL show the text "Detected format: CSV", "Detected format: Mobile-money SMS" or "Format not recognised".
5. WHILE the paste box is empty or contains only whitespace, THE Import_Screen SHALL show no format feedback line.
6. WHEN an import returns at least one Issue, THE Import_Screen SHALL show a list of the issues with the line number, the exact `message` of the Issue and the `excerpt`, in input order.
7. WHEN an import returns Transactions and Issues, THE Import_Screen SHALL show the graveyard and SHALL keep the issues list visible above the graveyard with the heading "Lines I could not read".
8. WHEN an import returns Transactions but no Outflow, THE Import_Screen SHALL stay in the Stage "summon" and SHALL show the Guide_State "empty-result".
9. WHEN an import returns no Transaction, THE Import_Screen SHALL show the Guide_State "import-error".
10. THE Import_Screen SHALL NOT read a file and SHALL NOT contain a file input, a drop zone or a clipboard permission request.
11. WHERE the import has several currencies with Outflows, THE Graveyard_View SHALL show a currency select control with a visible label and one option per currency code, so that the user picks one currency at a time.
12. WHILE the Stage is "seance" or "exorcism", THE Import_Screen SHALL show a button "Start over" that clears the pasted text, the results and the Banished_Set.
13. THE Import_Screen SHALL import with the default currency "USD" and the date order "dmy", the defaults of the Importer.
14. WHEN the paste box text changes, THE Import_Screen SHALL keep the issues list and the graveyard of the last import until the user presses "Summon" or a sample button.

### Requirement 10: Graveyard SVG

**User Story:** As a user, I want a graveyard where tombstone size, ghosts and fog mean something, so that I read my money at a glance.

#### Acceptance Criteria

1. WHILE the Stage is "seance" or "exorcism" and the Lights-On flag is off, THE Graveyard_View SHALL draw an inline SVG element with Tombstones, Ghosts and fog for the Selected_Currency.
2. THE Graveyard_View SHALL draw at most 12 Tombstones, namely those with the largest Tombstone_Totals, and WHEN more Tombstones exist THE Graveyard_View SHALL show the text "and N more tombstones in Lights-On mode", where N is the number of omitted Tombstones.
3. THE Analysis_Module SHALL compute the Tombstone_Size from the Tombstone_Total with integer arithmetic using the integer base-2 logarithm of the Tombstone_Total, so that the size is log-scaled.
4. THE Tombstone_Size SHALL be an integer from MIN_TOMBSTONE_SIZE to MAX_TOMBSTONE_SIZE, where MIN_TOMBSTONE_SIZE is 48 and MAX_TOMBSTONE_SIZE is 160 SVG user units.
5. FOR ALL Tombstone_Totals, a larger Tombstone_Total SHALL give a Tombstone_Size that is greater than or equal to the size of a smaller Tombstone_Total (monotonic property).
6. WHEN a Tombstone_Total is the largest in the Currency_View, THE Graveyard_View SHALL draw that Tombstone with MAX_TOMBSTONE_SIZE, and WHEN only one Tombstone exists THE Graveyard_View SHALL draw it with MAX_TOMBSTONE_SIZE.
7. THE Graveyard_View SHALL write an epitaph on every Tombstone with the Tombstone_Name and the text "seen N months", where N is the Months_Seen, and SHALL cut a Tombstone_Name of more than 18 characters to 17 characters followed by "…" in the SVG text only.
8. WHILE a Tombstone has at least one Ghost that is not in the Banished_Set, THE Graveyard_View SHALL draw one ghost shape per such Ghost near that Tombstone, in the colour `--ghost`.
9. WHEN a Ghost is in the Banished_Set, THE Graveyard_View SHALL NOT draw that Ghost.
10. THE Graveyard_View SHALL draw a fog layer over the graveyard background with an opacity that does not decrease when the Fog_Level increases, with opacity 0 for the Fog_Level 0 and an opacity of at least 0.6 for the Fog_Level 100, and SHALL draw the epitaph texts above the fog layer.
11. THE Graveyard_View SHALL show a Budget_Input with the visible label "Monthly budget (CODE)", where CODE is the Selected_Currency, containing the budget text, with the default Budget filled in on import.
12. IF the budget text does not parse as a positive amount, THEN THE Graveyard_View SHALL show the message "That budget is not a positive amount. Type a number like 500 or 500.00." in an element with `role="alert"`, in the colour `--blood-text`.
13. THE Graveyard_View SHALL show a text summary of the Selected_Currency with the number of Tombstones, the number of Ghosts that are not banished, the Fog_Level as "Fog N% of budget", the Soul_Score as "Soul Score N" and the Savings_Total with the currency code.
14. THE Graveyard_View SHALL give the SVG element the attributes `role="img"` and an `aria-label` that states the number of Tombstones, the number of Ghosts and the Fog_Level, and SHALL include a `<title>` and a `<desc>` element.
15. THE Graveyard_View SHALL use only colours from the design tokens of `src/styles/tokens.css` through CSS variables, with no hard-coded colour value and no external font, image or script.
16. THE Graveyard_View SHALL animate ghosts only through a CSS animation of small vertical movement, and the same style sheet SHALL set `animation: none` inside `@media (prefers-reduced-motion: reduce)`.
17. THE Graveyard_View SHALL show amounts with the currency code and the `formatMoney` function of Module 1, without a currency symbol.

### Requirement 11: Ghost Guide Texts

**User Story:** As a user, I want a friendly ghost that tells me in one short line what is happening and what to tap next, so that I never wonder what to do.

#### Acceptance Criteria

1. THE Ghost_Guide SHALL show exactly one line of text, in a live region with `role="status"`, for the current Guide_State.
2. WHILE the Stage is "summon" and no import has happened, THE Ghost_Guide SHALL show the "summon" line: "Paste your money. I won't tell anyone. Then tap Summon, or tap Try with haunted sample data."
3. WHEN an import returns no Transaction, THE Ghost_Guide SHALL show the "import-error" line: "That text left me cold. Fix the lines listed below, then tap Summon again."
4. WHEN an import returns Transactions but no Outflow, THE Ghost_Guide SHALL show the "empty-result" line: "Nothing here but dust. Tap Try with haunted sample data to see a graveyard."
5. WHILE the Stage is "seance" and the Selected_Currency has no Ghost, THE Ghost_Guide SHALL show the "graveyard-ready" line: "Quiet night. Tombstones, but no ghosts. Tap Start over to paste more."
6. WHILE the Stage is "seance" and the Selected_Currency has exactly one Ghost, THE Ghost_Guide SHALL show the "ghosts-found" line: "1 ghost found. It has been haunting you for months. Tap Banish to send it away."
7. WHILE the Stage is "seance" and the Selected_Currency has N Ghosts with N of 2 or more, THE Ghost_Guide SHALL show the "ghosts-found" line: "N ghosts found. They have been haunting you for months. Tap Banish on a ghost to send it away." where N is written as decimal digits.
8. WHILE the Stage is "exorcism" and at least one Ghost of the Selected_Currency is not in the Banished_Set, THE Ghost_Guide SHALL show the "banished" line: "Banished! Your wallet just felt a chill of relief. Tap Banish on the next ghost, or Bring back to undo."
9. WHILE the Stage is "exorcism" and every Ghost of the Selected_Currency is in the Banished_Set, THE Ghost_Guide SHALL show the "all-banished" line: "All ghosts banished. Your wallet is at peace. Tap Download Death Certificate to show it off, or Start over."
10. WHEN a line is shown, THE Ghost_Guide SHALL name the next action that the user can tap, by the exact label of an existing button.
11. THE Ghost_Guide SHALL use no brand name, SHALL contain no insult of the user and SHALL contain no digit group of 7 or more digits.
12. THE Ghost_Guide SHALL come with an SVG ghost icon that is hidden from assistive technology (`aria-hidden="true"`), because the text line carries the full meaning.
13. THE Ghost_Guide texts SHALL be defined as constants in one module under `src/ui`, so that tests compare the shown text with the exact strings of this requirement.

### Requirement 12: Banish and Undo

**User Story:** As a user, I want to banish a ghost and undo it, so that I can try savings without risk and see the effect right away.

#### Acceptance Criteria

1. WHILE the Stage is "seance" or "exorcism", THE Graveyard_View SHALL show for every Ghost of the Selected_Currency one Banish_Button, in an HTML list next to the SVG, with the visible text "Banish" and the Yearly_Savings in the text "saves X CODE a year".
2. WHEN the user activates a Banish_Button, THE Reducer SHALL add the Ghost to the Banished_Set and THE Graveyard_View SHALL update the Savings_Total and the Soul_Score without a further user action.
3. WHILE a Ghost is in the Banished_Set, THE Graveyard_View SHALL replace the Banish_Button of that Ghost with a Bring_Back_Button that has the visible text "Bring back".
4. WHEN the user activates a Bring_Back_Button, THE Reducer SHALL remove the Ghost from the Banished_Set and THE Graveyard_View SHALL update the Savings_Total and the Soul_Score without a further user action.
5. THE Graveyard_View SHALL show the Savings_Total in the text "Saved per year: X CODE" and the Soul_Score in the text "Soul Score: N", both in an element with `aria-live="polite"`.
6. WHEN the user activates a Banish_Button or a Bring_Back_Button, THE Graveyard_View SHALL keep keyboard focus on a button of the same Ghost (the replacing button).
7. THE Banish_Button SHALL have an accessible name that contains the Tombstone_Name, the Yearly_Savings and the currency code.
8. THE Graveyard_View SHALL show each Yearly_Savings with the `formatMoney` function and the currency code, computed as the Ghost_Monthly_Amount multiplied by 12.

### Requirement 13: Lights-On Table

**User Story:** As a user who needs plain content, I want the same data as a simple table with the same Banish buttons, so that I can use the app without the graphics.

#### Acceptance Criteria

1. (Superseded by 03-atmosphere Requirement 18: Lights-On mode is removed.) WHEN the user activates the existing "Lights-On mode" toggle, THE App_State SHALL flip the Lights-On flag, set `data-theme` to "lights-on" or "dark" using `nextTheme`, and keep the pressed state in `aria-pressed`.
2. (Superseded by 03-atmosphere Requirement 18: Lights-On mode is removed.) WHILE the Lights-On flag is on and the Stage is "seance" or "exorcism", THE Graveyard_View SHALL show the Lights_On_Table instead of the SVG.
3. (Superseded by 03-atmosphere Requirement 18: Lights-On mode is removed.) THE Lights_On_Table SHALL be an HTML `table` with a `caption`, header cells with `scope="col"`, and one row for every Tombstone of the Selected_Currency, without the limit of 12 Tombstones.
4. (Superseded by 03-atmosphere Requirement 18: Lights-On mode is removed.) THE Lights_On_Table SHALL have the columns "Tombstone", "Months seen", "Total spent", "Ghost" and "Action".
5. (Superseded by 03-atmosphere Requirement 18: Lights-On mode is removed.) WHERE a Tombstone has a Ghost, THE Lights_On_Table SHALL show in the "Ghost" cell the text "Yes, X CODE a month" and SHALL show in the "Action" cell the same Banish_Button or Bring_Back_Button as Requirement 12.
6. (Superseded by 03-atmosphere Requirement 18: Lights-On mode is removed.) WHERE a Tombstone has no Ghost, THE Lights_On_Table SHALL show the text "No" in the "Ghost" cell and an empty "Action" cell.
7. (Superseded by 03-atmosphere Requirement 18: Lights-On mode is removed.) THE Lights_On_Table SHALL show the Budget_Input, the Fog_Level, the Soul_Score and the Savings_Total with the same texts as Requirement 10.13 and Requirement 12.5.
8. (Superseded by 03-atmosphere Requirement 18: Lights-On mode is removed.) THE Lights_On_Table SHALL use only `--surface-bg` and `--surface-text` for text and background, and SHALL add no new colour pair.
9. (Superseded by 03-atmosphere Requirement 18: Lights-On mode is removed.) WHILE the Lights-On flag is on, THE Import_Screen and the Ghost_Guide SHALL use only `--surface-bg` and `--surface-text` for text and background.
10. (Superseded by 03-atmosphere Requirement 18: Lights-On mode is removed.) FOR ALL Currency_Views, the set of Tombstone_Names and Tombstone_Totals shown in the Lights_On_Table SHALL include every Tombstone, and the set of Ghosts with Banish_Buttons in the table SHALL equal the set of Ghosts with Banish_Buttons in the Graveyard_View (same data property, tested with example data).
11. (Superseded by 03-atmosphere Requirement 18: Lights-On mode is removed.) WHEN the Lights-On flag is on, THE Death_Certificate download button SHALL stay available.

### Requirement 14: Death Certificate

**User Story:** As a user, I want a shareable image of my result that reveals no private details, so that I can show it without worry.

#### Acceptance Criteria

1. WHILE the Stage is "seance" or "exorcism", THE Graveyard_View SHALL show a button "Download Death Certificate".
2. WHEN the user activates the button, THE Death_Certificate builder SHALL draw an SVG in the browser, convert the SVG to a canvas through an object URL of type `blob:` and an `Image`, and start a PNG download with the file name "death-certificate.png".
3. THE Death_Certificate SHALL show only these items: the title "Death Certificate", the count of Tombstones, the count of Ghosts found, the count of Ghosts banished, the Bucket of the Ghost_Share, the Bucket of the Fog_Level and the Soul_Score.
4. THE Death_Certificate SHALL NOT show any exact amount, any Tombstone_Name, any description, any counterparty, any date, any currency amount, any number of 4 or more digits and any phone-like digit group.
5. THE Analysis_Module SHALL define the Bucket of the Ghost_Share as "under 10%" for 0 to 9, "10% to 24%" for 10 to 24, "25% to 49%" for 25 to 49 and "50% or more" for 50 to 100, where the Ghost_Share includes only the Ghosts that are not banished, and SHALL return the Bucket "0%" when the Ghost_Share is 0.
6. THE Analysis_Module SHALL define the Bucket of the Fog_Level as "clear" for 0 to 24, "misty" for 25 to 74 and "thick" for 75 to 100.
7. FOR ALL Currency_Views and Banished_Sets, the text of the Death_Certificate SVG SHALL contain no digit sequence other than the counts, the Soul_Score and the digits inside the Bucket names (property test on the SVG text, using generated descriptions and amounts that are not present in the text).
8. FOR ALL generated descriptions and amounts, THE Death_Certificate SVG SHALL NOT contain the description, the Tombstone_Name or the decimal text of any Outflow value, except where the same digits are a count, the Soul_Score or a Bucket digit (property test with distinctive generated values).
9. THE Death_Certificate SHALL use only colours from the design tokens, with text pairs of at least 4.5:1, and SHALL use no external font, image or script.
10. THE Death_Certificate SVG SHALL carry a `<title>` and a `<desc>` that state the same items as plain text, so that the content is available as text.
11. IF the browser cannot create the PNG (the canvas context is missing or the image fails to load), THEN THE Graveyard_View SHALL show the message "The certificate would not rise. Tap Download Death Certificate to try again." in an element with `role="alert"`.
12. THE Death_Certificate builder SHALL make no network request, and the object URL SHALL be revoked after the download starts.
13. THE builder of the SVG text SHALL be a pure function that is testable without a canvas, and the canvas and download steps SHALL be a thin layer that tests replace with fakes.

### Requirement 15: Accessibility

**User Story:** As a user with any ability, I want to use every part of the app with a keyboard and a screen reader, so that nobody is locked out of the graveyard.

#### Acceptance Criteria

1. THE Graveyard_View SHALL give every visual a text equivalent: the SVG `aria-label`, `<title>` and `<desc>` of Requirement 10.14, the epitaph text and an accessible name on every Tombstone and Ghost group, and the text summary of Requirement 10.13.
2. THE Graveyard_View SHALL make every Tombstone group focusable with `tabindex="0"` and an `aria-label` that states the Tombstone_Name, the Months_Seen, the Tombstone_Total with currency code and whether a Ghost haunts the Tombstone.
3. THE App SHALL allow every action (Summon, sample buttons, currency select, budget entry, Banish, Bring back, Start over, Lights-On toggle, Death Certificate download) with the keyboard alone, using native buttons, inputs and selects, in a logical tab order.
4. THE App SHALL show a visible focus ring on every focusable element by using the existing `:focus-visible` rule of `tokens.css`, and no style SHALL remove the outline of a focusable element.
5. WHILE the user prefers reduced motion (`prefers-reduced-motion: reduce`), THE App SHALL show no animation, and every style sheet of Module_2 that declares an animation or a transition SHALL contain a `prefers-reduced-motion: reduce` block that disables it.
6. THE App SHALL use for every text a Token_Pair whose contrast ratio is at least 4.5:1 as computed by the Contrast_Module, and a test SHALL check each of these pairs using the token values of `tokens.css`: bone on ink, bone on fog, ghost on ink, ghost on fog, ember on ink, ember on fog, blood-text on ink, blood-text on fog, and ink on bone for Lights_On_Mode.
7. THE App SHALL use `--blood` only for fills, borders and large text, and SHALL use `--blood-text` for every red text of normal size.
8. (Superseded by 03-atmosphere Requirement 18: Lights-On mode is removed.) THE App SHALL use only the Token_Pair `--surface-text` on `--surface-bg` for text while Lights_On_Mode is on.
9. THE App SHALL provide a visible label for the paste box, the Budget_Input and the currency select, and SHALL NOT use placeholder text as the only label.
10. THE App SHALL announce changes of the Ghost_Guide line, the Savings_Total and the Soul_Score through live regions (`role="status"` or `aria-live="polite"`), and SHALL announce the budget error and the certificate error through `role="alert"`.
11. THE App SHALL use one `h1` ("Ledger Mortis") and headings in a logical order, with the landmark `main`.
12. THE App SHALL keep every information that a colour carries also in text (for example Ghost, banished and fog state), so that colour is never the only carrier of meaning.

### Requirement 16: Privacy and No Network

**User Story:** As a privacy-minded user, I want my transactions to stay in my browser, so that I can paste real data without worry.

#### Acceptance Criteria

1. THE App SHALL process every pasted text and every Transaction in the browser only, and SHALL NOT send any of this data anywhere.
2. THE App SHALL contain no call to `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `navigator.sendBeacon`, no analytics and no third-party script.
3. THE App SHALL persist nothing: the module SHALL NOT use `localStorage`, `sessionStorage`, `indexedDB` or cookies.
4. THE App SHALL load no external font, image or script, and every asset SHALL be part of the static build.
5. THE Death_Certificate SHALL follow Requirement 14.3 and 14.4, so that exported images reveal no exact amount, name or phone number.
6. THE App SHALL show the Issue excerpts exactly as the Importer produces them (masked and at most 60 characters) and SHALL NOT re-read the pasted text to build other excerpts.
7. THE App SHALL contain no real name, no real number and no brand name in any text, label, sample or comment of Module_2.
8. WHEN the user activates "Start over", THE App SHALL remove the pasted text, the ImportResult and the Banished_Set from memory by returning to the initial state.
9. THE Test_Suite SHALL scan the files of `src/ui` and `src/core/analysis` for the forbidden network names and for the storage names of criterion 3, and SHALL fail when one is found, using a network-scan test in `tests/network-scan.test.ts` whose first line is `// @vitest-environment node`, because the test needs file access.

### Requirement 17: Lint Boundaries and Module Rules

**User Story:** As a maintainer, I want the module boundaries enforced by the existing lint rules, so that the pure core stays pure.

#### Acceptance Criteria

1. THE Analysis_Module SHALL pass the Linter with the existing `src/core` rules unchanged: no React, no DOM, no network, no `Date`, no `crypto`, no `performance`, no `Math.random`, no `parseFloat`.
2. THE Analysis_Module SHALL import only from `src/core/model` and from itself, and SHALL contain no `any`.
3. THE Analysis_Module SHALL NOT import from `src/ui` and `src/samples`.
4. THE UI code SHALL import analysis and parser functions from `src/core` (barrel or module paths), and SHALL NOT duplicate analysis logic.
5. THE Reducer SHALL live in `src/ui` (a state folder or file), SHALL be pure, and SHALL import the Importer from `src/core` and the samples from `src/samples`.
6. THE Module_2 code SHALL add no new package to `package.json`, and SHALL NOT modify `eslint.config.js`.
7. WHEN `npm run lint` runs, THE Linter SHALL report zero errors and zero warnings for Module_2 files.
8. THE Module_2 code SHALL compile with TypeScript strict mode, with named exports, small modules, no `any` and no dead code.
9. THE Analysis_Module SHALL export its public functions through `src/core/index.ts` without changing the existing exports of that file.
10. THE Module_2 code SHALL keep every money amount as an integer count of minor units with an explicit currency, and SHALL NOT use `Number` or `parseFloat` on a decimal string for money.
11. WHEN a task of Module_2 changes a file outside the module scope of the Introduction, THE Test_Suite or the review SHALL flag the change as a violation.

### Requirement 18: Tests

**User Story:** As a maintainer, I want every acceptance criterion covered by a named test, so that regressions show up at once.

#### Acceptance Criteria

1. THE Test_Suite SHALL cover every acceptance criterion of this document with at least one test whose title contains the Req_Tag of that criterion.
2. THE Test_Suite SHALL contain, for the Analysis_Module, property-based tests with fast-check that run at least 100 cases each (`numRuns` of 100 or more) for the properties named in Requirements 1 to 7.
3. THE design document SHALL assign to every property-based test a Priority_Tag "P1" or "P2", and the test title SHALL contain that Priority_Tag.
4. THE Test_Suite SHALL contain property-based tests for the Reducer: never throws on arbitrary action sequences, determinism, the Banished_Set invariant and the banish and bring-back round trip.
5. THE Test_Suite SHALL contain property-based tests for the Death_Certificate SVG text of Requirement 14.7 and 14.8.
6. THE Test_Suite SHALL contain example tests with React Testing Library for the Import_Screen, the Graveyard_View, the Ghost_Guide, the Banish and Bring back flow, the Lights_On_Table and the certificate button, using `@testing-library/user-event`.
7. THE Test_Suite SHALL check every Ghost_Guide line against the exact strings of Requirement 11.
8. THE Test_Suite SHALL check the contrast of every Token_Pair of Requirement 15.6 with the Contrast_Module and the token values read from `src/styles/tokens.css`, in a test file under `tests/` whose first line is `// @vitest-environment node`, because code under `src/` uses no file access.
9. THE Test_Suite SHALL include example tests with the CSV sample and the SMS sample, checking the Ghosts, the Soul_Score before and after banishing, and the Savings_Total.
10. THE Test_Suite SHALL keep the lint rules unchanged and SHALL pass `npm run test`, `npm run lint` and `npm run build` for the repository.
11. THE Test_Suite SHALL replace the canvas, the `Image` and the download link with fakes, because jsdom does not draw canvases.
12. THE Test_Suite SHALL use no randomness outside fast-check and no real clock.
13. THE Module_2 work SHALL be divisible into about 10 coarse tasks, each with its own tests, as the Task_List of the design phase states.

### Requirement 19: README and Scope

**User Story:** As a contributor or judge, I want the README to explain the flow, the rules and the limits, so that the product is easy to understand and run.

#### Acceptance Criteria

1. THE README_File SHALL describe the flow Summon, Seance, Exorcism and the two sample buttons.
2. THE README_File SHALL document the ghost rule (same normalised description and same amount in at least 3 consecutive months, one currency), the Soul Score formula, the fog formula, the Yearly_Savings rule and the default Budget.
3. THE README_File SHALL document the known limits: one currency at a time, at most 12 Tombstones in the SVG, whole-month averaging that includes a partial first or last month, ghosts found only with an equal amount, and no persistence.
4. THE README_File SHALL document that the Death Certificate shows only counts, Buckets and the Soul Score.
5. THE README_File SHALL list the out-of-scope items: persistence, other import formats, a haunted-house view, currency conversion and sharing to social sites.
6. THE README_File SHALL keep the existing privacy statement that user data never leaves the browser.
7. THE Module_2 code SHALL NOT implement persistence, other import formats, a haunted-house view, currency conversion, sharing to social sites or the lit-window visual.
8. (Superseded by 03-atmosphere Requirements 17 and 18: the gate replaced the Landing_Screen tagline and Lights-On toggle.) THE Module_2 code SHALL replace the content of `src/App.tsx` only as far as needed to render the new flow, and SHALL keep the `LandingScreen` heading, tagline and Lights-On toggle as the first state.
9. THE README_File SHALL keep the words "integer" and "minor units" and the Node range line equal to the `engines.node` value of `package.json`, because `tests/repo-conformance.test.ts` checks them.
10. THE README_File SHALL keep every existing heading checked by `tests/repo-conformance.test.ts`: "What it is", "Privacy", "Requirements", "How to run", "Project structure", "Design tokens", "Money convention", "Built with Kiro", "Disclosures" and "License".
11. (Edited at the README rewrite of 2 Dec 2026: the block lists every source folder with a short description and every file under tests/, not every single source file.) THE README_File SHALL list every file and folder that Module_2 adds, including source files, test files, test kits and the test file under `tests/`, in the "Project structure" block, using the existing format of two spaces of indentation per level, a trailing "/" on every folder name and a short description after the name.
12. IF a path in the "Project structure" block does not exist in the repository, THEN THE Test_Suite SHALL fail through `tests/repo-conformance.test.ts`, so THE README_File SHALL list no path that Module_2 does not create.
13. WHEN Module_2 fills a folder that the README_File describes as "empty, reserved for a later module", THE README_File SHALL replace that description with a description of the folder content.

## Amendment (Kiroween landing redesign, owner revision 2)

The owner removed Lights-On mode and moved the workflow to a second page, the Realm page at "#/realm" (see `.kiro/specs/03-atmosphere/requirements.md`, Requirements 17 and 18). Requirement 13 (Lights-On Table) no longer applies, and neither do the Lights-On parts of 8.2, 8.15, 8.16, 10.1, 10.2, 15.3, 15.6, 15.8, 18.6 and 19.8: the App_State has no Lights-On flag and no "toggle Lights-On" action, "start over" returns the initial state, and Requirement 10.2 now says "and N smaller tombstones not drawn". The first screen of the Realm page keeps the big "Try with haunted sample data" button (Requirement 9). `GraveyardApp.test.tsx`, `app-state.test.ts`, `GhostGuide.test.tsx`, `DeathCertificate.test.tsx` and `GraveyardView.test.tsx` were edited to match, and `LightsOnTable.test.tsx` was removed with the table.
