# How Kiro was used to build Ledger Mortis

Ledger Mortis was built in the Kiro IDE between 8 November and 2 December 2026, in more than 90 commits. This document answers the Kiroween questions about Kiro one by one, with the files to look at and the numbers behind each claim.

## At a glance

| Kiro feature     | In this repository                                                                                |
| ---------------- | ------------------------------------------------------------------------------------------------- |
| Spec-driven work | 4 specs in `.kiro/specs`: 807 acceptance criteria in EARS form, 104 design properties             |
| Steering         | 6 files in `.kiro/steering`                                                                       |
| Agent hooks      | 4 files in `.kiro/hooks`                                                                          |
| Custom agent     | `.kiro/agents/haunt-auditor.md`                                                                   |
| MCP              | Playwright, configured in `.kiro/settings/mcp.json`                                               |
| Modes            | Autopilot and Supervised                                                                          |
| Tests            | more than 1,300, including 175 fast-check properties; every live criterion has a test of its spec |

How the work was done: all code, specs and docs were written with Kiro in the IDE. The Windows PowerShell terminal in the project folder was used to run the tests, commit and push. Kiro Web, Kiro Crew and Kiro powers were not used. For three mutation checks in the parser spec (`01-parsers`, tasks 3, 6 and 8), another AI assistant, Claude, gave the steps, and the owner ran every command by hand in PowerShell in this repository.

## Spec-driven development

**How the spec was structured.** The app was split into four modules, each with its own spec of three files: `requirements.md` (numbered requirements with acceptance criteria in EARS form, "WHEN …, THE … SHALL …"), `design.md` (architecture, data models and correctness properties) and `tasks.md` (a short list of coarse tasks, each naming the criteria it covers).

| Spec            | What it built                                                        | Criteria | Properties |
| --------------- | -------------------------------------------------------------------- | -------- | ---------- |
| `00-foundation` | scaffold, tooling, design tokens, lint boundaries, repository checks | 63       | 5          |
| `01-parsers`    | CSV and mobile-money SMS importers, money, calendar, masking, ids    | 243      | 58         |
| `02-graveyard`  | analysis, the graveyard, Banish, Soul Score, Death Certificate       | 212      | 15         |
| `03-atmosphere` | the gate, the séance room, the haunted stage, voices, calm ending    | 289      | 26         |

**How it improved the process.**

- Each design property became a fast-check test, so the parsers are tested on arbitrary text, not only on examples: round trips, never throwing, determinism and preserved totals.
- Every test names the criteria it covers ("Req 20.6: …"). `tests/spec-coverage.test.ts` reads the four specs and fails the build if a live criterion has no test of its own spec (a tag counts only in a test title, and only for the spec that the title, its describe block or its folder names). Eight criteria cannot be decided by a test (the scope of a module at the time it was merged, and the first screen at three real viewport sizes); the gate lists them by name with the reason. So the spec and the code cannot drift apart unnoticed.
- The specs made the hard rules explicit before any code existed: money in integer minor units, no `Date` in the core, never adding two currencies, masking of 7-digit groups. Those rules held through four modules because each one was a numbered criterion with a test.

**Compared with vibe coding.** The two were combined on purpose. The core (parsers and analysis) was spec-first: requirements, design, then tasks. The look and feel could not be specified up front, so it was built in a loop: Kiro built a prototype, the owner judged it in the browser, and the accepted result was written back into spec 03 as an owner revision with an amendment log. Seven owner revisions produced the gate, the séance room, the haunted graveyard and the calm ending. A criterion that a revision replaced is marked "(Superseded by …)" in place (99 of 807), so the spec still describes what is really built.

## Vibe coding

**How the conversations were structured.** Each request had one goal, and the steering files were loaded every time. For visual work the owner described the feeling ("the graveyard is not scary", "the page stutters when I scroll"), Kiro proposed options, built one, took screenshots in headless Chrome and the owner judged it. When a conversation ended, the decisions went into the spec, so the next conversation started from the spec, not from memory.

**The most impressive code generation.** The haunted graveyard rebuild. The owner reported that scrolling stuck and then skipped. Kiro measured first: about 15 frames per second, because every moving ghost, mist sheet and star lived inside one svg with turbulence filters, so each frame repainted the whole scene. Kiro then rebuilt the scene as a stack of composited layers that animate only `transform` and `opacity`, kept every accessible name and the data meaning of each element, added the pure geometry helpers with property tests, and measured again: about 45 to 50 frames per second. The rule it learned went into steering ("never animate anything inside a large svg"), and a test now enforces it.

