# Requirements Document

## Introduction

This specification covers Module 3 of Ledger Mortis: the atmosphere of the graveyard. The Module 2 graveyard works but looks flat: a grey box with empty arches, tiny ghosts far from their stones, no visible fog, no motion and no sound. Module 3 turns the Seance and Exorcism scene into a haunted place that looks and feels scary, and it keeps every Module 2 behaviour, text equivalent and accessibility rule working.

The module delivers nine things. First, a moonlit scene backdrop (sky, moon, stars, bare trees, iron fence, ground). Second, textured tombstones with three deterministic shapes. Third, real-looking fog: turbulence-based mist layers driven by the Fog_Level, ground fog, light shafts and thicker pockets around ghosts. Fourth, roaming ghosts that look like film ghosts (tattered translucent shrouds, hollow faces, glowing sockets, echo trails, three body variants and depth parallax), plus dissolve and fade-in effects for Banish and Bring back. Fifth, screen mood (vignette, lantern flicker, a one-time ghost sweep) and a large film-style Guide_Ghost. Sixth, an opt-in Sound toggle with film-style sound synthesised by the Web Audio API (drone, wind, whispers, reverb, wails, heartbeat, bell). Seventh, a full-screen haunted landing page with a one-click path to the graveyard, a page that explains itself below the Summon panel and an entrance fade (Requirement 14). Eighth, a calm ending when the last ghost is banished (Requirement 15). Ninth, a Halloween look for every follow-up state: import panel, issues list, stats slab and Death Certificate border (Requirement 16). It also compacts the layout and checks that a fresh load never starts in Lights-On mode.

Amended by the atmosphere amendment: Requirements 4, 5, 7 and 9 are strengthened, a few criteria of Requirements 2, 8, 10, 11, 12 and 13 are edited in place, and Requirements 14 to 16 are new. The "Amendment log" at the end lists every edited criterion.

Amended again by the landing redesign amendment (prototype, then spec): the owner was not satisfied with the planned compact hero, prototyped a new landing page and Summon panel in a chat session, judged them in the browser, and then asked for this document to describe the result. Requirement 14 is rewritten, Criteria 8.3, 10.1, 10.3, 11.6, 12.2, 13.8, 13.17, 13.19, 13.21, 16.2, 16.3, 16.4, 16.9 and 16.12 are edited, and the brand rule of the steering is kept: the app names no hackathon, tool or payment brand.

The owner judges the result by eye in the browser, so the requirements state counts, durations, opacity ranges and element roles that code and tests can check. The binding rules are in `.kiro/steering/graveyard.md` (including the section "Atmosphere (Module 3)"), `design-language.md`, `privacy.md`, `tech.md` and `product.md`, and in `.kiro/specs/02-graveyard/requirements.md`. Where a Module 3 rule differs from a Module 2 requirement or a steering rule, the difference is listed in "Open issues" at the end of this document and is not worked around silently.

Realism rule: every character and resource looks drawn like a film still, not like an emoji or a flat icon. All art is inline SVG and CSS written in code: gradients, `feTurbulence`, `feColorMatrix`, `feDisplacementMap`, `feGaussianBlur`, masks, clip paths and SMIL or CSS animation. No image file, no raster image, no external font or script, no new dependency, no network, no storage and no `requestAnimationFrame` loop is used. Looping sound stops under Reduced_Motion, and the Lights-On mode stays plain and silent.

Scope boundary: files outside `src/ui`, `src/styles/tokens.css`, `README.md`, the new files under `tests/`, the new test files and this spec directory stay untouched. `src/core`, `eslint.config.js`, `package.json`, `src/ui/state/app-state.ts` and the existing test files stay unchanged. Existing files of Modules 0 and 2 receive additive edits only (a wrapper element, a class name, a CSS rule, a CSS variable with a default), so that their existing tests pass unedited: `src/ui/exorcism/DeathCertificate.tsx` and `src/ui/guide/GhostGuide.tsx`. The landing redesign rewrites `src/ui/LandingScreen.tsx`, `src/ui/LandingScreen.css`, `src/ui/GraveyardApp.tsx` and the styling of `src/ui/import/ImportScreen.tsx` (Requirements 14 and 16.12); their texts, roles, labels and existing tests stay unchanged. Out of scope: audio files, persistence of the Sound state, a lit-window visual that encodes days under budget, a haunted-house view as an app screen (the Bank_Crypt on the landing scene is decoration only), a Sound_Toggle on the landing scene, any brand name in the app, new import formats and every Module 2 out-of-scope item.

### Mapping from areas to requirements

| Area | Requirement |
| --- | --- |
| 1. Fresh load starts in the dark scene | 1 |
| 2. Moonlit scene backdrop | 2 |
| 3. Tombstones with texture | 3 |
| 4. Layered drifting mist | 4 |
| 5. Roaming ghosts | 5 |
| 6. Banish and Bring back effects | 6 |
| 7. Guide ghost | 7 |
| 8. Screen mood | 8 |
| 9. Sound, opt-in | 9 |
| 10. Layout | 10 |
| 11. Accessibility and safety | 11 |
| 12. Performance and privacy | 12 |
| 13. Tests and README | 13 |
| 14. Landing atmosphere and entrance transition | 14 |
| 15. Calm ending | 15 |
| 16. Halloween follow-up states | 16 |

### Suggested task split

The design phase divides the work into 8 coarse tasks: (1) scene backdrop and tombstone art with the pure helpers and tests (Requirements 2 and 3); (2) real fog: turbulence mist, ground fog, light shafts and the effect budget (Requirement 4); (3) film-style roaming ghosts and Banish effects (Requirements 5 and 6); (4) film-style audio module and Sound button (Requirement 9); (5) landing atmosphere and entrance transition (Requirement 14); (6) layout compaction, film-style Guide_Ghost, mood effects, the Lights-On default check and the Halloween follow-up states (Requirements 1, 7, 8, 10 and 16); (7) calm ending (Requirement 15); (8) README and final verification (Requirements 11, 12 and 13).

## Glossary

- **Module_3**: The scope defined by this specification.
- **Module_2_Behaviour**: Every behaviour, text, role, label and test of Module 2 that this document does not explicitly change.
- **Scene**: The inline SVG of the Graveyard_View (the element with `role="img"` and the label "Graveyard with …").
- **Scene_Width**: The width of the Scene view box, 720 SVG user units, as defined by `tombstone-layout.ts`.
- **Scene_Height**: The height of the Scene view box, 220 user units multiplied by the number of tombstone rows.
- **Backdrop**: The decoration drawn behind the Tombstones: sky, stars, moon, trees, fence and ground.
- **Decoration**: Any Scene, Landing_Backdrop, Page_Backdrop or panel texture element that carries no text meaning of its own: the Backdrop, mist, glow, vignette, flicker overlay, eye sockets, echo trails, particles, dissolve copies, the first-appearance sweep ghost, fireflies, bats, embers, grain and panel textures.
- **Scene_Token**: A CSS custom property that Module_3 adds to `src/styles/tokens.css`, with a name that starts with `--scene-`.
- **Base_Token**: One of the seven tokens `--ink`, `--fog`, `--bone`, `--ember`, `--ghost`, `--blood` and `--blood-text`.
- **Tombstone**: A group of Outflows as defined by Module 2. **Tombstone_Size**, **Ghost**, **Banished_Set**, **Fog_Level**, **Budget**, **Soul_Score**, **Graveyard_View**, **Lights_On_Mode**, **Lights_On_Table**, **Ghost_Guide**, **Banish_Button** and **Bring_Back_Button** have the Module 2 meaning.
- **Tombstone_Shape**: One of "rounded", "cross" or "obelisk".
- **Shape_Hash**: The 32-bit FNV-1a hash of the UTF-16 code units of the Normalised_Description of a Tombstone, computed with integer arithmetic.
- **Mist_Layer**: One group of soft blurred ellipses drawn above the ground and below the epitaph texts.
- **Mist_Table**: The pure function that maps a Fog_Level to a number of visible Mist_Layers and a Mist_Layer opacity (Requirement 4).
- **Roam_Plan**: The pure function that maps a Ghost_Id and the home position of a Ghost to a roam period, a roam delay and a roam direction (Requirement 5).
- **Roaming_Ghost**: A drawn Ghost that bobs near its Tombstone and periodically drifts across the Scene.
- **Dissolve_Copy**: A Decoration copy of a banished Ghost that plays the dissolve effect and then leaves the Scene.
- **Sweep_Ghost**: The Decoration ghost that crosses the Scene once when the Graveyard_View first appears.
- **Guide_Ghost**: The ghost icon next to the line of the Ghost_Guide.
- **Animated_Element**: An element that has a CSS or SMIL animation. Each Animated_Element carries the attribute `data-motion`.
- **Motion_Budget**: The largest number of Animated_Elements that exist at the same time in the page, counted for a stable DOM: 72 while the Stage is "summon" and 100 while the Stage is "seance" or "exorcism".
- **Reduced_Motion**: The user setting `prefers-reduced-motion: reduce`.
- **Sound_Engine**: The one module in `src/ui/audio` that creates and plays all sound with the Web Audio API.
- **Sound_Cue**: One of "crossing", "banish", "bring-back" or "calm". A Sound_Cue is a one-shot sound.
- **Ambient_Event**: A one-shot sound that the Sound_Engine schedules by itself while sound is on: a whisper, a bell toll, a door creak or a heartbeat beat.
- **Sound_Toggle**: The button that turns sound on and off.
- **Master_Gain**: The final gain node of the Sound_Engine.
- **Vignette**: A dark gradient at the Scene edges.
- **Lantern_Flicker**: A slow change of the Scene brightness.
- **Landing_Hero**: The `main.landing` block of the `LandingScreen`: the full-screen hero while the Stage is "summon" (class `landing--hero`) and the Compact_Header otherwise (class `landing--compact`).
- **Top_Bar**: The `header` row at the top of the Landing_Hero with the Welcome_Badge and the Lights-On toggle.
- **Welcome_Badge**: The pill "Open after dark" and the line "Where your spending comes back to haunt you" in the Top_Bar.
- **Hero_Sample_Button**: The hero button "Try with haunted sample data", which loads the CSV sample. **Paste_Button**: The hero button "Paste my own transactions", which moves the focus to the textarea.
- **Whisper_Line**: The short guide line next to a small ghost icon below the hero buttons. **Promise_List**: The list of three promises below the Whisper_Line.
- **Compact_Header**: The slim form of the Landing_Hero shown while the Stage is "seance" or "exorcism".
- **Bank_Crypt**: The ruined classical bank with lit columns on the hill of the Landing_Backdrop.
- **Landing_Details**: The section after the Import_Screen while the Stage is "summon": the steps, the legend and the Privacy_Pledge.
- **Privacy_Pledge**: The block "Your secrets stay buried" of the Landing_Details.
- **Gate**: The landing page: the Landing_Hero and the Landing_Details. **Realm page**: The page at "#/realm" that holds the workflow.
- **Entrance_Button**: The only control of the Gate, "Enter the realm of expenditure".
- **Ghost voice**: One of the three voice cues (gate, enter, reveal) built from the two bundled recordings (Requirement 17). **Sound_Toggle**: The button "Mute the ghosts" on both pages.- **Séance_Table**: The Summon stage of the Realm page: whisper, Spirit_Board, brass plaques, ledger and wax seal (Requirement 19). **Spirit_Board**: The talking board with its planchette. **Séance_Room**: The fixed room behind the Realm page. **Gate_Entrance**: The one-shot gate animation when the Realm page opens.
- **Summon_Panel**: The bordered column around the Import_Screen while the Stage is "summon" (Requirement 16.2).
- **Linter**: ESLint as configured in `eslint.config.js`.
- **Test_Suite**: The Vitest tests of Module_3, including fast-check property tests and React Testing Library example tests.
- **Req_Tag**: A text of the form "Req N.M" in a test title, where N.M is the number of an acceptance criterion of this document.
- **README_File**: The `README.md` file in the repository root.
- **Fog_Sheet**: One rectangle in the Scene or the Landing_Backdrop whose fog texture comes from an `feTurbulence` filter (fractal noise with several octaves) shaped to alpha by an `feColorMatrix`.
- **Ground_Fog**: The Fog_Sheet that hugs the bases of the Tombstones.
- **Ghost_Pocket**: A radial-gradient patch of thicker mist that moves with a Roaming_Ghost.
- **Light_Shaft**: A soft, blurred beam of moonlight that runs from the moon through the mist to the ground.
- **Effect_Tier**: One of "full", "reduced" or "minimal", chosen by a pure function from the number of Tombstone rows and the number of roaming Ghosts; each tier has a cap for mist layers, churn animations, echo trails and shafts.
- **Churn**: The slow animation of the `baseFrequency` attribute of a Fog_Sheet turbulence, which makes the fog billow.
- **Ghost_Variant**: One of "wraith" (hooded wraith), "spectre" (drifting spectre) or "lady" (wailing lady), chosen from the Ghost_Id.
- **Ghost_Depth**: One of "far", "mid" or "near", chosen from the Ghost_Id and the Ghost order; it sets size, blur, opacity and travel distance.
- **Shroud**: The translucent, tattered body of a drawn ghost, with a torn hem and trailing wisps.
- **Socket_Glow**: The faint cold glow inside the two dark eye sockets of a drawn ghost.
- **Echo_Trail**: One of up to 2 translucent afterimages of a Roaming_Ghost that follow its path with a delay.
- **Landing_Backdrop**: The inline SVG scene that fills the Landing_Hero while the Stage is "summon" and the Lights-On flag is off.
- **Landing_Scrim**: The dark radial gradient (the `::before` of the Landing_Hero) between the Landing_Backdrop and the hero text that keeps text readable.
- **Landing_Ghost**: A ghost drawn in the Landing_Backdrop.
- **Ember**: A small glowing particle that rises in the Landing_Backdrop.
- **Film_Grain**: A faint noise texture made by one `feTurbulence` filter in a small repeating tile.
- **Sample_Button**: The button "Try with haunted sample data (CSV)" of the Import_Screen.
- **Stage_Transition**: The 0.6-second fade-in of the Graveyard_View when the Stage leaves "summon".
- **Page_Backdrop**: The static, fixed backdrop of the Stages "seance" and "exorcism".
- **Calm_State**: The state of the Graveyard_View while the Guide_State is "all-banished".
- **Calm_Transition**: The 3-second change between the haunted state and the Calm_State.
- **Calm_Plan**: The pure function that maps the calm flag and the Fog_Level to the effective Fog_Level, the moon halo radius, the moon brightness and the number of Fireflies.
- **Firefly**: A small warm light that rises slowly in the Calm_State.
- **Stone_Panel**: No longer used: the Summon_Panel of Requirement 16.2 replaces it (landing redesign). **Stone_Slab**: The worn stone plaque behind the stats of the Graveyard_View. **Scratched_Note**: One item of the issues list, styled as a note (Requirement 16.4). **Aged_Border**: The aged-paper border drawn around the on-screen Death_Certificate. **Carved_Control**: A button styled as a carved or weathered control.
- **Speech_Glow**: The soft glow behind the line of the Ghost_Guide.
- **Drone**: The low, slow sound bed of the Sound_Engine. **Impulse_Response**: The short generated noise buffer that the convolution reverb uses. **Limiter**: The `DynamicsCompressor` node placed after the Master_Gain.

