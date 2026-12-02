# Ledger Mortis: project status

Living hand-off. Update it after each working session. Older history is in git.

## Snapshot

- Updated: 2 Dec 2026. Last commit: `20ab1cc` on `module/3-atmosphere`, fast-forwarded into `main`.
- Tests: 1251 passing. Type check, lint, Prettier and build clean.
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
- Screenshots for Devpost and the video are in `Pictures\Kiroween` (outside the repo).

## Next steps, in order

1. Owner decisions and checks
   - Landing page: stars, eyes, embers and ghost sockets animate inside full-scene svgs, which `graveyard.md` forbids. Re-measure scroll fps on the built gate first (about 54 fps earlier); rebuild only if it stutters.
   - Mist fade: fades `fill-opacity` inside an svg, only when the budget changes. Proposed: accept.
   - `graveyard.md` (and this kind of file) starts lines with `\#` and `\-`, so headings show as plain text. Proposed: remove the backslashes, then retake that screenshot.
   - Listen to the banish shriek on the live site.
   - Confirm in the Agent Hooks panel that the hooks run when the agent saves a file.
2. Retake screenshots: spec 03 at Requirement 21 (EARS criteria); the output of the MCP snapshot summary; the first `haunt-auditor` report with `AUDIT_VERDICT: FAIL (8 findings)`.
3. Write `docs/KIRO_USAGE.md`: answers to each Devpost question; it doubles as the Devpost write-up.
4. Video script and shot list: under 3 minutes, no copyrighted music, uploaded to YouTube as public.
5. Devpost description; LinkedIn blog post (says it was written for Kiroween 2026); LinkedIn social post starting with `#KiroweenHackathon26` with a real insight about Kiro.
6. Tag `v1.0-submission` and freeze.

Optional if time allows: tag the 17 spec 01 criteria that have no `Req N.M` test tag; try a Kiro power.

## Facts for the write-up

- Not a student; did not take part in Kiroween 2025.
- Built in the Kiro IDE, using both Autopilot and Supervised modes. The Windows command line was used in the project folder for tests, commits and pushes. No Kiro Web, no Kiro Crew.
- MCP: Playwright, first used on 2 Dec. No Kiro power used.
- Blog and social posts go on LinkedIn.

## Rules that stay

- No brand names in the app (Kiro, Kiroween, M-Pesa, Safaricom): only in the README, Devpost and the video.
- Lights-On mode never returns.
- Commit to `module/3-atmosphere`, fast-forward `main`, push both. `gh` is not logged in, so merges are local.
- The README holds no full `https://` links (a repository test rejects them).

## Checks

`npx tsc -b`, `npm run lint`, `npx prettier --check .`, `npx vitest run`, `npm run build`.