## Steering

Six files in `.kiro/steering` are loaded into every session:

- `product.md`: the pitch, the audience, the three-step flow and what is out of scope.
- `tech.md`: Vite, React, strict TypeScript, a pure core, integer money, property tests.
- `privacy.md`: no data leaves the browser, no third-party scripts, private exports.
- `design-language.md`: the seven colour tokens, contrast, and the meaning of every visual.
- `parsing.md`: money, dates, errors, masking, deterministic ids and the tests each parser needs.
- `graveyard.md`: the flow, the meaning of visuals, the guide's tone, Banish, accessibility, smooth scrolling and the atmosphere.

**The strategy that made the biggest difference.** Writing rules that a test can check, then writing the test. "Every spooky element carries data" kept the art honest: tombstone size is the amount, a ghost is a recurring charge, fog is the budget used, the red moon is overspending, fireflies mean every ghost is banished. "Red text uses blood-text" and "pairs pass 4.5:1" became contrast tests computed from the tokens. "No brand names in the app" and "never send data anywhere" became repository scans. Because each rule has a test, Kiro's answers stayed inside the rules even in long sessions, and a slip fails the build instead of reaching the demo.

## Agent hooks

Four hooks in `.kiro/hooks`:

| Hook                                   | Trigger                                        | What it does                                                                   |
| -------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------ |
| `core-tests-on-save.json`              | a file in `src/core` or `src/samples` is saved | runs the core and sample tests                                                 |
| `css-and-contrast-on-save.json`        | a CSS file in `src` is saved                   | reruns the style sheet rules and every contrast test (186 tests in about 10 s) |
| `brand-and-network-scan-on-save.json`  | a file in `src/ui` or `index.html` is saved    | runs the brand-name and network scans (about 4 s)                              |
| `requirement-coverage-after-task.json` | a spec task finishes                           | asks the agent which of the task's criteria have a test and which do not       |

**How they improved the process.** The save hooks give the fast feedback where mistakes are most likely: parser logic, colours and motion in CSS, and text in the UI. The task hook closes each spec task with a coverage report, so a task is not "done" while one of its criteria has no test.

## Custom agent

`.kiro/agents/haunt-auditor.md` is a read-only reviewer with only the `read` and `shell` tools. It reads every steering file first, audits a change (or the whole repository) against nine rules (meaning, privacy, contrast and tokens, motion, brand names, core purity, keyboard, Lights-On removed, tests and specs), runs the scan tests and reports each finding with file and line, ending with a verdict.

- **First run, whole repository:** 8 findings. Fixed: three dead exports, pure helpers without property tests (new `chars.property.test.ts` and `analyse.property.test.ts`), stale comments, and two owner decisions that steering did not yet record. The other two (small animations inside the gate's svgs, and a 3-second mist fade) were measured and kept by the owner: the gate scrolls at 58 to 59 frames per second.
- **Second run, on those fixes:** 4 small findings, including a tool name in a code comment and two test tags that named the wrong criterion. All fixed.

A second pair of eyes that reads the rules from the files, not from the conversation, caught mistakes that the author of a change does not see.

## MCP

The Playwright MCP server (`.kiro/settings/mcp.json`, local, headless, limited to the live site and the dev server on localhost 5174, where it was run for this work) gave Kiro a real browser. Kiro opened the realm, pressed "Try with haunted sample data (CSV)" and took an accessibility snapshot of the graveyard, the tree a screen reader sees.

- It found an image with no name around the tombstones: the stones svg. It is now the group "Tombstones", with a test.
- A second snapshot confirmed the rest: the scene's name, 3 ghosts named with their monthly cost, 3 Banish buttons named with their yearly saving, the guide's status line, the legend, and keyboard focus reaching the tombstones. No image, button, link or text box without a name.

Unit tests check the attributes a component renders; the snapshot checks what the browser actually exposes after layout, styles and React have done their work. That is what made the missing name visible.

## Where to look

- Specs: `.kiro/specs/*/requirements.md`, `design.md`, `tasks.md` (owner revisions and amendment logs at the end of spec 03).
- Steering: `.kiro/steering/`.
- Hooks: `.kiro/hooks/`.
- Agent: `.kiro/agents/haunt-auditor.md`.
- MCP: `.kiro/settings/mcp.json`.
- Coverage gate: `tests/spec-coverage.test.ts`.
- Architecture: `docs/ARCHITECTURE.md`.