## Requirements

### Requirement 1: Fresh Load Starts in the Dark Scene

**User Story:** As a user, I want every fresh page load to start in the dark haunted scene with Lights-On off, so that the first impression is the scare and not a plain page.

#### Acceptance Criteria

1. THE app SHALL have one theme, the dark one, and SHALL set no `data-theme` attribute, so that every load starts in the dark scene. (Owner revision 2: Lights-On mode is removed, so Criteria 2 to 8 of this requirement no longer apply; see Requirement 18.)
2. (Superseded by Requirement 18: Lights-On mode is removed.)
3. (Superseded by Requirement 18: Lights-On mode is removed.)
4. (Superseded by Requirement 18: Lights-On mode is removed.)
5. (Superseded by Requirement 18: Lights-On mode is removed.)
6. (Superseded by Requirement 18: Lights-On mode is removed.)
7. (Superseded by Requirement 18: Lights-On mode is removed.)
8. (Superseded by Requirement 18: Lights-On mode is removed.)

### Requirement 2: Moonlit Scene Backdrop

**User Story:** As a user, I want the graveyard to sit in a moonlit night with trees, a fence and a sky, so that the place feels real and scary and not like a grey box.

#### Acceptance Criteria

1. WHILE the Lights-On flag is off, THE Scene SHALL draw the Backdrop in this order from back to front: sky, stars, moon, trees, fence, ground, then the Ground_Fog, the far Roaming_Ghosts, the Mist_Layers (with the Light_Shafts between layer index 1 and 2), the Tombstones with their epitaph texts, and the mid and near Roaming_Ghosts.
2. THE Scene SHALL draw the sky as a vertical linear gradient with 2 stops, from `--scene-sky-top` at the top to `--scene-sky-bottom` at the horizon, and the sky rectangle SHALL extend at least 2000 user units beyond the left, right and top edges of the view box.
3. THE Scene SHALL draw exactly 40 stars as circles with a radius of 1 or 2 user units, at integer positions inside the view box above the horizon, computed by a pure function with a fixed integer seed.
4. THE Scene SHALL make exactly 12 of the 40 stars twinkle, each with an opacity range from 0.3 to 1 and a period from 4 to 9 seconds, so that no star changes opacity faster than once per 2 seconds.
5. THE Scene SHALL draw one moon with a core radius of at least 44 user units and a glow circle with a radial gradient and a radius of at least 120 user units, placed in the upper right quarter of the first tombstone row.
6. THE Scene SHALL animate the moon glow with an opacity range from 0.7 to 1 and a period of at least 8 seconds.
7. THE Scene SHALL draw at least 2 bare trees as silhouettes, each made of at least 6 branch segments, and one iron fence with at least 12 pickets that have pointed tops and 2 horizontal rails.
8. THE Scene SHALL draw one ground strip per tombstone row, with the top edge 24 user units above the row bottom, below the Tombstones of that row, and extending at least 2000 user units beyond the left, right and bottom edges of the view box.
9. THE Scene SHALL take every colour from CSS custom properties through classes, with no hard-coded colour value in a style sheet, in an SVG attribute or in a TSX file.
10. THE file `src/styles/tokens.css` SHALL define the Scene_Tokens for sky top, sky bottom, moon, moon glow, ground, silhouette, stone top, stone bottom, moss and mist, each as a `color-mix(in srgb, …)` expression of Base_Tokens, with no new hex colour literal.
11. THE Module_3 code SHALL use no Scene_Token and no gradient behind any text except the stone gradient of Requirement 3.
12. THE Scene SHALL place the Backdrop elements in groups that carry `aria-hidden="true"`.

### Requirement 3: Tombstones with Texture

**User Story:** As a user, I want tombstones that look like weathered stone with an engraved epitaph, so that each one feels like a real grave while its size still shows my spending.

#### Acceptance Criteria

1. THE Scene SHALL draw the stone of every Tombstone as one `path` element with the class `graveyard__stone`, the attribute `data-size` equal to the Tombstone_Size and a new attribute `data-shape` equal to the Tombstone_Shape, filled with a vertical linear gradient from `--scene-stone-top` to `--scene-stone-bottom`.
2. THE Scene SHALL keep every Tombstone inside the slot rectangle that `layoutTombstones` returns, so that the layout function, the slot width of 160 units and the heights from MIN_TOMBSTONE_SIZE to MAX_TOMBSTONE_SIZE stay unchanged and the Tombstone_Size still drives the stone height.
3. THE Tombstone_Shape function SHALL return "rounded", "cross" or "obelisk" as `["rounded", "cross", "obelisk"][Shape_Hash modulo 3]`, so that the same Normalised_Description always gives the same shape.
4. THE Scene SHALL draw a "rounded" stone with a half-circle top, a "cross" stone with a vertical post and two arms above a full-width base, and an "obelisk" stone with a tapered pointed top above a full-width base.
5. THE Scene SHALL draw on every Tombstone 1 or 2 crack paths, namely `1 + ((Shape_Hash shifted right by 3 bits) modulo 2)`, stroked with `--scene-stone-bottom` at 60 percent more darkness than the stone, and one moss patch on the lower left or lower right side, namely the left side when `(Shape_Hash shifted right by 5 bits) modulo 2` is 0, filled with `--scene-moss`.
6. WHERE the Tombstone_Size is at least 72 user units, THE Scene SHALL draw the engraved text "RIP" in a `text` element with the class `graveyard__rip`, placed in the upper part of the stone, without the class `graveyard__epitaph`.
7. THE Scene SHALL keep the two epitaph lines of Module 2 (the Tombstone_Name cut as in Module 2 Requirement 10.7, and "seen N months") in `text` elements with the class `graveyard__epitaph`, drawn above the stone, the cracks, the moss and the mist.
8. THE lightest colour of the stone gradient SHALL contain at most 25 percent of `--bone` mixed into `--fog`, so that `--bone` text on the lightest stone colour reaches a contrast ratio of at least 4.5:1.
9. THE Scene SHALL keep, for every Tombstone, the group with the class `graveyard__tombstone`, `tabindex="0"`, `role="img"` and the Module 2 `aria-label`, and SHALL keep the visible focus change of the stone path on keyboard focus.
10. THE Scene SHALL draw cracks, moss and "RIP" as presentational content inside the labelled Tombstone group, so that no extra accessible name or role exists for them.

### Requirement 4: Layered Drifting Mist

**User Story:** As a user, I want a mist that rises from the ground and gets thicker as I use up my budget, so that I feel the fog level without reading a number.

#### Acceptance Criteria

1. THE Mist_Table SHALL be a pure function in a file under `src/ui/graveyard` that imports neither React nor the DOM, and SHALL map an integer Fog_Level to a layer count, a layer opacity, a Ground_Fog opacity, a Light_Shaft count and a Light_Shaft opacity.
2. THE Mist_Table SHALL return the layer count 1 for the Fog_Level 0 to 9, 2 for 10 to 29, 3 for 30 to 49, 4 for 50 to 69 and 5 for 70 to 100.
3. THE Mist_Table SHALL return the layer opacity `(40 + 4 × Fog_Level) / 1000`, so that the opacity is 0.04 at the Fog_Level 0 and 0.44 at the Fog_Level 100, and SHALL compute it from integers.
4. WHEN the Fog_Level is not an integer, is below 0, is above 100 or is not a number, THE Mist_Table SHALL treat it as the nearest integer from 0 to 100, with the value 0 for a non-number.
5. FOR ALL Fog_Levels, the layer count SHALL be an integer from 1 to 5 and the layer opacity SHALL be a multiple of 0.001 from 0.04 to 0.44.
6. FOR ALL pairs of Fog_Levels a and b with a less than or equal to b, the layer count and the layer opacity of a SHALL be less than or equal to those of b (monotonic property).
7. THE Scene SHALL draw exactly as many `g` elements with the class `graveyard__mist`, without the attribute `data-calm-leaving`, as the smaller of the Mist_Table layer count and the layer cap of the current Effect_Tier (Criterion 17), each with `fill-opacity` equal to the layer opacity and `aria-hidden="true"`, drawn in the order of layer index 0 to 4 and below every `graveyard__epitaph` text.
8. THE Scene SHALL build each Mist_Layer from one Fog_Sheet: a `rect` that covers the full view box width plus 360 user units of overscan on each side and the lowest 55 percent of the Scene_Height, filled with `--scene-mist` and filtered by an `feTurbulence` of type `fractalNoise` with 3 or 4 octaves, shaped to alpha by an `feColorMatrix` of type `matrix` and combined with the fill by an `feComposite` with the operator `in`.
9. THE Scene SHALL give each Fog_Sheet its own `filter` element, each ending in an `feGaussianBlur` with a standard deviation from 2 to 4, and SHALL use SVG gradients, masks and filters only, with no image.
10. THE Scene SHALL move each Mist_Layer with a CSS animation that drifts the Fog_Sheet horizontally by 120 user units and rises by 40 user units, with the periods 46, 38, 31, 25 and 19 seconds for the layer indexes 0 to 4, so that each layer moves at a different speed and rises at most 2.2 user units per second.
11. THE existing element with the class `graveyard__fog` SHALL stay in the Scene with its Module 2 attributes `fill-opacity` from the function `fogOpacity` and `data-fog-level`, SHALL stay before every `graveyard__epitaph` element in document order, and SHALL be drawn with the fill `--scene-mist`.
12. WHEN the user changes the Budget, THE Scene SHALL update the number and the opacity of the Mist_Layers without reloading and without restarting the running animations of the Mist_Layers that stay.
13. THE Mist_Table SHALL return the Ground_Fog opacity `(100 + 3 × Fog_Level) / 1000`, so that the value is 0.100 at the Fog_Level 0 and 0.400 at the Fog_Level 100, and THE Scene SHALL draw one Ground_Fog Fog_Sheet with `aria-hidden="true"` that covers the lowest 70 user units of every Tombstone row, drawn above the ground and below the Tombstones, so that the epitaph texts stay clear, faded at its top edge by a `mask` with a vertical gradient, and with a turbulence `baseFrequency` whose vertical value is at least 3 times its horizontal value, so that the fog forms horizontal streaks.
14. THE Scene SHALL draw one Ghost_Pocket inside the roam wrapper of every roaming Ghost: an ellipse with a horizontal radius of 70 user units and a vertical radius of 40 user units, filled with a radial gradient of `--scene-mist` from opacity 0.35 at the centre to 0 at the edge, with no filter, so that the pocket moves with the Ghost.
15. THE Mist_Table SHALL return the Light_Shaft count 0 for a Fog_Level below 70, 2 for 70 to 89 and 3 for 90 to 100, and the Light_Shaft opacity `2 × (Fog_Level − 50) / 1000` for a Fog_Level of 70 or more and 0 below 70, and THE Scene SHALL draw exactly that number of Light_Shafts as blurred trapezoids that start at the moon and end at the ground, filled with a gradient of `--scene-moon` that fades to 0 at the ground, with `aria-hidden="true"`, widths of 60, 90 and 50 user units and a slow opacity breathing between 0.7 and 1 of the shaft opacity with periods of 13, 17 and 21 seconds.
16. WHERE the Effect_Tier allows Churn, THE Scene SHALL animate the `baseFrequency` of the Fog_Sheet turbulence of the two highest visible Mist_Layers with an SMIL `animate` element with the durations 47 and 37 seconds, a value change of at most 15 percent of the base value and a return to the start value, and SHALL animate no other `baseFrequency`.
17. THE Effect_Tier SHALL be chosen by a pure function from the number of Tombstone rows and the number of roaming Ghosts: "full" for at most 2 rows and at most 4 roaming Ghosts, "minimal" for 3 or more rows with 5 or more roaming Ghosts or for 7 or more roaming Ghosts, and "reduced" otherwise; THE layer caps SHALL be 5 for "full", 4 for "reduced" and 3 for "minimal"; THE Churn caps SHALL be 2, 1 and 0; THE Light_Shaft caps SHALL be 3, 3 and 1; THE Echo_Trail caps SHALL be 4, 2 and 0 Ghosts; THE displacement step of the Ghost tatter filter SHALL be on for "full" and "reduced" and off for "minimal"; and THE Scene SHALL draw the number of Mist_Layers as the smaller of the Mist_Table count and the layer cap.
18. WHILE Reduced_Motion is set, THE Scene SHALL draw each Fog_Sheet static at its Mist_Table opacity, with no drift, no Churn and no SMIL `animate` element in any Fog_Sheet.
19. THE Scene SHALL drift adjacent Mist_Layers in opposite horizontal directions and SHALL scale each Fog_Sheet between 1 and 1.06 over its drift period, so that overlapping layers billow against each other and the fog does not slide as one blurred shape.
20. THE Scene SHALL contain at most 7 `filter` elements for fog (5 Fog_Sheets, the Ground_Fog and the Light_Shaft blur).

