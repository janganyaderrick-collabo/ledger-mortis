# Ledger Mortis: project status

Living hand-off. Update it after each working session. Older history is in git.

## Snapshot

- Updated: 2 Dec 2026. Development is finished: no source change is planned before the submission. Branch `module/3-atmosphere` fast-forwards into `main`.
- Tests: 1332 passing in 100 files. Type check, lint, Prettier and build clean.
- Live: ledger-mortis.vercel.app (Vercel redeploys from `main`).
- Goal: Kiroween 2026, Costume Contest. Also aiming at Best Demo, the Blog prize and Social Blitz.
- Deadline: 4 Dec 2026, 2:00 PM PT (5 Dec, 01:00 EAT).

## Done

- The app: gate, séance room, haunted graveyard, Exorcism, Death Certificate, ghost voices with "Mute the ghosts".
- Polish (owner revision 7, Requirement 21): calm ending with fireflies, film-style guide ghost, banish shriek, 2-column graveyard on phones.
- Specs 00 to 03 with EARS criteria, design properties and tasks; README with a "Built with Kiro" section.
- Kiro features in use:
  - Steering: six files in `.kiro/steering`.
  - Hooks: `core-tests-on-save`, `requirement-coverage-after-task`, `css-and-contrast-on-save`, `brand-and-network-scan-on-save`.
  - Custom agent: `.kiro/agents/haunt-auditor.md`. First full audit found 8 issues; 6 fixed, 2 left for the owner (below). Second run on the fixes found 4 small mistakes; all fixed.
  - MCP: Playwright (`.kiro/settings/mcp.json`). Its accessibility snapshot found an unnamed image around the tombstones; it is now the group "Tombstones". A re-run found no unnamed image, button, link or text box.
- Docs: `docs/ARCHITECTURE.md` (layers, data flow, state, the stage, decisions) and `docs/KIRO_USAGE.md` (the Kiro story, one section per Devpost question).
- Coverage gate: `tests/spec-coverage.test.ts` fails if a live criterion of any spec has no test of that spec. Eight criteria that no test can decide are listed there with the reason. `tests/foundation.test.ts` covers spec 00.
- Final audit fixes (2 Dec): 15 unused exports made private; criteria that later revisions replaced marked superseded; Vitest timeout raised to 20 s (recorded in the spec 03 amendment log); the coverage hook works for any spec.
- Screenshots for Devpost and the video are in `Pictures\Kiroween` (outside the repo).

## Next steps, in order

1. Retake screenshots: spec 03 at Requirement 21 (EARS criteria); the output of the MCP snapshot summary; the first `haunt-auditor` report with `AUDIT_VERDICT: FAIL (8 findings)`.
2. Video script and shot list: under 3 minutes, no copyrighted music, uploaded to YouTube as public.
3. Devpost description (from `docs/KIRO_USAGE.md`); LinkedIn blog post (says it was written for Kiroween 2026); LinkedIn social post starting with `#KiroweenHackathon26` with a real insight about Kiro.
4. Tag `v1.0-submission` and freeze.

Decided on 2 Dec: the gate was re-measured (58 to 59 fps after the first raster) and is not rebuilt; the mist fade is kept (spec 03 Open issues 27 and 28). The owner kept the backslashes in the steering files, heard the banish shriek and saw the hooks run. No Kiro power is used.

## Facts for the write-up

- Not a student; did not take part in Kiroween 2025.
- Built in the Kiro IDE, using both Autopilot and Supervised modes. The Windows command line was used in the project folder for tests, commits and pushes. No Kiro Web, no Kiro Crew.
- MCP: Playwright, first used on 2 Dec. No Kiro power used.
- Spec 01 mutation checks (tasks 3, 6 and 8): Claude gave the steps; the owner ran every command by hand in Windows PowerShell inside the repo. Say this in the write-up.
- Blog and social posts go on LinkedIn.

## Rules that stay

- No brand names in the app (Kiro, Kiroween, M-Pesa, Safaricom): only in the README, Devpost and the video.
- Lights-On mode never returns.
- Commit to `module/3-atmosphere`, fast-forward `main`, push both. `gh` is not logged in, so merges are local.
- The README holds no full `https://` links (a repository test rejects them).

## Checks

`npx tsc -b`, `npm run lint`, `npx prettier --check .`, `npx vitest run`, `npm run build`.
