\# Graveyard UI rules (Module 2 onward)



\## Flow

\- Two pages. The landing page (the gate) is only the haunted scene, the name and one button, "Enter the realm of expenditure"; it gives a glimpse, never the workflow. Below the first screen, the gate may explain the séance in Halloween vessels (jack-o'-lanterns for the steps, a legend, a pledge; owner revision 4), but it holds no import control. The realm page (#/realm) is a séance room entered through creaking gates, and holds the three states: Summon (the séance table: a talking board that spells to the visitor and answers YES or NO, an open ledger to paste into, brass sample plaques and a wax "Summon" seal), Seance (graveyard), Exorcism (banish). Keep every control a real, labelled control under the art. Its first screen has a big "Try with haunted sample data" button, so a stranger sees the graveyard in two clicks. No login, no setup.

\- Everything runs in the browser. Never send data anywhere.



\## Meaning of visuals (every element carries data)

\- Tombstone size = amount spent in that group (log-scaled, never below a readable minimum). Epitaph = name plus months seen.

\- Ghost = a recurring charge (same description and amount in at least 3 consecutive months). Ghosts float near their tombstone.

\- Fog density = share of the budget used (clamped 0 to 100%). Budget is an input with a sensible default.

\- No decoration that carries no meaning.



\## Ghost guide (the mischief)

\- One friendly ghost guides each step with one short line of text. Playful, never mean about the person. Examples: "Paste your money. I won't tell anyone." / "Three ghosts found. They have been haunting you for months." / "Banished! Your wallet just felt a chill of relief."

\- Empty and error states are funny but always say the next action. Example: "Nothing here but dust. Try the sample data."

\- Every message names what to tap next.



\## Banish

\- Each ghost has a "Banish" button showing yearly savings (monthly amount times 12). Banishing updates a savings total and a Soul Score (0 to 100) live. A "Bring back" undo exists. Each banish plays a short shriek (the realm laugh sped up); Bring back is silent.

\- Calm ending: when every ghost is banished, the eyes in the trees close, the vignette lifts, the moon halo widens and 12 fireflies rise. Keep the fog and the blood moon as they are: they show this month's budget, and banishing does not undo spending.



\## Accessibility and design

\- Every visual has a text equivalent: the graveyard keeps its text summary, live texts and ghost list with Banish buttons beside the scene. Full keyboard use. Visible focus ring. Respect prefers-reduced-motion (no animation then). There is one theme, the dark one: the owner removed Lights-On mode, so do not add it back.

\- Use only design tokens from tokens.css. One exception: the Death Certificate is a standalone SVG that cannot read CSS variables, so src/core/analysis/certificate-text.ts copies five token values, and a test keeps them equal to tokens.css. Red text uses blood-text. Pairs used for text must pass 4.5:1 (tested).

\- SVG for the graveyard. No external fonts, images or scripts. Self-contained.



\## Privacy

\- The Death Certificate export (PNG) never shows exact amounts or descriptions: only buckets, counts and the Soul Score.

\- Sample data is fictional. No brand names anywhere.



\## Code boundaries

\- Analysis lives in src/core/analysis (pure, no React, no Date, no randomness; same lint rules as the rest of src/core). UI lives in src/ui. Money stays integer minor units.

\- Currency: group and total per currency; never add different currencies.


## Atmosphere (Module 3)
- The scene must feel haunted: moonlit sky, drifting layered mist that rises from the ground, ghosts that roam across the whole scene, glowing eyes, tombstones with texture, vignette. Scare first, then make the next action obvious.
- Voices: two licensed recordings bundled in src/assets/audio (see LICENSE-AUDIO.md), played through the Web Audio API slower, deeper, layered and echoed (no network request, no storage). They play by default: the gate laugh when the landing page opens (or at the first tap or key press if the browser blocks autoplay), the short laugh when the realm opens, the deep laugh when the ghosts appear. A visible "Mute the ghosts" toggle (aria-pressed) sits on both pages; the choice lives in memory only. If the recordings cannot be decoded, the synthesised laugh stands in.
- Smooth scrolling: animate only transform and opacity of layer wrappers; keep turbulence filters static; pause scene animation while it is off screen. Never animate anything inside a large svg (a moving child repaints the whole svg every frame): give every moving part (ghost, mist sheet, flame, eye, glint) its own small HTML box over a still drawing, placed in percent of a stage that has the aspect ratio of the view box. Measure scroll frame rate on the built app before and after a visual change. Two measured exceptions stay (owner, 2 Dec): the gate's small animations inside its scene svgs (58 to 59 fps after the first raster) and the 3-second mist fade when the budget changes.
- The graveyard after Summon is a stage at midnight: ghosts rise from their graves and roam, grave mist rises from the ground with the budget used, the moon bleeds when the month is over budget, haunted graves leak cold light. Around it: the steps of the ritual (Summoned, Read the graves, Banish the ghosts), a legend that says what every visual means, the budget ward, the Exorcism (one coffin card per ghost with one Banish button showing the yearly saving, and a soul lantern for the Soul Score) and the Death Certificate strip.
- Never flash faster than 3 times a second. Under prefers-reduced-motion everything is static.
- Decoration is aria-hidden; the text equivalents carry all meaning.