### Requirement 5: Roaming Ghosts

**User Story:** As a user, I want each recurring charge to be a ghost that haunts its tombstone and wanders across the whole graveyard, so that the charges feel alive and hard to ignore.

#### Acceptance Criteria

1. THE Scene SHALL draw every Ghost that is not in the Banished_Set as one group with the class `graveyard__ghost`, `role="img"` and the Module 2 `aria-label` "Ghost haunting …", so that the number of such groups, their roles and their labels stay as in Module 2.
2. THE Scene SHALL draw each Ghost as a film-style ghost, namely a Shroud (Criterion 15), a hollow face with 2 dark eye sockets (Criterion 14) whose glow elements carry the class `graveyard__ghost-eye`, and an outer soft glow made with `--ghost`, and SHALL draw no sheet with a plain wavy hem, no emoji and no flat icon.
3. THE Scene SHALL make the Socket_Glow of each Ghost pulse with an opacity range from 0.5 to 1 and a period from 5 to 8 seconds, derived from the Ghost_Id, so that the pulse is slow and the sockets never flash.
4. THE Scene SHALL keep the small vertical bob of the Module 2 class `graveyard__ghost` unchanged and SHALL add the roam movement to a separate wrapper group, so that the bob and the roam do not replace each other.
5. THE Roam_Plan SHALL be a pure function in a file under `src/ui/graveyard` that computes, from the Ghost_Id with the Shape_Hash algorithm, the roam period as `12 + (hash modulo 4)` seconds, the roam delay as `(hash shifted right by 8 bits) modulo period` seconds, and the roam direction as "right" when the home position of the Ghost is in the left half of the Scene_Width and "left" otherwise.
6. THE Scene SHALL move each Roaming_Ghost in one roam cycle per roam period: from the home position to the roam target at 40 percent of the cycle, back to the home position at 80 percent, and at rest until the end of the cycle, where the roam target is the point within 10 user units of the far edge of the view box for a near Ghost, and the same distance scaled by the travel fraction of the Ghost_Depth (Criterion 20) for a mid or far Ghost.
7. FOR ALL Ghost_Ids, THE Roam_Plan SHALL return a roam period from 12 to 15 seconds and a roam delay from 0 up to but not including the roam period, so that every unbanished near Ghost reaches the far edge of the Scene at least once every 15 seconds, and at least one Ghost crosses the full Scene at least every 15 seconds WHILE any Ghost is not banished, because the first Ghost in the Module 2 order is always a near Ghost.
8. FOR ALL Ghost_Ids, THE Roam_Plan SHALL return the same result when called twice (determinism), and the Module_3 code SHALL use no `Math.random`, no `Date`, no `performance.now` and no `requestAnimationFrame` to place or time a Ghost.
9. THE Scene SHALL pass the roam period, the roam delay and the roam travel distance to the CSS as custom properties on the roam wrapper, and SHALL animate the roam with a CSS or SMIL animation only.
10. THE Scene SHALL animate the roam of at most 8 Ghosts, taken in the Module 2 Ghost order, and the Ghosts beyond the eighth SHALL keep the bob and the Socket_Glow and SHALL NOT roam, SHALL have no Echo_Trail and no sway.
11. WHEN a roam cycle starts and Sound is on, THE Graveyard_View SHALL ask the Sound_Engine for the Sound_Cue "crossing", using the `animationstart` and `animationiteration` events of the roam wrapper.
12. WHEN the Module 2 reducer banishes or brings back a Ghost, THE Scene SHALL change the drawn Ghosts at once, so that the Module 2 tests for the number of Ghost groups still pass.
13. THE Ghost_Variant function SHALL be a pure function in a file under `src/ui/atmosphere` that returns "wraith", "spectre" or "lady" as `["wraith", "spectre", "lady"][(Shape_Hash of the Ghost_Id shifted right by 12 bits) modulo 3]`, and THE Scene SHALL draw a "wraith" with a pointed hood and a long cloak without visible arms, a "spectre" with a round head, narrow shoulders and two raised arms with tattered sleeves, and a "lady" with at least 6 long hair strands, a long gown and a head tilted by 8 degrees.
14. THE Scene SHALL draw on every Ghost a hollow face with 2 dark eye sockets (ellipses with a horizontal radius from 4 to 5 user units and a vertical radius from 6 to 8, filled with `--ink` at opacity 0.9) and a gaping mouth (a dark shape at least 10 user units tall, and at least 16 user units tall for the "lady").
15. THE Scene SHALL draw the Shroud of every Ghost with a vertical gradient fill whose stop opacity is 0.85 at the head, 0.6 at 45 percent of the height and 0 at the tail end, a hem with at least 7 ragged tears of irregular depth from 6 to 22 user units, at least 3 trailing wisps of at least 40 user units each that fade to opacity 0, and the shared tatter filter (an `feTurbulence` with `baseFrequency` 0.035 0.07 and 2 octaves that drives an `feDisplacementMap` with a scale from 5 to 7), so that the hem edge is torn and the tail dissolves.
16. THE Scene SHALL fill the inside of each eye socket with a radial gradient of `--scene-socket` (a cold colour mixed from `--ghost`) and SHALL surround each Shroud with an outer soft glow of `--ghost` made by an `feGaussianBlur` with a standard deviation from 5 to 8 inside the shared tatter filter.
17. WHERE the Effect_Tier allows Echo_Trails, THE Scene SHALL draw for each of the first 4 roaming Ghosts 2 Echo_Trails as `aria-hidden="true"` copies of the Shroud without face, at opacity 0.35 and 0.18, that follow the roam path of the Ghost with a delay of 0.6 and 1.2 seconds, and SHALL draw no Echo_Trail for the other Ghosts.
18. THE Scene SHALL draw every element of a Ghost with an opacity of at most 0.85, so that the outline of the Tombstone behind a Ghost stays visible through the Shroud.
19. THE Scene SHALL sway the body of each roaming Ghost by a rotation of at most 3 degrees to each side around the head, with a period from 7 to 10 seconds derived from the Ghost_Id, in a wrapper that is separate from the bob wrapper and the roam wrapper.
20. THE Ghost_Depth function SHALL be a pure function that returns "near" for the first Ghost in the Module 2 order and otherwise `["far", "mid", "near"][(Shape_Hash of the Ghost_Id shifted right by 16 bits) modulo 3]`, and THE Scene SHALL draw a "far" Ghost at 70 percent size, with a CSS blur of 1.5 pixels, an opacity factor of 0.65 and a travel fraction of 0.6, a "mid" Ghost at 85 percent, 0.7 pixels, 0.85 and 0.8, and a "near" Ghost at 100 percent, no blur, 1 and 1, so that distant Ghosts are smaller, blurrier and slower, and SHALL draw "far" Ghosts behind the Mist_Layers and "mid" and "near" Ghosts in front of them.
21. THE Scene SHALL scale each Ghost by the factor `ghostScalePercent`, which is a pure function that returns the integer `90 + floor(30 × (size − MIN_TOMBSTONE_SIZE) / (MAX_TOMBSTONE_SIZE − MIN_TOMBSTONE_SIZE))` for the Tombstone_Size of the Tombstone that the Ghost haunts, clamped to 90 to 120, so that a Ghost grows a little with the amount spent.

### Requirement 6: Banish and Bring Back Effects

**User Story:** As a user, I want a banished ghost to dissolve with a swirl and a returned ghost to fade in, so that my choice feels like an exorcism and not like a list update.

#### Acceptance Criteria

1. WHEN a Ghost is added to the Banished_Set and Reduced_Motion is not set, THE Scene SHALL draw one Dissolve_Copy at the home position of that Ghost, with `aria-hidden="true"` and a class that differs from `graveyard__ghost`.
2. THE Dissolve_Copy SHALL play one animation of 1 second (from 0.8 to 1.2 seconds) in which the copy swirls upward by at least 40 user units while it rotates by at least 90 degrees, and its opacity falls from 1 to 0 without rising in between.
3. THE Dissolve_Copy SHALL include exactly 6 particles, each a circle with a radius from 1 to 3 user units, that move outward and upward and fade to opacity 0 within the same second.
4. WHEN the animation of a Dissolve_Copy ends, THE Scene SHALL remove that copy, using the `animationend` event and no timer.
5. THE Scene SHALL keep at most 3 Dissolve_Copies at the same time and SHALL remove the oldest copy when a fourth Ghost is banished.
6. WHEN a Ghost is removed from the Banished_Set and Reduced_Motion is not set, THE Scene SHALL draw that Ghost with a fade-in animation of 1 second from opacity 0 to its normal opacity, played once.
7. WHEN the user activates a Banish_Button or a Bring_Back_Button, THE Reducer SHALL change the Banished_Set, the Savings_Total and the Soul_Score at once, without waiting for an animation, and THE Banish_Button and THE Bring_Back_Button SHALL stay enabled during the animation.
8. THE Module_3 code SHALL leave `src/ui/state/app-state.ts` and its reducer behaviour unchanged.
9. WHILE Reduced_Motion is set, THE Scene SHALL draw no Dissolve_Copy and no fade-in, and the banished Ghost SHALL disappear at once.
10. WHEN a Ghost is added to the Banished_Set and Sound is on, THE Graveyard_View SHALL ask the Sound_Engine for the Sound_Cue "banish", and WHEN a Ghost is removed from the Banished_Set and Sound is on, THE Graveyard_View SHALL ask for the Sound_Cue "bring-back".

### Requirement 7: Guide Ghost

**User Story:** As a user, I want the guide to be a large, glowing ghost beside its line of text, so that the helper is easy to notice and feels like a character.

#### Acceptance Criteria

1. WHILE the Lights-On flag is off, THE Guide_Ghost SHALL be drawn as a film-style ghost (the "spectre" Ghost_Variant with Shroud, hollow face and Socket_Glow of Requirement 5) at 96 by 96 CSS pixels (72 by 72 below a viewport width of 640 CSS pixels), at least three times the Module 2 size of 32 by 32, in the colour `--ghost`, with a glow made by a CSS `drop-shadow` filter of `--ghost`.
2. THE Guide_Ghost SHALL float up and down by 4 user units with a period of 4 seconds, as an Animated_Element.
3. THE Ghost_Guide SHALL keep the one `p` element with `role="status"` and the exact line texts of Module 2 Requirement 11, so that the text of the line stays unchanged.
4. THE Ghost_Guide SHALL keep exactly one `svg` element, and that element SHALL keep `aria-hidden="true"` and SHALL stay outside the `role="status"` element.
5. THE Guide_Ghost SHALL draw two dark eye sockets with the fill `--ink` and a gaping mouth with the fill `--ink`, so that the face stays visible on the ghost fill, and SHALL draw the Socket_Glow inside the sockets.
6. WHILE the Lights-On flag is on, THE Ghost_Guide SHALL use the Module 2 plain icon of 32 by 32 CSS pixels with the colours `--surface-text` and `--surface-bg` only, without glow and without animation.
7. THE Ghost_Guide text SHALL stay `--bone` on `--fog` in the dark theme, a pair with a contrast ratio of at least 4.5:1.
8. WHILE the Lights-On flag is off, THE Ghost_Guide SHALL draw a Speech_Glow behind the line of text: the `p` element with `role="status"` keeps the background `--fog`, and a sibling element with `aria-hidden="true"` and `data-motion` draws a glow of `--ghost` (a `box-shadow` of at most 24 pixels blur and at most 35 percent `--ghost`) whose opacity changes between 0.6 and 1 with a period of 6 seconds, with no change of the text colour or the text background.

### Requirement 8: Screen Mood

**User Story:** As a user, I want a dark vignette, a flickering lantern light and one dramatic ghost sweep when the graveyard appears, so that the scare comes first and the next action is still obvious.

#### Acceptance Criteria

1. THE Scene SHALL draw one Vignette as a rectangle that covers the view box and the overscan, filled with a radial gradient from transparent at the centre to `--ink` at the edges, with an opacity of at least 0.5 at the corners, above the mist and below the epitaph texts.
2. THE Scene SHALL draw one Lantern_Flicker overlay as a rectangle filled with `--ink`, whose opacity changes between 0 and 0.14 with a period of 9 seconds and at least 8 keyframes, so that no two consecutive keyframes lie less than 1 second apart.
3. THE Module_3 code SHALL change the opacity or the brightness of any Scene element at most 3 times per second, and SHALL contain no keyframe animation of opacity, brightness or colour whose looping period is below 3 seconds, no lightning-style flash and and no loop of any kind below 3 seconds. (Amended by the landing redesign: the bat wing flap is gone.)
4. WHEN the Graveyard_View first appears for an import, THE Scene SHALL draw one Sweep_Ghost that crosses the full width of the Scene from one edge to the other in 5 seconds, with the animation iteration count 1, and SHALL remove the Sweep_Ghost at the `animationend` event.
5. WHEN the user banishes a Ghost, brings a Ghost back, changes the currency or turns Lights-On on and off, THE Graveyard_View SHALL NOT play the Sweep_Ghost again for the same import.
6. WHEN the user presses "Start over" and imports again, THE Graveyard_View SHALL play the Sweep_Ghost again.
7. WHEN the Sweep_Ghost starts and Sound is on, THE Graveyard_View SHALL ask the Sound_Engine for the Sound_Cue "crossing".
8. THE Vignette, the Lantern_Flicker overlay and the Sweep_Ghost SHALL carry `aria-hidden="true"`.
9. THE Lantern_Flicker overlay and the Sweep_Ghost SHALL NOT cover the Banish buttons, the Budget_Input or any text outside the Scene.

### Requirement 9: Sound, Opt-In

**User Story:** As a user, I want optional spooky sound that I turn on myself, so that the graveyard can also be heard without startling me or anyone near me.

#### Acceptance Criteria

1. WHILE the Stage is "seance" or "exorcism" and the Lights-On flag is off, THE Graveyard_View SHALL show one Sound_Toggle that is a `button` with `type="button"`, `aria-pressed`, and the visible text "Sound: Off" or "Sound: On".
2. WHEN the Graveyard_View first appears, THE Sound_Toggle SHALL show "Sound: Off" with `aria-pressed="false"`, and THE Module_3 code SHALL NOT create an `AudioContext` before the user presses the Sound_Toggle.
3. WHEN the user presses the Sound_Toggle while sound is off, THE Sound_Engine SHALL create an `AudioContext` inside that click handler, THE Sound_Toggle SHALL show "Sound: On" with `aria-pressed="true"`, and THE Sound_Engine SHALL start the Drone, the wind loop and the Ambient_Event scheduler.
4. WHEN the user presses the Sound_Toggle while sound is on, THE Sound_Engine SHALL stop every sound, disconnect its nodes and close the `AudioContext`, and THE Sound_Toggle SHALL show "Sound: Off" with `aria-pressed="false"`.
5. THE Sound_Engine SHALL synthesise every sound from the Web Audio API with oscillators, a looped noise buffer, filters, gain nodes and envelopes, with no audio file, no `Audio` element, no network request, no storage and no new dependency.
6. THE Sound_Engine SHALL build the noise buffer with a seeded integer generator, so that the buffer is the same on every run.
7. THE Sound_Engine SHALL synthesise the wind loop from the seeded noise buffer through 2 band-pass filters whose centre frequencies sweep slowly (one between 300 Hz and 700 Hz with a period of 17 seconds, one between 900 Hz and 1500 Hz with a period of 11 seconds), with a slow gain movement at 0.1 Hz.
8. THE Sound_Engine SHALL synthesise the Sound_Cue "crossing" as an eerie rising whoosh (band-passed noise that sweeps upward from 250 Hz to 1800 Hz over 1.4 seconds with a gliding moan underneath) followed by a short hollow laugh-like sequence of 4 formant-filtered bursts of 90 milliseconds, spaced 140 milliseconds apart, and SHALL pan the Sound_Cue from left to right with a `StereoPannerNode`.
9. THE Sound_Engine SHALL synthesise the Sound_Cue "banish" as a ghostly wail with a pitch glide from 520 Hz down to 190 Hz over 1.6 seconds, a vibrato of 5.5 Hz that grows in depth, and a reverb tail, and SHALL synthesise the Sound_Cue "bring-back" as a warm chime of 3 sine partials (523 Hz, 784 Hz and 1047 Hz) with a decay of 1.4 seconds and a reverb tail.
10. THE Sound_Engine SHALL give every Sound_Cue an attack of at least 10 milliseconds, a release of at least 50 milliseconds and a dry length of at most 2 seconds, so that only the reverb tail (at most 3 seconds, the length of the Impulse_Response) comes on top, and SHALL give every Ambient_Event an attack of at least 10 milliseconds, a release of at least 50 milliseconds and a dry length of at most 6 seconds.
11. THE Sound_Engine SHALL set the Master_Gain to at most 0.25, the wind gain and the Drone gain each to at most 0.3 of the Master_Gain, the peak gain of any Ambient_Event to at most 0.45 of the Master_Gain, and the peak gain of any Sound_Cue to at most 0.8 of the Master_Gain.
12. THE Sound_Engine SHALL ignore a Sound_Cue "crossing" that arrives less than 8 seconds of audio-context time after the previous "crossing", and SHALL ignore every Sound_Cue while sound is off.
13. WHEN the Lights-On flag turns on while sound is on, THE Graveyard_View SHALL stop the Sound_Engine, THE Sound_Toggle SHALL leave the page, and no sound SHALL play WHILE the Lights-On flag is on.
14. WHEN the Graveyard_View leaves the page (for example after "Start over"), THE Sound_Engine SHALL stop every sound, and sound SHALL be off the next time the Graveyard_View appears.
15. WHILE Reduced_Motion is set and sound is on, THE Sound_Engine SHALL start no looping or scheduled sound (no Drone, no wind loop, no Ambient_Event, no heartbeat and no pad) and SHALL play only the one-shot Sound_Cues "banish", "bring-back" and "calm".
16. IF the browser has no `AudioContext` or the creation fails, THEN THE Sound_Toggle SHALL stay at "Sound: Off" with `aria-pressed="false"` and THE Graveyard_View SHALL show the text "Sound is not available in this browser." in an element with `aria-live="polite"` and without `role="status"`.
17. THE Sound_Engine SHALL live in one module under `src/ui/audio` with this thin interface: `start()`, `stop()`, `cue(name)` with the four Sound_Cues, `setFogLevel(level)` and `setCalm(calm)`, so that tests replace the module with a mock, and the Graveyard_View SHALL receive the engine through a prop or a context with the real engine as default.
18. THE Sound_Toggle SHALL contain no `svg` element, so that the first `svg` in the Graveyard_View stays the Scene.
19. THE Sound_Engine SHALL synthesise the Drone from at least 3 slowly detuned oscillators with fundamental frequencies from 40 Hz to 90 Hz, through a low-pass filter at 180 Hz, with a slow gain movement at 0.05 Hz and a fade-in of 2 seconds.
20. THE Sound_Engine SHALL synthesise one Impulse_Response when sound turns on, as a stereo buffer of at most 3 seconds made from seeded integer noise multiplied by an exponential decay, and SHALL feed a `ConvolverNode` with it, so that the Drone, the wind, the whispers, the bells and every Sound_Cue sound as if heard in a large space; THE Impulse_Response SHALL be the same on every run.
21. WHILE sound is on and Reduced_Motion is not set, THE Sound_Engine SHALL play occasional whispers: band-passed noise through 3 moving formant filters, with a length from 1.4 to 2 seconds and a peak gain of at most 0.2 of the Master_Gain, panned across the stereo field with a `StereoPannerNode`, with at least 6 seconds between 2 whispers.
22. WHILE sound is on and Reduced_Motion is not set, THE Sound_Engine SHALL play an occasional distant bell toll (at least 30 seconds after the previous bell) or a door creak (at least 20 seconds after the previous creak), each as one Ambient_Event synthesised without any audio file.
23. WHILE sound is on, Reduced_Motion is not set, the Fog_Level is above 75 and the Calm_State is off, THE Sound_Engine SHALL play a soft heartbeat of two thumps per beat at 60 beats per minute, and WHEN the Fog_Level is 75 or below or the Calm_State turns on, THE Sound_Engine SHALL schedule no further beat.
24. WHEN the Calm_State turns on while sound is on, THE Sound_Engine SHALL, within 3 seconds, fade the Drone to silence, lower the wind to 40 percent of its gain, stop the whispers, bells, creaks and heartbeat, fade in a low gentle pad of 3 sine oscillators with a peak gain of at most 0.25 of the Master_Gain, and play the Sound_Cue "calm" once as a soft chime of at most 2 seconds; WHEN the Calm_State turns off, THE Sound_Engine SHALL restore the haunted layers within 2 seconds and fade the pad out.
25. THE Sound_Engine SHALL schedule its Ambient_Events with the audio clock and with the `onended` event of a silent source of 2 seconds, with no `setTimeout`, no `setInterval` and no `requestAnimationFrame`, and SHALL choose the Ambient_Events with a pure function that uses a seeded integer generator, so that the sequence is the same on every run.
26. THE Sound_Engine SHALL route every sound through the Master_Gain and then through a Limiter (a `DynamicsCompressorNode` with a threshold of −16 dB, a ratio of 10, an attack of 0.003 seconds and a release of 0.25 seconds) before the destination, and WHEN `stop()` is called or the Lights-On flag turns on, THE Sound_Engine SHALL stop every oscillator and source, clear the `onended` handlers, disconnect every node and close the `AudioContext`.
27. IF the `resume()` call of the `AudioContext` is rejected or the context stays suspended after the user press, THEN THE Sound_Engine SHALL close the context, THE Sound_Toggle SHALL show "Sound: Off" with `aria-pressed="false"` and THE Graveyard_View SHALL show the text of Criterion 16.

### Requirement 10: Layout

**User Story:** As a user, I want a first screen that fills the window and says what to do, then a slim header and a big graveyard, so that I reach the scene in one click and see it without scrolling through empty space.

#### Acceptance Criteria

1. THE Gate SHALL fill the viewport as Requirement 14.1 says, with its content centred in one column of at most 54rem and the h1 at most 7.5rem; THE Realm page SHALL start with its header and an h1 of at most 3.25rem. (Owner revision 2.)
2. THE Gate SHALL keep the h1 "Ledger Mortis" of Module 0. (Owner revision 2: the tagline and the Lights-On toggle are removed.)
3. THE first viewport of the Gate SHALL show the h1 and the Entrance_Button at the viewport sizes 1366 by 768, 1440 by 900 and 390 by 844 CSS pixels, and THE first viewport of the Realm page SHALL show its h1, the Ghost_Guide and the Sample_Button, so that a stranger reaches the graveyard in two clicks. (Owner revision 2.)
4. THE Graveyard_View SHALL use the full width of the page for the Scene, and the Scene `svg` SHALL have the CSS `width: 100%`, the CSS `height: 60vh`, a `min-height` of 20rem and the attribute `preserveAspectRatio="xMidYMax meet"`.
5. THE Backdrop sky and ground SHALL fill the area of the Scene element outside the view box, so that the Scene shows no empty bands at the sides or the top at any viewport width.
6. THE Graveyard_View SHALL place the panel with the currency select, the Budget_Input, the summary, the live texts and the ghost list below the Scene in one grid with `repeat(auto-fit, minmax(16rem, 1fr))` columns and a gap of at most 1.5rem.
7. THE gap between the Scene and the panel SHALL be at most 1.5rem, and THE panel SHALL set no `min-height`.
8. THE Module 2 text summary, the live texts of Requirement 12.5 of Module 2, the Banish buttons and the Budget_Input SHALL keep their texts, labels and roles.

### Requirement 11: Accessibility and Safety

**User Story:** As a user with any ability or sensitivity, I want the haunted look to stay readable, operable and safe, so that nobody is locked out or harmed by the effects.

#### Acceptance Criteria

1. THE Scene SHALL give every Decoration the attribute `aria-hidden="true"` on the element or on a parent group, so that no Decoration appears in the accessibility tree.
2. THE Scene SHALL keep every Module 2 text equivalent: the Scene `role="img"` with its `aria-label`, the `title` and `desc` elements, the Tombstone labels, the Ghost labels, the text summary and the live texts.
3. THE Scene SHALL contain exactly one `title` and one `desc` element, and no Decoration SHALL contain a `title` or `desc` element.
4. WHILE Reduced_Motion is set, THE style sheets of Module_3 SHALL set `animation: none` for every Animated_Element, so that the Scene is static, THE Scene, the Landing_Backdrop and the Ghost_Guide SHALL render no SMIL `animate`, `animateTransform` or `animateMotion` element (because a style sheet cannot stop SMIL), and THE Graveyard_View SHALL draw no Dissolve_Copy, no fade-in and no Sweep_Ghost.
5. WHILE Reduced_Motion is set, THE Sound_Engine SHALL follow Requirement 9.15.
6. THE Module_3 code SHALL change brightness or opacity of no element faster than 3 times per second and SHALL contain no animation of opacity, brightness or colour with a looping period below 3 seconds, except the one-shot effects of Requirements 6 and 8 that last at least 1 second and fade in one direction, and the one-shot Stage_Transition of Requirement 14.28 that lasts 0.6 seconds and runs once. (Amended by the landing redesign: the bats glide and no longer flap, so no loop below 3 seconds remains.)
7. THE Sound_Toggle, the Banish buttons, the Bring back buttons and every other control SHALL keep the visible focus ring of `tokens.css`, and no Module_3 style SHALL remove an outline.
8. THE Sound_Toggle SHALL be reachable and operable with the keyboard alone, in the tab order after the Lights-On toggle and before the Banish buttons.
9. WHILE the Lights-On flag is on, THE page SHALL show no Scene, no Backdrop, no Landing_Backdrop, no Page_Backdrop, no panel texture, no mist, no animation, no Sound_Toggle and no sound, and the Lights_On_Table, the Ghost_Guide and the Import_Screen SHALL use only `--surface-bg` and `--surface-text`.
10. THE Module_3 code SHALL add no text with a Token_Pair below 4.5:1, and every new text SHALL use `--bone`, `--ghost`, `--ember`, `--blood-text` or `--surface-text` on `--ink`, `--fog` or `--surface-bg` as in Module 2 Requirement 15.6.
11. THE Module_3 code SHALL convey no information by Decoration only, and the fog, the Ghosts and the banished state SHALL stay available as text.

### Requirement 12: Performance and Privacy

**User Story:** As a user and as a maintainer, I want the effects to stay light and private, so that the page runs on a modest laptop and my data never leaves the browser.

#### Acceptance Criteria

1. THE Graveyard_View SHALL draw at most 12 Tombstones, as in Module 2 Requirement 10.2.
2. THE page SHALL contain at most 100 Animated_Elements (the Motion_Budget) while the Stage is "seance" or "exorcism" and at most 72 while the Stage is "summon", counted as the elements with the attribute `data-motion` inside the Graveyard_View and the Ghost_Guide (or inside the Landing_Backdrop and the Ghost_Guide), with this allowance for the Stages "seance" and "exorcism": 12 twinkling stars, 5 Mist_Layers, 1 Ground_Fog, 3 Light_Shafts, 1 moon glow, 1 Lantern_Flicker overlay, 8 roaming wrappers, 8 Echo_Trail wrappers, 8 Ghost bobs, 8 sway wrappers, 8 Socket_Glow pairs, 3 Dissolve_Copies with 6 particles each (21 elements), 1 Sweep_Ghost, 2 Guide_Ghost elements (float and Speech_Glow) and 1 Sample_Button glow; WHILE the Calm_State is on, 12 Fireflies replace the Ghost allowance; and with the cap of Requirement 14.23 for the Stage "summon".
3. THE Scene SHALL contain at most 12 `filter` elements: at most 7 for fog (Requirement 4.20), 1 shared Ghost tatter and glow filter, 1 moon glow filter, and 3 spare for the Backdrop.
4. THE Module_3 code SHALL run every animation through CSS or SMIL, with no `requestAnimationFrame`, no `setInterval` and no `setTimeout` for animation.
5. THE Module_3 code SHALL make no network request, SHALL load no external font, image, audio file or script, SHALL use no `localStorage`, `sessionStorage`, `indexedDB` or cookie, and SHALL NOT store the Sound state.
6. THE Module_3 code SHALL add no package to `package.json`, SHALL NOT modify `eslint.config.js`, and SHALL pass the Linter with zero errors and zero warnings.
7. THE files `tests/network-scan.test.ts` and `tests/graveyard-css.test.ts` SHALL keep passing, so THE Module_3 source files under `src/ui` SHALL NOT contain the forbidden words of the network scan, including the word "fetch" and any URL other than the SVG namespace.
8. THE Module_3 code SHALL keep every money amount as integer minor units with an explicit currency, and SHALL add no floating-point money arithmetic.
9. THE Death_Certificate of Module 2 SHALL stay unchanged and SHALL NOT include any Backdrop, mist, ghost art or sound.
10. THE Module_3 code SHALL contain no real name, no real number and no brand name in any text, comment, label or sound description.
11. THE Module_3 code SHALL contain no emoji character, no icon font, no `img` or `image` element, no `data:` URI and no `url(` reference except a fragment reference of the form `url(#id)` to an element of the same document.
12. THE Module_3 SVG elements that use ids (gradients, filters, masks, clip paths) SHALL build every id from `useId` or a fixed prefix that is unique per component instance, so that several `svg` elements in one page never share an id.

### Requirement 13: Tests and README

**User Story:** As a maintainer, I want every criterion of this module covered by a named test and the README updated, so that regressions show up at once and a judge can run and understand the module.

#### Acceptance Criteria

1. THE Test_Suite SHALL cover every acceptance criterion of this document with at least one test whose title contains the Req_Tag of that criterion.
2. THE Test_Suite SHALL keep every existing test passing without edits: `npm run test`, `npm run lint` and `npm run build` SHALL succeed.
3. THE Test_Suite SHALL contain property-based tests with fast-check and `numRuns` of at least 100 for the Mist_Table (range, integer opacity, monotonic property, clamping of any number input), the Roam_Plan (period range, delay range, determinism, direction), the Tombstone_Shape and the crack and moss choice (membership, determinism, same name in a different letter case gives the same shape), and the star positions (count, bounds, determinism).
4. THE Test_Suite SHALL contain example tests for the Tombstone_Shape of the three CSV sample Ghost names and for the Mist_Table at the Fog_Levels 0, 9, 10, 29, 30, 49, 50, 69, 70 and 100.
5. THE Test_Suite SHALL contain React Testing Library example tests for: the number of `graveyard__mist` groups after a Budget change; `aria-hidden="true"` on every Decoration; the roles and labels of the Scene, Tombstones and Ghosts; the Sound_Toggle text and `aria-pressed`; the absence of the Sound_Toggle in Lights-On mode; the Dissolve_Copy after a Banish and its absence under Reduced_Motion; the Sweep_Ghost playing once per import; and the caps of Requirement 12.2 for the elements with `data-motion`.
6. THE Test_Suite SHALL replace the Sound_Engine with a mock in the component tests and SHALL check the calls `start`, `stop` and `cue("banish")`, `cue("bring-back")` and `cue("crossing")`, and SHALL check that no `AudioContext` is created before the user presses the Sound_Toggle.
7. THE Test_Suite SHALL test the Sound_Engine with a fake `AudioContext` for the gain limits of Requirement 9.11, the cue length limit of Requirement 9.10, the 8-second limit of Requirement 9.12, the closing of the context on `stop()`, and the Reduced_Motion rule of Requirement 9.15.
8. THE Test_Suite SHALL contain a test file under `tests/` whose first line is `// @vitest-environment node` that reads the CSS files and checks: a `prefers-reduced-motion: reduce` block with `animation: none` in every style sheet under `src/ui` that declares `animation` or `@keyframes`; no looping animation period below 3 seconds; no hard-coded colour, no `http` and no `url(` other than `url(#id)` in the Module_3 style sheets; the `height: 60vh` rule of the Scene; the Landing_Hero rules of Requirement 10.1; and that every `var(--…)` name in the Module_3 style sheets is a Base_Token, a Scene_Token or a surface token.
9. THE Test_Suite SHALL contain a test, in a file under `tests/` whose first line is `// @vitest-environment node`, that computes each Scene_Token `color-mix` result from the Base_Token hex values and checks the contrast ratio of `--bone` on the lightest and the darkest stone colour with the Contrast_Module at 4.5:1 or more, and checks that `tokens.css` still holds exactly 7 hex colour literals.
10. THE Test_Suite SHALL contain a test, in a file under `tests/` whose first line is `// @vitest-environment node`, that fails when any file under `src` imports `node:fs` or `node:path`.
11. THE Test_Suite SHALL test the Lights-On default of Requirement 1 by rendering the whole app with `data-theme="lights-on"` preset on the document element and checking that the result is "dark".
12. THE Test_Suite SHALL use no randomness outside fast-check and no real clock, and SHALL replace the Web Audio API with fakes, because jsdom has none.
13. THE README_File SHALL list every file and folder that Module_3 adds, including source files, test files, test kits and the files under `tests/`, in the "Project structure" block, in the format of Module 2 Requirement 19.11: two spaces of indentation per level, a trailing "/" on every folder name and a short description after the name, and SHALL list no path that Module_3 does not create.
14. THE README_File SHALL contain a short section "Atmosphere and sound" that describes the Backdrop, the mist rule (Fog_Level to layer count), the roaming ghosts, the Banish effects, the opt-in Sound toggle with its default Off, the Lights-On and Reduced_Motion behaviour, and that sound is synthesised in the browser with no audio file.
15. THE README_File SHALL document these limits: at most 12 Tombstones, at most 8 roaming Ghosts, at most 100 animated elements in the graveyard and 72 on the landing scene, the Effect_Tier fallback for large scenes, sound needs a browser with the Web Audio API, the Sound state is not saved, and the Scene is static under Reduced_Motion.
16. THE README_File SHALL keep every heading and word that `tests/repo-conformance.test.ts` checks, the existing privacy statement and the Node range line equal to the `engines.node` value of `package.json`.
17. THE Test_Suite SHALL contain property-based tests with fast-check and `numRuns` of at least 100 for the Ghost_Variant, the Ghost_Depth and `ghostScalePercent`, the Effect_Tier and its caps, the extended Mist_Table fields (Ground_Fog opacity, Light_Shaft count and opacity), the Calm_Plan, the landing fence path (`ironFencePath`, `barLean`, `barCount`), the Firefly plan, the Impulse_Response generator and the Ambient_Event schedule.
18. THE Test_Suite SHALL contain example tests for the Ghost_Variant of fixed Ghost_Ids, the Ghost_Depth table, the Mist_Table Ground_Fog and Light_Shaft values at the Fog_Levels 0, 69, 70, 89, 90 and 100, the Effect_Tier at 1, 2 and 3 rows with 4, 5 and 7 roaming Ghosts, and the Calm_Plan at the Fog_Levels 0, 12, 13 and 100.
19. THE Test_Suite SHALL contain React Testing Library example tests for: the Landing_Hero (the Welcome_Badge, the unchanged heading, tagline and toggle, the Tab order, the Hero_Sample_Button and the Paste_Button, the Whisper_Line, the Compact_Header); the Landing_Backdrop (one `aria-hidden` `svg` with no text, counts of Landing_Ghosts, bats, Embers, stars and Tombstones, the `data-motion` cap, absence in Lights-On and in the Compact_Header); the Landing_Details; the Stage_Transition class; the Calm_State (Fireflies, mist leaving layers, the unchanged Soul_Score and guide texts, the restore after Bring back); the follow-up states (Summon_Panel and issue-note classes, Carved_Control classes, Stone_Slab, Aged_Border) for every Guide_State; and the plain Lights-On result of all of them.
20. THE Test_Suite SHALL test the Sound_Engine with a fake `AudioContext` for the recipe numbers of Requirements 9.7 to 9.11 and 9.19 to 9.27: the Master_Gain of at most 0.25, the Limiter parameters, the Impulse_Response length, the gain caps of the Drone, wind, Ambient_Events and Sound_Cues, the dry lengths, the whisper, bell and creak gaps, the heartbeat condition (Fog_Level above 75), the calm fade and the restore, the "calm" Sound_Cue, the `onended` scheduler with a manual `onended` call, the absence of timers, and the rejected `resume()`.
21. THE Test_Suite SHALL contain a test under `tests/` whose first line is `// @vitest-environment node` that computes the worst-case contrast of the hero text pairs of Requirement 14.19 on the Landing_Scrim, the Summon_Panel and issue-note pairs of Requirements 16.2 and 16.4, the text on the Stone_Slab and on the Speech_Glow bubble, each at 4.5:1 or more, and a test that fails when a file under `src/ui` contains an emoji character, an `img` or `image` element, a `data:` URI or a `url(` that is not `url(#id)`.
22. THE README_File SHALL describe the landing scene, the entrance transition, the calm ending and the Halloween follow-up states in its section "Atmosphere and sound", and SHALL list every file and folder that Requirements 14 to 16 add in the "Project structure" block.

### Requirement 14: Landing Page

Rewritten by the landing redesign amendment. The owner prototyped the landing page in a chat session, judged it in the browser, and this requirement records the result so that later tasks keep it.

**User Story:** As a first-time visitor and judge, I want the first screen to be a full-screen haunted night that says what the app does and offers one obvious next step, so that I want to explore and reach the graveyard in one click.

#### Acceptance Criteria

1. THE landing page (the Gate) SHALL fill the viewport (`min-height: 100vh`, then `min-height: 100svh` for browsers that support it) and SHALL contain only the Landing_Backdrop, the eyebrow "Your bank statement, haunted", the h1 "Ledger Mortis", the Entrance_Button and the Sound_Toggle in the top-right corner, followed below the first viewport by the Landing_Details; it SHALL contain none of the workflow (no Import_Screen, no Ghost_Guide, no sample buttons). (Owner revisions 2 and 3.)
2. THE Gate SHALL show no Top_Bar, no Welcome_Badge and no theme control; THE Entrance_Button SHALL be the first stop of the Tab key and the Sound_Toggle the second.
3. THE Entrance_Button SHALL be a `button` with the text "Enter the realm of expenditure", drawn as a crypt-door plaque: a dark stone gradient from `--fog` to `--ink` with a warm `--ember` glow at the bottom, a 2-pixel `--ember` border and a second ring made by `box-shadow` (so the focus outline stays free), carved serif capitals of `--bone` with letter spacing, a minimum height of 64 pixels, an `aria-hidden` bat of `--ember` on each side, a glow that breathes over 4 seconds, and a warmer door with spreading bats on hover and focus; WHEN the user activates it, THE app SHALL open the Realm page (Requirement 17).
4. THE text of the Entrance_Button SHALL reach a contrast ratio of at least 4.5:1 on its warmest stone colour (`--ember` at 30 percent over `--fog`), and every text of the Gate SHALL keep the scrim rule of Criterion 19.
5. THE Gate SHALL contain no element with `role="status"`; the Ghost_Guide lives on the Realm page.
6. THE Gate SHALL cue the gate voice of Requirement 17 when it mounts, and SHALL show the Sound_Toggle "Mute the ghosts" (Requirement 17.11). (Owner revision 3: the voice is longer than 3 seconds, so a stop control is required by WCAG 1.4.2.)
7. THE h1 of the Landing_Hero SHALL use a serif stack of locally installed fonts only (no font file), with the size `clamp(3.25rem, 10vw, 7.5rem)`, and in the dark theme a vertical gradient from `--bone` to a mix of `--bone` and `--ghost` with a `--ghost` glow that breathes over 8 seconds; THE tagline SHALL have a `max-width` of 42rem.
8. THE Realm page SHALL show its own header (Requirement 17.9) instead of a compact form of the Landing_Hero; the Gate always shows the full Landing_Hero. (Owner revision 2: the Compact_Header is removed.)
9. WHILE the Gate shows, THE Landing_Backdrop SHALL be one `div.landing__backdrop` with `aria-hidden="true"`, `position: absolute`, all four insets 0, `contain: strict` and a `z-index` below the hero content, holding a stack of layers; every layer SHALL be one `svg` with `focusable="false"`, the view box 1600 by 900 and `preserveAspectRatio="xMidYMax slice"`, so that all layers line up on every screen shape; and no layer SHALL contain a `text`, `title` or `desc` element. (Owner revision 3: the single `svg` became a stack, for smooth scrolling.)
10. THE Landing_Backdrop SHALL draw these layers from back to front: the sky (a vertical gradient from `--ink` through `--scene-sky-top` to `--scene-sky-bottom`), the 40 stars of `starField(1600, 560)` of which 12 twinkle with their 4 to 9 second periods, 2 moon halo circles (radii 330 and 190, the outer one breathing between opacity 0.65 and 1 over 11 seconds), the moon, 2 cloud bands, 3 bats, the hills, the Bank_Crypt, the far Landing_Ghost, a small dead tree, the iron fence with 2 rails, the mid Landing_Ghost, the ground, the back ground mist, the near Landing_Ghost, the Tombstones, 2 jack-o'-lanterns, the big dead tree with its glowing eyes, the foreground, the 2 front ground mist sheets, the Embers, a vignette and a bottom fade to `--ink`.
11. THE moon SHALL be one disc of radius 105 user units centred at (1300, 190) filled with `--scene-moon`, with a static `feTurbulence` crater texture in `--scene-silhouette` at opacity 0.22 and a shadow circle clipped to the disc by a `clipPath`; THE 2 cloud bands SHALL be turbulence rectangles of `--scene-cloud` that pass the moon with the periods 90 and 70 seconds.
12. THE Bank_Crypt SHALL be one ruined classical bank on the right-hand hill, drawn in `--scene-silhouette`: 3 steps, 6 columns with capitals, a pediment broken by a crack, a coin of `--scene-firefly` on the pediment, and warm light of `--scene-window` between the columns and in an arched door; the light between the columns SHALL flicker between opacity 0.38 and 0.62 over 7 seconds.
13. THE Landing_Backdrop SHALL draw exactly 8 Tombstones in 4 shapes (gothic, cross, round, slab) with scales from 0.44 to 1.3, so that the scene shows stones of very different sizes as a preview of "tombstone size = amount", each with the stone gradient of `--scene-stone-top` and `--scene-stone-bottom`, a shaded right face, and (except the crosses) engraved lines and a crack, plus a patch of `--scene-moss`.
14. THE Landing_Backdrop SHALL draw exactly 3 Landing_Ghosts with `GhostFigure` and the shared `GhostDefs` of the `svg`: a far "spectre" near the Bank_Crypt, a mid "lady" and a near "wraith" that rises from behind the largest Tombstone on the right; they SHALL drift with the periods 19, 23 and 9 seconds, alternate in direction, and sway and pulse with the Requirement 5 figure animations.
15. THE Landing_Backdrop SHALL draw exactly 3 bats as dark silhouettes that glide across the view box with the linear periods 26, 34 and 41 seconds and a bob and tilt of 4 seconds, with no wing flap.
16. THE Landing_Backdrop SHALL draw 2 pairs of glowing eyes (one pair of `--ghost` in a hollow of the big tree, one pair of `--ember` near the ground) that blink once per 7-second cycle and stay closed for less than 6 percent of the cycle.
17. THE iron fence SHALL be built by the pure function `ironFencePath(x0, x1, topY, bottomY)` in `src/ui/landing/fence.ts`: one closed bar with a spearhead per 22 user units, a lean from `barLean(index)` that is an integer from −3 to 3, and every third bar 10 units shorter; the same input SHALL always give the same path, and an empty or reversed span SHALL give an empty path.
18. THE Landing_Backdrop SHALL draw 3 ground mist sheets through `FogSheet` (the recipes of layer 1, layer 3 and the Ground_Fog) with the fill opacities 0.36, 0.30 and 0.24, drifting with the existing `fog-sheet--layer-*` classes and faded at the top by a mask; exactly 10 Embers of `--ember` (radius 1.2 to 2.5) that rise and fade in 9 to 16 seconds, half of them drifting left and half right; and 2 jack-o'-lanterns whose carved faces of `--scene-window` flicker over 5 seconds.
19. THE Landing_Scrim SHALL be the `::before` pseudo-element of the Landing_Hero (not a DOM element) with a radial gradient of `--ink` at 86 percent opacity at the centre, 72 percent at 55 percent of the radius and transparent at the edge, so that `--bone`, `--ember` and `--ghost` text over the scrim on every scene colour behind the text, and `--bone` text over the scrim on the moon, reach a contrast ratio of at least 4.5:1; THE hero text SHALL also carry a dark `text-shadow` in the dark theme.
20. THE Entrance_Button SHALL be the most visible control of the Gate, with the glow of Criterion 3 static under Reduced_Motion.
21. WHILE Reduced_Motion is set, THE landing style sheets SHALL set `animation: none` for every animated selector, THE Landing_Backdrop SHALL draw no bat and no Ember, and every other element SHALL stand still at its start position; THE Landing_Backdrop SHALL contain no SMIL `animate`, `animateTransform` or `animateMotion` element at any time.
22. THE Gate SHALL always draw the Landing_Backdrop and the Landing_Scrim; no theme removes them (Requirement 18).
23. THE landing animations SHALL loop with periods of 3 seconds or more and SHALL change no opacity or brightness more than 3 times per second; every element that animates when motion is allowed SHALL carry the attribute `data-motion`; and THE page SHALL contain at most 72 elements with `data-motion` while the Stage is "summon".
24. WHERE the viewport is narrower than 640 CSS pixels, THE Landing_Backdrop SHALL hide, with a CSS media query, every element with the class `landing__extra`: 1 bat, 2 Tombstones, 1 jack-o'-lantern and 5 Embers.
25. THE landing style sheets and components SHALL take every colour from Base_Tokens, Scene_Tokens and the two surface tokens through classes or `color-mix` of those tokens, SHALL contain no hard-coded colour and no `url(` other than `url(#id)`, and SHALL build every SVG id from `useId`.
26. THE Gate SHALL show the Landing_Details after the Landing_Hero: an h2 "How the séance works" with 3 steps (the numerals I, II and III, the h3 names "Summon", "Séance" and "Exorcism" and one sentence each), an h2 "How to read the graveyard" with 4 items ("Tombstone size", "Ghost", "Fog" and "Soul Score", each with an `aria-hidden` icon and a sentence that states its meaning), and the Privacy_Pledge (an h2 "Your secrets stay buried" and one paragraph); THE Landing_Details SHALL contain no h1, no live region and no control.
27. THE UI and sample sources SHALL name no brand: no hackathon, tool or payment brand appears in any visible text, and a test under `tests/` SHALL fail when a non-test file under `src/ui` or `src/samples` contains one of the brand names it lists.
28. WHEN the Stage changes from "summon" to "seance" or "exorcism", THE Graveyard_View SHALL appear through a wrapper `div.stage-enter` as Requirement 19.12 describes (owner revision 5: 0.9 seconds after a 0.5-second shudder, instead of 0.6 seconds), with CSS and no timer; WHILE Reduced_Motion is set, it SHALL appear at once.
29. THE Landing_Backdrop SHALL keep every `feTurbulence` filter still: every moving part (the outer halo, the clouds, the bats, the ghosts, the ground mist and the candle-lit lights) SHALL sit in a layer of its own whose wrapper is animated by `transform` or `opacity` only and carries `will-change`, the ghosts SHALL draw no torn-edge displacement and no sway on the Gate, the embers SHALL glow by a radial-gradient fill instead of a filter, and the title glow and the Entrance_Button glow SHALL breathe by the `opacity` of a separate element, so that the browser moves and fades the scene on the compositor without repainting it. (Owner revision 3: smooth scrolling.)
30. WHILE the Landing_Hero is out of view, THE Landing_Backdrop SHALL pause every animation (an `IntersectionObserver` adds `landing__backdrop--paused`, which sets `animation-play-state: paused`), and WHEN it comes back into view, THE animations SHALL go on from where they stopped. A scroll of the whole Gate measured in headless Chrome at 1440 by 900 SHALL reach at least 45 frames per second where the earlier single-svg scene reached 5 to 14.
31. THE three steps of the Landing_Details SHALL each be written inside the candle-lit carved mouth of a jack-o'-lantern (an `aria-hidden` svg with 5 lobes, a stem, two carved eyes and a carved mouth filled from `--scene-window` at the edge to `--scene-window` mixed with `--bone` at the centre), with the numeral, the h3 and the sentence in `--ink`, reaching 4.5:1 on every colour of the mouth, including the flickering candle light.
32. THE four legend items SHALL each be written on the thing they explain, in this order: "Tombstone size" engraved on a tombstone with an `aria-hidden` "R.I.P." and a row of three stones from small to large; "Ghost" on a floating ghost sheet with an `aria-hidden` face and a wavy hem (ink text on the shroud); "Fog" on a witch's cauldron with rising fog, bubbles and fire; "Soul Score" in the glass of a lantern with a cold soul flame; each text pair SHALL reach 4.5:1, and the legend SHALL be two by two from 46rem of width and one column below.
33. THE Privacy_Pledge SHALL be written on a coffin lid (a six-sided `clip-path`, wood grain, four nails) with its h2 in capitals and `--bone` text on the wood at 4.5:1 or more. (Owner revision 4: the cards of the Landing_Details are replaced by Halloween vessels.)

### Requirement 15: Calm Ending

**User Story:** As a user, I want the haunted place to calm down when I have banished every ghost, so that the exorcism ends with relief and not with an unchanged scary scene.

#### Acceptance Criteria

1. WHEN the Guide_State becomes "all-banished" while the Lights-On flag is off, THE Graveyard_View SHALL enter the Calm_State and SHALL play the Calm_Transition within 3 seconds, using CSS transitions with a duration of 3 seconds and no timer.
2. THE Calm_Plan SHALL be a pure function in a file under `src/ui/graveyard` that returns, for the calm flag and the Fog_Level, the effective Fog_Level (the Fog_Level when the calm flag is off, and the smaller of the Fog_Level and 12 when it is on), the moon halo radius (120 user units off, 200 on), the moon brightness (100 percent off, 125 percent on) and the number of Fireflies (0 off, 12 on).
3. WHEN the Calm_State turns on, THE Scene SHALL thin the mist to the Mist_Table result of the effective Fog_Level: the Mist_Layers with an index at or above the new layer count SHALL carry `data-calm-leaving="true"`, fade to opacity 0 in 3 seconds and be removed at their `transitionend` event, and the Mist_Layers that stay SHALL change to the new opacity in 3 seconds.
4. WHILE the Calm_State is on, THE Scene SHALL draw the `graveyard__fog` rectangle at an `opacity` of 0.2 set by a CSS rule (so that the Module 2 attributes `fill-opacity` and `data-fog-level` stay unchanged), and SHALL draw no Light_Shaft above the shaft count of the effective Fog_Level.
5. WHEN the Calm_State turns on, THE Scene SHALL brighten the moon to the moon brightness of the Calm_Plan and widen the moon halo to the halo radius of the Calm_Plan, with a CSS transition of 3 seconds.
6. WHILE the Calm_State is on, THE Scene SHALL draw no roaming Ghost, because the Banished_Set holds every Ghost, and the last Dissolve_Copy of Requirement 6 SHALL finish before it leaves.
7. WHILE the Calm_State is on and Reduced_Motion is not set, THE Scene SHALL draw exactly 12 Fireflies as small warm lights (`--scene-firefly`, radius from 1.5 to 3 user units, a soft glow) that rise from the ground by 80 to 200 user units in 9 to 15 seconds with a sway of 10 to 20 units and an opacity between 0.2 and 0.9 with a period of at least 4 seconds, each carrying `data-motion` and `aria-hidden="true"`, placed by a pure Firefly plan function with the index as the only input.
8. WHEN the Calm_State turns on and sound is on, THE Graveyard_View SHALL call `setCalm(true)` and `cue("calm")` once on the Sound_Engine, and WHEN the Calm_State turns off and sound is on, THE Graveyard_View SHALL call `setCalm(false)`.
9. WHILE the Calm_State is on, THE Graveyard_View SHALL keep the Soul_Score, the Savings_Total, the summary text, the live texts and the line of the Ghost_Guide as the text equivalent of the scene, with the same texts as before, and SHALL add no new visible text.
10. WHEN the user brings back a Ghost while the Calm_State is on, THE Graveyard_View SHALL leave the Calm_State, THE Scene SHALL restore the mist, the moon, the roaming Ghost and the fog rectangle with the same CSS transitions of 3 seconds, SHALL remove the Fireflies at once, and SHALL NOT play the Sweep_Ghost again.
11. WHILE Reduced_Motion is set, THE Scene SHALL show the Calm_State at once without a transition: the thin mist, the brighter moon, the wider halo and 12 Fireflies drawn as static dots at their plan start positions, and SHALL play no Calm_Transition.
12. WHILE the Lights-On flag is on, THE page SHALL show the Lights_On_Table and the plain guide as in Module 2, with no calm scene, no Firefly and no sound.
13. IF the Guide_State is "graveyard-ready" (no Ghost exists for the selected currency), THEN THE Graveyard_View SHALL NOT enter the Calm_State.
14. THE Calm_State SHALL be derived in the view from the Guide_State, so that the reducer, `src/ui/state/app-state.ts` and the analysis code stay unchanged and the Banished_Set, the Savings_Total and the Soul_Score keep their Module 2 values.

### Requirement 16: Halloween Follow-Up States

**User Story:** As a user, I want every screen after the landing to keep the Halloween look, so that the world feels the same from the first paste to the Death Certificate.

#### Acceptance Criteria

1. WHILE the Stage is "seance" or "exorcism" and the Lights-On flag is off, THE page SHALL draw one Page_Backdrop: a fixed full-viewport `div` with `aria-hidden="true"`, a vertical gradient from `--ink` to `--fog`, a vignette and one Film_Grain tile, with no Animated_Element.
2. WHILE the Lights-On flag is off, THE Import_Screen SHALL sit in the Summon_Panel: while the Stage is "summon", a centred column of at most 46rem with a 2-pixel border of `--ghost` at 40 percent, a rounded corner of 1rem, a soft `--ghost` glow, and a background gradient from `--fog` to `--ink`; inside it the h2 in the serif stack, the Ghost_Guide in a `--ghost` outline, the Sample_Button as the most visible control (`--ink` on `--ember` with a breathing `--ember` glow of 5 seconds, static under Reduced_Motion), the SMS sample button as a quiet pill (`--bone` on dark with a `--ghost` border), the divider "or paste your own", the label, a monospace textarea of `--bone` on `--ink` with a fictional CSV placeholder of at least 4.5:1, the hint "A bank CSV with Date, Description and Amount columns, or mobile-money SMS messages, one per line. It never leaves this page." linked by `aria-describedby`, the format feedback in `--ghost`, and the button "Summon" as `--ink` on `--ghost`. (Amended by the landing redesign: this replaces the parchment Stone_Panel for the Import_Screen.)
3. WHILE the Lights-On flag is off, the Banish and Bring back buttons, the Sound_Toggle and the Download button SHALL carry the class of a Carved_Control, which adds an inset `box-shadow`, a `text-shadow` and a weathered `background-image` gradient without changing their inline colour pair, the minimum height of 44 pixels or the global `:focus-visible` ring; THE Import_Screen buttons follow Criterion 2 and the Lights-On toggle follows Requirement 14.
4. WHILE the Lights-On flag is off, THE issues list ("Lines I could not read") SHALL show its heading in `--ember` and each item as a note with `--bone` text on `--fog`, a left border of 4 pixels of `--ember` and the excerpt in a monospace `code` element of `--ghost`; in Lights-On mode the notes keep the left border in `--surface-text`.
5. WHILE the Lights-On flag is off, THE panel of the Graveyard_View (currency select, Budget_Input, summary, live texts and ghost list) SHALL sit on a Stone_Slab: a worn stone plaque with the stone gradient of Requirement 3, 4 iron rivets drawn as `aria-hidden` SVG circles, engraved headings (a `text-shadow` of 1 pixel) and `--bone` text on a colour with at most 20 percent `--bone`.
6. WHILE the Lights-On flag is off, THE on-screen Death_Certificate SHALL keep its Module 2 design, texts and download button and SHALL gain an Aged_Border: an `aria-hidden` SVG frame with a torn paper edge (an `feTurbulence` that drives an `feDisplacementMap` with a scale from 4 to 6), corner stains of at most 10 percent `--ember` and no animation, while the exported PNG of Module 2 stays unchanged.
7. THE Module_3 follow-up styles SHALL use only Base_Tokens, Scene_Tokens and the two surface tokens, SHALL put text only in the pairs `--bone`, `--ghost`, `--ember`, `--blood-text` or `--surface-text` on `--ink`, `--fog`, `--scene-parchment`, `--scene-slab`, `--scene-note` or `--surface-bg`, and every such pair SHALL reach 4.5:1 in the contrast test.
8. THE Summon_Panel look (while the Stage is "summon"), the issue notes, the Carved_Controls, the Stone_Slab and the Aged_Border SHALL appear in every combination of Stage and Guide_State: "summon" with empty text, "summon" with pasted text, "import-error", "graveyard-ready", "ghosts-found", "banished" and "all-banished".
9. THE follow-up states SHALL contain no Animated_Element of their own besides the Sample_Button glow of Requirement 16.2, the Guide_Ghost of Requirement 7 and the Scene.
10. WHILE the Lights-On flag is on, THE page SHALL draw no Page_Backdrop, no panel glow, no rivet and no Aged_Border, the buttons SHALL show the plain Module 2 look, and the Import_Screen, the issues list, the Lights_On_Table and the Death_Certificate SHALL use only `--surface-bg` and `--surface-text`.
11. WHILE Reduced_Motion is set, THE Sample_Button glow SHALL be static and no Import_Screen button SHALL run a transition. (Amended by the landing redesign: the Stone_Panel candle is gone.)
12. THE Module_3 edits of `GraveyardView.tsx`, `DeathCertificate.tsx` and `GhostGuide.tsx` SHALL be additive (class names, wrapper elements and one CSS variable with a default value); `ImportScreen.tsx` SHALL move its colours and layout into `ImportScreen.css` (class names on every element, base rules in the surface pair) and SHALL keep every Module 2 text, role, label, the inline `minHeight` of its buttons (64 pixels for the Sample_Button, 44 for the others) and every existing test unchanged.

### Requirement 17: Two Pages and the Ghost Voices

Added by owner revision 2 of the landing redesign and rewritten by owner revision 3: the owner asked for a deeper, longer and creepier voice, made from two recordings the owner chose, on both pages.

**User Story:** As a first-time visitor and judge, I want a landing page that scares me with a laugh and offers one way in, and a separate realm whose ghosts laugh too, so that the first impression is pure atmosphere and the next step is obvious.

#### Acceptance Criteria

1. WHEN the Gate mounts, THE app SHALL cue the gate voice, and WHEN the browser lets sound start without a gesture, THE voice SHALL start at once.
2. WHILE the browser keeps the audio context suspended (the autoplay policy), THE app SHALL call `resume()` and SHALL start the latest waiting cue at the first `pointerdown`, `keydown`, `touchend` or `click` on the window, and SHALL then remove those listeners; a cue asked for while another waits SHALL replace it.
3. THE app SHALL create one audio context for the whole visit, on the first cue, and SHALL decode each recording once.
4. WHERE the browser has no Web Audio API, THE app SHALL stay silent with no error and SHALL ask for a context only once.
5. THE voices SHALL be the only sounds that play without the user turning sound on; every other sound of Module 3 stays opt-in (Requirement 9).
6. THE voices SHALL be built from the two bundled recordings (`gate-laugh.mp3`, 8.12 seconds, and `realm-laugh.mp3`, 2.70 seconds) by the pure recipes of `src/ui/audio/voice-recipes.ts`: every layer SHALL play slower than recorded, with the pitch following the speed, so that every layer is at least 3 semitones deeper; the gate voice SHALL layer the long laugh at rate 0.78 (about 4 semitones down), a demon copy at rate 0.6 (about 9 semitones down) and the short laugh answering from the left at 6.8 seconds, and SHALL sound for more than 8.4 seconds (3 times the old synthesised laugh); the enter voice SHALL be the short laugh at rates 0.8 and 0.64; the reveal voice SHALL be the long laugh at rate 0.66 with the short laugh at rate 0.58 close behind; so that both recordings are used on both pages.
7. THE voice engine (`src/ui/audio/voice-engine.ts`) SHALL send every voice through a low-shelf boost below 220 Hz, an echo and a reverb from seeded noise, and (for the gate and reveal voices) a drone of two detuned sine tones at 55 and 55.7 Hz, into a bus gain of at most 0.8 and a limiter, which, with a silent keeper source, SHALL be the only nodes connected to the speakers; every voice SHALL fade out and stop at its cut-off of at most 12 seconds.
8. THE app SHALL have two pages chosen by the location hash: the Gate for every hash other than "#/realm", and the Realm page for "#/realm"; THE Entrance_Button SHALL set the hash to "#/realm", so that the Back button returns to the Gate and a shared "#/realm" link opens the Realm page; WHEN the Realm page opens, THE app SHALL scroll to the top, move the focus to its h1 "The Realm of Expenditure" and cue the enter voice.
9. THE Realm page SHALL show a header with the button "Return to the gate", the Sound_Toggle and the name "Ledger Mortis", then the h1, the Import_Screen in the Summon_Panel while the Stage is "summon", and the Graveyard_View and the Death_Certificate as in Module 2; WHEN the Stage leaves "summon", THE Realm page SHALL cue the reveal voice; WHEN the user activates "Return to the gate", THE app SHALL show the Gate, and THE App_State SHALL survive the trip.
10. WHEN the same cue is asked for again within 1.5 seconds while sound runs, THE app SHALL ignore it, and WHEN a different cue starts, THE current voice SHALL fade out in 0.3 seconds, so that voices never pile up.
11. THE Sound_Toggle SHALL be a `button` with the fixed text "Mute the ghosts" (visually hidden below 640 CSS pixels, next to an `aria-hidden` speaker icon) and `aria-pressed` for the mute state, on both pages; WHEN it is pressed, THE current voice SHALL fade out in 0.2 seconds and no new cue SHALL play until it is released; THE mute state SHALL be shared by both pages for the visit and SHALL NOT be stored.
12. WHEN the recordings cannot be decoded, THE app SHALL play the synthesised laugh of `src/ui/audio/ghost-laugh.ts` instead (6 falling "ha" syllables and a trailing one, within 2.8 seconds, master gain at most 0.25).
13. THE recordings SHALL be bundled with the app as inline data in lazily loaded chunks (so that no audio request leaves the page), SHALL be listed with their source, author, Pixabay id, licence and the changes made in `src/assets/audio/LICENSE-AUDIO.md` and in the README "Disclosures", and SHALL be excluded from the MIT license.

### Requirement 18: One Dark Theme (Lights-On Mode Removed)

Added by owner revision 2. The owner removed Lights-On mode because it hid the designed scene.

#### Acceptance Criteria

1. THE app SHALL have no Lights-On toggle, no Lights-On flag in the App_State, no `toggle-lights-on` action, no `data-theme` attribute, no Lights_On_Table, no `theme.ts` and no Lights-On block in `tokens.css`, and THE style sheets SHALL contain no rule that depends on a theme.
2. THE Graveyard_View SHALL keep its text equivalents for assistive technology: the Scene `role="img"` with its label, title and description, the text summary, the live texts and the ghost list with the Banish and Bring back buttons.
3. WHEN more than 12 Tombstones exist, THE Graveyard_View SHALL say "and N smaller tombstones not drawn".
4. THE following criteria no longer apply because they describe Lights-On mode: in this document 1.2 to 1.8, 11.9, 13.11, 15.12 and 16.10, and the Lights-On parts of 2.1, 7.1, 7.6, 7.8, 8.5, 9.1, 9.13, 9.26, 11.8, 13.5, 13.14, 13.19, 15.1, 15.7, 16.1 to 16.6 and 16.8; in Module 2, Requirement 13 and the Lights-On parts of 8.2, 8.15, 8.16, 10.1, 10.2, 15.3, 15.6, 15.8, 18.6 and 19.8; in Module 0, 9.4, 9.5, 9.8 and 10.3. Those documents carry a matching amendment note.
### Requirement 19: The Séance Room

Added by owner revision 5. The owner found the realm page "like a normal contact form" and asked for a first sight that scares before anything is pasted. Chosen design: the séance table with a talking board in front, with watching eyes borrowed from the mausoleum idea.

**User Story:** As a judge who has just pressed "Enter the realm of expenditure", I want to walk through a gate into a candle-lit séance where a talking board speaks to me, so that I am scared first and still know at once what to give it.

#### Acceptance Criteria

1. WHILE the Stage is "summon", THE Realm page SHALL show the Séance_Table (`src/ui/realm/SeanceTable.tsx`) in place of the Import_Screen, and WHILE the Stage is "seance" or "exorcism", it SHALL show the Import_Screen summary ("Your import", "Start over", the issues) above the Graveyard_View.
2. WHEN the Realm page mounts and Reduced_Motion is not set, THE Gate_Entrance SHALL play once over the page: a padlock on a chain drops (0 to 0.6 seconds), two iron gates with spear-topped bars and wrought scrolls swing open into darkness (0.5 to 1.75 seconds), a match flares (1.6 to 2.5 seconds) and the darkness lifts (2.1 to 3.1 seconds); it SHALL be `aria-hidden`, take no pointer events, hold no focusable element, and be removed at the `animationend` of the darkness with no timer.
3. THE Spirit_Board SHALL be drawn like a classic talking board in a 1600 by 1000 view box (pure layout in `src/ui/realm/spirit-board.ts`): A to M on an upper arc and N to Z on a lower arc, evenly spaced across the width and turned along the curve, the digits 1 to 0 in a row, YES beside a sun with a face, NO beside a crescent moon, GOODBYE at the bottom, a double frame, wood grain, burned edges and a faded bloody handprint; the drawing and the planchette SHALL be `aria-hidden`.
4. WHEN the Spirit_Board appears and Reduced_Motion is not set, THE planchette SHALL wait 3.2 seconds (until the gate has opened), then slide by itself to the letters of "FEED ME YOUR RECEIPTS" one by one (0.46 seconds per move, 0.26 seconds per letter, a rest at the centre between words), leaning in the direction it travels, and finally turn round to point its tip at the visitor; each letter SHALL burn into the top of the board when the planchette reaches it; the path SHALL come from the pure `spellPlan(message)` and be played by the Web Animations API on `transform` only; one visually hidden sentence SHALL say "The spirit board spells: feed me your receipts."
5. WHILE the visitor writes in the ledger, THE planchette SHALL break off the spelling, show the whole message at once, and slide (with a lean and a small overshoot, in 1.1 seconds) to YES when `detectFormat` reads the text as CSV or Mobile-money SMS, to NO when it cannot read it, and back to the centre when the ledger is empty; THE board SHALL carry `data-answer` with "listening", "yes" or "no", and the YES or NO under the lens SHALL glow; the text "Detected format: …" stays the text equivalent.
6. THE Séance_Room (`src/ui/realm/RealmRoom.tsx`) SHALL be one `aria-hidden` element fixed to the viewport behind the page, made of layers that share one 1600 by 900 view box (`xMidYMid slice`), with `contain: strict`, so that the page scrolls over it.
7. THE Séance_Room SHALL draw a floor of old boards (seams, grain, a dark stain, scratched tally marks), a chalk summoning circle with a five-pointed star and 28 runes that breathes over 9 seconds, five candles on the points of the star whose flames light one after another from 2.1 seconds and then flicker by scale (never by brightness) with warm light pools that breathe, cobwebs in the four corners, two drifting fog sheets and a dark vignette; every drawing helper SHALL be pure (`room-art.ts`).
8. THE Séance_Room SHALL hide four pairs of glowing eyes (ember and ghost) in the dark corners that open one by one at 4, 8, 12 and 16 seconds and then blink now and then; WHILE Reduced_Motion is not set, their pupils SHALL turn towards the pointer on every pointer move (the pure `lookOffset` keeps each pupil inside its eye), with no animation loop.
9. THE Séance_Table SHALL keep every Module 2 name, label and role in this order: the Ghost_Guide (the one `role="status"`) in a glowing whisper, the board, the brass plaque "Try with haunted sample data (CSV)" (64 pixels, glowing), the brass plaque "Try with haunted sample data (Mobile-money SMS)" (44 pixels), the open ledger (left page: the label "Paste your transactions here", the hint, a line that explains YES and NO, the polite format feedback; right page: the ruled textarea with a fictional placeholder), the red wax seal "Summon", and the issues on a torn paper scrap ("Lines I could not read").
10. THE Séance_Table and the room SHALL keep every text pair readable: `--ink` on the ledger pages (centre and edge) and on the brass and the scrap at 4.5:1, the placeholder at 4.5:1 on the darkest page edge, `--bone` on the seal as large text at 3:1, and `--bone` title and lede at 4.5:1 on the floor; `tests/realm-contrast.test.ts` computes each pair from the tokens.
11. WHILE Reduced_Motion is set, THE Gate_Entrance SHALL not be drawn, the planchette SHALL rest at the centre with the whole message shown, the eyes SHALL not follow the pointer, and every style sheet of the room SHALL set `animation: none` for every animated selector.
12. WHEN the Stage leaves "summon", THE Séance_Room SHALL be possessed once (the room shudders for 1.1 seconds, the flames bow in a gust, the chalk circle surges), and THE Graveyard_View SHALL rise (opacity and a lift of 24 pixels) in 0.9 seconds after a delay of 0.5 seconds; the reveal voice plays at the same time.
13. THE enter voice SHALL begin with a synthesised iron-gate creak at 0.45 seconds (stick-slip clicks whose rate swells from 30 to about 95 per second and back, ringing at 1150 and 2380 Hz, through a band-pass at 1300 Hz, 1.6 seconds, from the pure `creakSamples`), in time with the gates, and the short evil laugh SHALL follow out of the dark at 1.9 seconds.
## Open issues

The items below are conflicts between this brief and an existing requirement, test or steering rule. Each one has a proposed resolution that this document already follows, and the owner confirms or changes it.

1. **Decoration without data meaning.** `design-language.md` and `product.md` say that every spooky element must carry data or function. The moon, stars, trees, fence, vignette, flicker and the sweep carry no data. The section "Atmosphere (Module 3)" in `graveyard.md` asks for exactly this scene. Proposal followed here: the Atmosphere section wins for the Backdrop and mood. Mist (Fog_Level), ghosts (recurring charges), tombstones (spending), the Guide_Ghost and sound (function) keep their meaning.
2. **Ghosts "near their tombstone" and "only vertical movement".** Module 2 Requirements 10.8 and 10.16 say Ghosts float near the Tombstone and animate only by a small vertical movement. Requirement 5 here adds a roam across the Scene and supersedes both. The bob stays unchanged in `GraveyardView.css`, and the roam lives in new style sheets, because `tests/graveyard-css.test.ts` forbids `translateX`, `rotate` and `scale(` in `GraveyardView.css` and allows only a fixed list of colour variables there. Module 2 Requirements 10.8 and 10.16 need a note that Module 3 amends them.
3. **Fog layer opacity.** Module 2 Requirement 10.10 and its tests need the `graveyard__fog` rectangle with opacity 0 at Fog_Level 0 and at least 0.6 at Fog_Level 100. A bone-coloured sheet at 0.7 would wash out the scene. Proposal: keep the rectangle and its attributes and recolour it with `--scene-mist` from the new style sheet. The "almost gone at 0" look comes from the separate Mist_Layers (one layer at 0.04). The owner may instead lower the maximum, which needs a change of Module 2 Requirement 10.10 and its tests.
4. **Exactly seven hex literals in `tokens.css`.** `tests/repo-conformance.test.ts` fixes the number at 7, and `tests/contrast-tokens.test.ts` reads only hex values. The Scene_Tokens are therefore `color-mix` expressions with no new hex literal, no text uses them except the stone gradient, and a new test computes the stone contrast (Requirement 13.9). Browsers without `color-mix` support are not covered.
5. **Immediate removal of a banished Ghost.** Existing tests assert that the Ghost group disappears at once after Banish. A 1-second dissolve therefore runs on a separate decorative copy (Requirement 6), and the real Ghost is removed at once. jsdom never fires `animationend`, so copies stay in tests until the cap of 3 removes them. A Ghost banished in the middle of a roam dissolves at its home position, not at its current position.
6. **Scene height of 60 percent of the viewport.** The view box keeps the Module 2 layout (720 wide, 220 per row). With 3 rows and a wide window, `meet` scaling makes the stones smaller than in Module 2, and the Backdrop fills the empty sides. Cropping (`slice`) would hide tombstones, so it is not used.
7. **Sound button label.** The brief asks for the visible text "Sound: Off" or "Sound: On" and `aria-pressed`. A label that changes together with `aria-pressed` is announced twice by some screen readers. The brief is followed. A fixed label "Sound" with `aria-pressed` and a visible state text would be cleaner.
8. **Lights-On on fresh load.** The audit found no path in the current code that starts in Lights-On: `LandingScreen` starts with local state "dark", the reducer starts with the flag off, and `AppStateProvider` sets "dark". The weakness is two sources of truth (the `LandingScreen` state and the reducer flag, joined by a click listener in `GraveyardApp`). Requirement 1 adds tests and the mount-time reset but does not merge the two states. If the owner saw Lights-On on a fresh load, the cause needs a reproduction (for example a stale tab after hot reload).
9. **README state.** The README in this checkout still says that the graveyard does not exist and lists `src/ui/graveyard` as empty. Module 2 may be on the branch `module/2-graveyard`. Requirement 13.13 lists only Module 3 files, and `tests/repo-conformance.test.ts` needs every listed path to exist, so Module 3 must be built on top of the merged Module 2.
10. **Reduced-motion rule of `tokens.css`.** The global rule sets very short durations with `!important` and does not remove animations. Module 3 style sheets set `animation: none` explicitly (Requirement 11.4), and `tokens.css` stays as it is except for the Scene_Tokens.
11. **Scope.** Module 3 changes `src/ui/LandingScreen.css` and `src/ui/guide/GhostGuide.tsx` (Module 0 and Module 2 files in `src/ui`) and adds Scene_Tokens to `src/styles/tokens.css`. This is inside the scope boundary above but outside the scope of Modules 0 and 2.
12. **Compact hero versus full-viewport landing backdrop.** Resolved by the landing redesign: the owner chose a full-screen hero with the scene inside it (Requirements 10.1 and 14.1). The Hero_Sample_Button replaces the need to see the Import_Screen without scrolling (Requirement 10.3).
13. **Out-of-scope list named a lit-window visual and a haunted-house view.** The Introduction listed both as out of scope. The Bank_Crypt with lit columns in Requirement 14 is decoration with no data meaning. Resolution followed: the out-of-scope text now names only a lit-window visual that encodes days under budget (steering "lit window = day under budget") and a haunted-house view as an app screen.
14. **Decoration without data meaning (landing, bats, embers, fireflies, panel textures).** Same conflict as Open issue 1 with `design-language.md` and `product.md`. Resolution followed: the "Atmosphere (Module 3)" section of `graveyard.md` and the owner brief govern. Meaning stays where it exists: Fireflies and the thin mist show the calm state, the guide ghost and the sound have a function, and the call-to-action glow marks the main control.
15. **No looping animation below 3 seconds versus the bat wing flap.** Requirements 8.3 and 11.6 forbade any loop below 3 seconds. A bat needs a flap. Resolution followed: the rule now covers opacity, brightness and colour, and the only shorter loop is a transform loop of 0.7 seconds on a dark silhouette (1.4 per second, below 3 per second, no brightness change), listed by name.
16. **Master_Gain 0.2 versus 0.25 and the `url(` ban.** Requirement 9.11 said 0.2, and the owner brief says about 0.25 with a Limiter; the cap is now 0.25. Requirement 13.8 banned every `url(`, but filters, gradients and masks need `url(#id)`; only fragment references are allowed now (Requirement 12.11).
17. **Filter and motion caps.** Requirement 12.3 allowed 3 `filter` elements and Requirement 12.2 allowed 80 Animated_Elements. Real fog (one filter per Fog_Sheet), the Ghost tatter filter and the Echo_Trails need more. The caps are now 12 filters in the Scene, 14 in the Landing_Backdrop, 100 Animated_Elements in the graveyard stages and 72 in the "summon" stage, with the Effect_Tier fallback of Requirement 4.17. The old ceiling of 80 in the design text did not add up (the old allowance summed to 63); the new allowance sums to 88 and 69.
18. **Module 2 Import_Screen colours.** Module 2 Requirement 13.9 lets the Import_Screen use only the surface pair. Requirement 16.2 gives the Summon_Panel Base_Token colours in the dark theme. Resolution followed (landing redesign): see Open issue 25; the inline colours of the section move into `ImportScreen.css`, whose base rules are the surface pair, and Lights-On uses those base rules.
19. **The landing scene is silent.** The Sound_Toggle lives in the Graveyard_View (Requirement 9.1), so a judge who sees only the landing page hears nothing. Not changed here; the owner may ask for a Sound_Toggle on the landing scene (it would need the same opt-in, off by default).
20. **Landing and the single page.** The app is one page. When the Stage leaves "summon", the Landing_Hero becomes the Compact_Header, the page scrolls to the top and the Graveyard_View fades in (Requirement 14.28), so the change of Stage reads as a change of screen.
21. **SMIL cannot be stopped by CSS.** `animation: none` does not stop SMIL `animate` elements, so Requirement 11.4 now requires that no SMIL element is rendered under Reduced_Motion (the components read `matchMedia`).
22. **The on-screen Death_Certificate versus the exported PNG.** The Aged_Border (Requirement 16.6) is screen decoration only. The PNG export keeps the Module 2 procedure and the privacy rule (no exact amounts or descriptions), as Requirement 12.9 says.

23. **Two sample buttons with almost the same name.** The Hero_Sample_Button "Try with haunted sample data" and the Sample_Button "Try with haunted sample data (CSV)" both load the CSV sample. `graveyard.md` asks for a big "Try with haunted sample data" button on the first screen, and the Module 2 tests need the exact Sample_Button name in the Import_Screen. Resolution followed: both exist; the names differ, so every Module 2 query by exact name still finds one button.
24. **Brand names.** The owner first asked for the hackathon name on the landing page, then chose the steering rule (no brand names in the app). Resolution followed: the Welcome_Badge reads "Open after dark", the Landing_Details end with the Privacy_Pledge, and `tests/no-brand-names.test.ts` guards the rule (Requirement 14.27). The hackathon and the tool are named only in the README, the Devpost page and the video.
25. **Module 2 colour pair of the Import_Screen.** Module 2 Requirement 13.9 lets the Import_Screen use only the surface pair. Requirement 16.2 now styles the Summon_Panel with Base_Tokens in the dark theme. Resolution followed: the base rules of `ImportScreen.css` use only the surface pair (the Lights-On look), the dark look is added under `:root:not([data-theme='lights-on'])`, and every new text pair is in `tests/landing-contrast.test.ts`.
26. **Decoration that previews data.** The Tombstones of the landing scene have very different sizes but encode no amount. They are decoration under the "Atmosphere (Module 3)" section of `graveyard.md`; the legend "How to read the graveyard" (Requirement 14.26) states the real meaning in text.
## Amendment log

Criteria edited in place by the atmosphere amendment (all other criteria of Requirements 1 to 13 are unchanged): 2.1 (layer order with Ground_Fog, far and near ghosts), 4.1 (Mist_Table fields), 4.7 (layer count and the leaving layers), 4.8 and 4.9 (Fog_Sheets and filters instead of ellipses and one blur), 4.10 (unchanged periods, now on Fog_Sheets), 5.2 and 5.3 (film ghost and Socket_Glow), 5.6 and 5.7 (travel fraction by depth), 5.10 (no echo or sway beyond 8), 7.1 and 7.5 (96 by 96 film ghost, sockets), 8.3 (loop rule scope), 9.3, 9.7 to 9.11, 9.15 and 9.17 (film sound, Master_Gain 0.25, Limiter, `setFogLevel` and `setCalm`), 10.1 (backdrop is a separate layer), 11.4, 11.6 and 11.9 (SMIL, one-shots, new backdrops), 12.2 and 12.3 (caps), 13.5, 13.8 and 13.15 (tests and limits). Glossary entries edited: Decoration, Motion_Budget, Sound_Cue.

New criteria: 4.13 to 4.20, 5.13 to 5.21, 7.8, 9.19 to 9.27, 12.11 and 12.12, 13.17 to 13.22. New requirements: 14 (Landing atmosphere), 15 (Calm ending) and 16 (Halloween follow-up states).

Landing redesign amendment (prototype, then spec): Requirement 14 is rewritten (Landing page, 28 criteria, replacing the planned chapel, 5 ghosts, 4 flapping bats, dust motes, film grain and fixed backdrop); 10.1 and 10.3 (full-screen hero, Compact_Header, one-click path); 8.3 and 11.6 (no wing flap, no loop below 3 seconds); 12.2 (summon cap now in 14.23); 13.8, 13.17, 13.19 and 13.21 (tests for the new landing, the fence path and the Summon_Panel pairs); 16.2, 16.3, 16.4, 16.9 and 16.12 (the Summon_Panel replaces the Stone_Panel for the Import_Screen, and the Import_Screen styling moves into a style sheet). Glossary entries added: Top_Bar, Welcome_Badge, Hero_Sample_Button, Paste_Button, Whisper_Line, Promise_List, Compact_Header, Bank_Crypt, Landing_Details, Privacy_Pledge, Summon_Panel; entries edited: Landing_Hero, Landing_Backdrop, Landing_Scrim, Ember, Sample_Button, Stage_Transition. Open issues 12 and 20 are updated and 23 to 26 are new. Property 18 of the design now covers the fence path.

Owner revision 2 of the landing redesign: the Gate keeps only the scene, the eyebrow, the h1 and the Entrance_Button (Requirement 14.1 to 14.6, 14.8, 14.20, 14.22, 14.26 and 14.28 rewritten; 10.1 to 10.3 rewritten); the workflow moves to the Realm page and the Gate plays the Landing_Laugh (new Requirement 17); Lights-On mode is removed everywhere (new Requirement 18, Requirement 1 superseded). The Top_Bar, Welcome_Badge, Hero_Sample_Button, Paste_Button, Whisper_Line, Promise_List and Compact_Header of the first revision no longer exist. Steering: `graveyard.md` and `design-language.md` now describe two pages, one dark theme and the landing laugh as the only default sound.

Owner revision 3: the voices are deeper, longer and creepier and come from two bundled Pixabay recordings, on both pages, with a "Mute the ghosts" control (Requirement 17 rewritten; 14.1, 14.2, 14.6 and 14.9 edited); the landing scene is a stack of composited layers and pauses off screen, for smooth scrolling (new 14.29 and 14.30). This amends Requirement 12.5 ("no audio file"): the two recordings are bundled as inline data and disclosed.

Owner revision 4: the Landing_Details render inside Halloween vessels instead of cards (new 14.31 to 14.33): jack-o'-lanterns for the steps, a tombstone, a ghost, a cauldron and a lantern for the legend, a coffin lid for the pledge.

Owner revision 5: the Realm page becomes the séance room (new Requirement 19): the gate entrance, the spirit board that spells to the visitor and answers YES or NO, the ledger, the brass plaques and the wax seal, watching eyes that follow the pointer, the possession when the spirits answer, and the gate creak. Criterion 14.28 now points to 19.12; Requirement 16.2 (the Summon_Panel) now applies to the Import_Screen only where Module 2 tests render it directly.
