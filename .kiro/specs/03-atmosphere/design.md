# Design Document

## Overview

Module 3 keeps every Module 2 behaviour (reducer, analysis, text equivalents, roles) unchanged and
adds four kinds of decoration plus one small state fix: a moonlit Backdrop and textured Tombstones
behind the existing SVG content, layered mist driven by the existing `fogOpacity`/`fogLevel`
pipeline, roaming Ghosts with Banish/Bring-back effects, and an opt-in synthesised Sound_Engine. It
also reworks the Landing_Hero (a full-screen hero since the landing redesign amendment), enlarges the Guide_Ghost, adds a one-time screen-mood sweep,
and closes the "Lights-On on fresh load" gap named in Requirement 1.

All new code is pure helpers (`src/ui/graveyard/*.ts`, no React/DOM) plus thin React components that
read those helpers and CSS/SMIL animations. No new npm dependency. No requirement, test or steering
rule is changed silently: every conflict is in "Open issues" with the decision this design follows.

**Amendment (Requirements 14 to 16 and the strengthened 4, 5, 7 and 9).** The same pure-helper plus
thin-component pattern now covers six more areas: real turbulence fog (Fog_Sheets, Ground_Fog, Light_Shafts
and an Effect_Tier fallback), film-style ghosts (three variants, depth parallax, echo trails, tattered
shrouds), film-style sound (drone, wind, reverb, whispers, wails, heartbeat, bell, calm pad, a Limiter),
a full-viewport Landing_Backdrop with an entrance transition, a calm ending, and Halloween follow-up
panels. All art is inline SVG and CSS (gradients, `feTurbulence`, `feColorMatrix`, `feDisplacementMap`,
`feGaussianBlur`, masks, SMIL or CSS animation). No image file, no font, no script, no dependency, no
network, no storage. Shared drawing code lives in a new folder `src/ui/atmosphere` that the Scene, the
Landing_Backdrop and the Guide_Ghost all import, so that a ghost looks the same everywhere.

**Landing redesign amendment (prototype, then spec).** The owner rejected the planned compact hero, prototyped a
full-screen landing page and a restyled Summon panel in a chat session, judged them in the browser and asked for
this design to describe them. The landing sections below (file layout, `fence.ts`, the landing recipes,
"Landing composition", Property 18, the follow-up table, D7 and the error and traceability rows) now describe
the built page. The planned `landing-plan.ts`, `LandingSky`, `LandingSilhouettes`, `LandingCreatures`,
`LandingScrim` and `StageTransition` files are not created.
**Owner revision 2.** The Gate (landing page) keeps only the scene, the eyebrow, the h1 and the Entrance_Button;
the workflow moves to the Realm page at "#/realm" (`page-route.ts`, `RealmPage.tsx`), chosen by the location hash
with `useSyncExternalStore` so that the Back button and shared links work on any static host. The Gate plays the
Landing_Laugh (`audio/ghost-laugh.ts`, `audio/use-landing-laugh.ts`): a pure syllable recipe turned into Web Audio
nodes (sawtooth voices through three formant filters, breath noise, wobble, echo, seeded reverb, master gain 0.22,
limiter), started at mount or at the first gesture when the browser blocks autoplay. Lights-On mode is removed
(Requirement 18), so every `:root:not([data-theme='lights-on'])` prefix is gone and the moonlit rules apply
always. Where the sections below still mention Lights-On, the Top_Bar, the Paste_Button or the Compact_Header,
Requirements 14, 17 and 18 win.
**Owner revision 3.** Smooth scrolling: the Landing_Backdrop is a stack of absolutely positioned layers, each one
`svg` with the shared view box and slice, so they line up. Static art is painted once; every moving part sits in its
own wrapper `div` animated only by `transform` or `opacity` with `will-change`, so the compositor moves the
turbulence fog without re-running it; an `IntersectionObserver` pauses the stack off screen. Voices: a pure
recipe table (`voice-recipes.ts`) of layers (sample, rate, gain, delay, pan) per cue, played by one app-wide
`VoicePlayer` (`voice-engine.ts`) that decodes the two inline recordings once, resumes on the first gesture,
replaces the waiting cue, fades a running voice out on a new cue or on mute, and falls back to the synthesised
laugh. The graph per voice: buffer sources at the slowed rate -> gain -> stereo panner -> bus -> low shelf ->
dry, echo and seeded reverb -> limiter, plus a 55 Hz drone and a silent keeper whose end marks the voice as over.
**Owner revision 6.** The haunted graveyard (Requirement 20). The Scene becomes a stage: a `div` with the aspect
ratio of the view box that stacks layers sharing one box. The still Scene svg (sky, stars, moon, trees, fence,
ground, the rising grave-mist fog rectangle) is painted once; each moving part is an HTML layer box placed in
percent by `scene-geometry.ts` and moved only by `transform` or `opacity`: star glints, the moon halo, eyes in the
trees, the ground fog, one box per mist sheet (the turbulence never animates; Churn is removed), the shafts as one
breathing box, every Ghost (a still svg of its figure inside rise, echo, roam, bob and sway wrappers, with shared
defs), the Dissolve_Copies, and a vignette below the stones. The stones are a second still svg above the mist, so
the epitaphs stay sharp. Over budget the moon, horizon and vignette bleed (`isBloodMoon`), and a haunted grave
leaks cold light. Around the stage: the steps of the ritual, the legend "How to read the graveyard", the ward
(budget and summary), the Exorcism (`ExorcismAltar.tsx`: a coffin card per Ghost with one Banish button, a soul
lantern for the Soul_Score) and the Death_Certificate strip. The realm room draws its flames and eyes as small
boxes in a cover frame (Criterion 19.14). Where the sections below place mist, ghosts or the twinkle inside the
Scene svg, or describe the Churn, Requirement 20 wins.
## Architecture

```mermaid
flowchart TB
    subgraph state["App_State (unchanged reducer)"]
        AS["app-state.ts: Stage, Banished_Set,\nbudgetMinor, lightsOn"]
    end
    subgraph pure["src/ui/graveyard (pure helpers, no React/DOM)"]
        MT["mist-table.ts\nmistTable(fogLevel)"]
        TS["tombstone-shape.ts\ntombstoneShape(name), crackCount, mossSide"]
        RP["roam-plan.ts\nroamPlan(ghostId, homeX)"]
        ST["stars.ts\nstarField()"]
        SP["stone-palette.ts (pure text constants only)"]
    end
    subgraph views["Scene layers (src/ui/graveyard, SVG, back to front)"]
        BD["Backdrop: sky, stars, moon, trees, fence, ground\n(aria-hidden)"]
        TB["Tombstones: stone path + cracks + moss + RIP\n(role=img, labelled, unchanged Module 2 text)"]
        MS["Mist: graveyard__fog (Module 2) + graveyard__mist layers"]
        GH["Roaming ghosts: bob wrapper (Module 2) +\nroam wrapper (Module 3)"]
        EP["Epitaph texts (unchanged)"]
        MO["Mood: vignette, lantern flicker, sweep ghost\n(aria-hidden)"]
    end
    subgraph guide["Guide_Ghost / Sound_Toggle"]
        GG["GhostGuide.tsx: 64x64 glow icon,\nunchanged role=status line"]
        SX["Sound_Toggle button"]
    end
    subgraph audio["src/ui/audio (thin interface)"]
        SE["SoundEngine: start(), stop(), cue(name)"]
        WA["web-audio-engine.ts (real, AudioContext)"]
        NU["null-engine.ts (mock/default-off fallback)"]
    end
    AS -->|"fogLevel, Banished_Set, lightsOn"| MT
    AS --> RP
    MT --> MS
    RP --> GH
    TS --> TB
    ST --> BD
    views -->|"dispatch(action) unchanged"| AS
    GH -- "animationstart/iteration, Sound on" --> SE
    MO -- "sweep start, Banish/Bring-back, Sound on" --> SE
    SX -- "press" --> SE
    SE --> WA
    SE --> NU
```

**Layer order inside the Scene `svg`** (Req 2.1, matches the existing element order so Module 2's
`graveyard-css.test.ts`/`GraveyardView.test.tsx` DOM-order assertions keep passing): sky → stars →
moon → trees → fence → ground (all `aria-hidden`) → `graveyard__fog` (Module 2, kept exactly as is,
Req 4.11) → Ground_Fog (Req 4.13) → far ghost wrappers (Req 5.20) → `graveyard__mist` layers (Req 4.7, with
the Light_Shafts between layer index 1 and 2, Req 4.15) → `graveyard__tombstone` groups (stone, cracks,
moss, RIP, then epitaph texts) → mid and near ghost wrappers (each with its Ghost_Pocket, echoes, sway,
bob) → Fireflies (Calm_State only, Req 15.7) → vignette → lantern flicker → sweep ghost. Amended order:
the mist and the Ground_Fog sit behind the stones, so that epitaph texts keep their contrast, and a far
ghost fades through the mist while a near ghost is drawn in front of it.

### Architecture additions (amendment)

```mermaid
flowchart TB
    subgraph app["GraveyardApp Flow (additive edits only)"]
        FL["Flow: reads AppState.stage, lightsOn, guideStateFor(state)"]
        ST["stage-enter wrapper: 0.6 s fade-in of the Graveyard_View"]
        PB["PageBackdrop (stages seance, exorcism)"]
    end
    subgraph atm["src/ui/atmosphere (shared, pure helpers + SVG parts)"]
        GV["ghost-variant.ts, ghost-depth.ts"]
        EB["effect-budget.ts: effectTier, EFFECT_BUDGET, mistLayersFor"]
        GF["GhostFigure + GhostDefs (shroud, face, glow, tatter filter)"]
        FS["FogSheet (turbulence fog rect + filter)"]
        GR["GrainVignette (static)"]
    end
    subgraph land["src/ui/landing"]
        LP["fence.ts: ironFencePath, barLean, barCount"]
        LB["LandingBackdrop: sky, moon, clouds, bats, Bank_Crypt, trees, fence, ghosts, stones, mist, embers"]
    end
    subgraph gy["src/ui/graveyard"]
        MT2["mist-table.ts (extended fields)"]
        CP["calm-plan.ts: calmPlan, fireflyPlan"]
        SC["Scene: mist, ground fog, shafts, ghosts, fireflies"]
    end
    subgraph hw["src/ui/halloween"]
        PN["StoneSlab, AgedBorder, controls.css"]
    end
    subgraph au["src/ui/audio"]
        RC["recipes.ts, reverb-ir.ts, ambient-schedule.ts"]
        WE["web-audio-engine.ts: drone, wind, reverb, whispers, bell, creak, heartbeat, pad, cues, Limiter"]
    end
    FL --> ST
    FL --> LB
    FL --> PB
    FL -->|guideState = all-banished| CP --> SC
    GV --> GF
    EB --> SC
    GF --> SC
    GF --> LB
    FS --> SC
    FS --> LB
    GR --> PB
    LP --> LB
    MT2 --> SC
    PN --> FL
    SC -->|"setFogLevel, setCalm, cue"| WE
    RC --> WE
```

## Components and Interfaces

### File layout

```text
src/ui/graveyard/
  stars.ts                     pure: deterministic star field (position, radius, twinkle flag)
  stars.test.ts                 example tests (count, a fixed star's position)
  stars.property.test.ts       property tests: count, bounds, determinism
  tombstone-shape.ts            pure: Shape_Hash, Tombstone_Shape, crack count, moss side
  tombstone-shape.test.ts       example tests (three CSV sample Ghost names)
  tombstone-shape.property.test.ts  property tests: membership, determinism, case-insensitivity
  mist-table.ts                 pure: Mist_Table (fogLevel -> layer count, layer opacity)
  mist-table.test.ts            example tests at the ten named Fog_Levels
  mist-table.property.test.ts  property tests: range, integer opacity, monotonic, clamping
  roam-plan.ts                   pure: Roam_Plan (ghostId, homeX -> period, delay, direction)
  roam-plan.test.ts              example tests (fixed ghost id)
  roam-plan.property.test.ts    property tests: period/delay range, determinism, direction
  Backdrop.tsx                   sky/stars/moon/trees/fence/ground groups, aria-hidden
  Backdrop.css                   backdrop-only animation and colour rules (Scene_Tokens only)
  Mist.tsx                       graveyard__mist layer group builder
  Mist.css                       mist drift keyframes, shared blur filter
  RoamingGhost.tsx               roam wrapper around the existing GhostShape (bob unchanged)
  RoamingGhost.css               roam keyframes (translateX/translateY only, new file)
  DissolveCopy.tsx                decorative dissolve copy + particles for a banished Ghost
  FadeInGhost.css                fade-in keyframe for a brought-back Ghost
  SceneMood.tsx                  vignette, lantern flicker, sweep ghost
  SceneMood.css                  flicker and sweep keyframes
  GraveyardView.tsx              (edited) composes Backdrop/Mist/RoamingGhost/SceneMood around the
                                  unchanged Module 2 stones/epitaphs/panel/summary/live text/list
  GraveyardView.css              (edited) adds Scene_Tokens-only rules; Module 2 ghost-bob block,
                                  translateX/rotate/scale(-forbidding tests, kept passing (see Open issues)
  GraveyardView.test.tsx         (edited) existing tests kept; new Req N.M tests appended
  tombstone-layout.ts            (unchanged: STONE_WIDTH, MIN/MAX_TOMBSTONE_SIZE, layoutTombstones)
  SoundToggle.tsx                the Sound_Toggle button, reads SoundEngine from context

src/ui/audio/
  sound-engine.ts                 the SoundEngine interface (Req 9.17) + SoundCue type
  null-engine.ts                   NULL_ENGINE: a no-op SoundEngine (default before context, and
                                    the "AudioContext unavailable" fallback of Req 9.16)
  web-audio-engine.ts              createWebAudioEngine(): SoundEngine, the real synthesis
  web-audio-engine.test.ts         example tests with a fake AudioContext (gain caps, cue length,
                                    8-second crossing throttle, stop() closes the context,
                                    Reduced_Motion skips the wind loop)
  noise-buffer.ts                   pure: seeded integer noise generator for the buffer samples
  noise-buffer.test.ts              example test: same seed gives the same buffer
  SoundEngineContext.tsx            React context; default value is the real engine (Req 9.17)
  SoundEngineContext.testkit.ts     a MockSoundEngine recording start/stop/cue calls, for RTL tests

src/ui/guide/
  GhostGuide.tsx                  (edited) 64x64 glow icon in dark theme, unchanged status line
  GhostGuide.css                  new: float keyframe, glow filter, Lights-On plain-icon override

src/ui/
  LandingScreen.css               (rewritten) full-screen hero and Compact_Header (Req 10.1, 14)
  theme.ts                        (unchanged)
  state/app-state.ts              (unchanged: no reducer edits, Req 6.8)
  state/AppStateProvider.tsx       (edited) mount-time theme reset per Req 1.3 (see Decisions D1)

src/styles/tokens.css             (edited) adds Scene_Tokens as color-mix(...) of Base_Tokens only;
                                   no new hex literal (stays at 7, Req 13.9 / repo-conformance B)

tests/
  graveyard-atmosphere-css.test.ts // @vitest-environment node: reduced-motion coverage across every
                                    Module 3 style sheet that declares `animation`/`@keyframes`,
                                    no loop below 3s, no hard-coded colour/url(), height:60vh rule,
                                    Landing_Hero rules of Req 10.1, every var(--...) is an allowed token
  scene-token-contrast.test.ts    // @vitest-environment node: computes color-mix results from the
                                    Base_Token hex values, checks --bone on lightest/darkest stone
                                    colour at >=4.5:1, and the 7-hex-literal count in tokens.css
  no-fs-import.test.ts             // @vitest-environment node: fails if any file under src imports
                                    node:fs or node:path
  lights-on-default.test.ts        renders GraveyardApp (jsdom environment) with data-theme preset
                                    to "lights-on" on document.documentElement before mount, asserts
                                    "dark" after mount
```

Test-only helpers end in `.testkit.ts` (`SoundEngineContext.testkit.ts`).
Node-environment CSS/text tests live under `tests/`, matching the Module 2 pattern
(`graveyard-css.test.ts`, `contrast-tokens.test.ts`, `repo-conformance.test.ts`).

### File layout (amendment)

Each file has its own test file next to it (`*.test.ts` for examples, `*.property.test.ts` for
fast-check properties, `*.test.tsx` for React Testing Library). Files marked "edit" are Module 0 or
Module 2 files that receive additive edits only.

```text
src/ui/atmosphere/                shared by the Scene, the Landing_Backdrop and the Guide_Ghost
  ghost-variant.ts                pure: ghostVariant(ghostId) -> wraith | spectre | lady (Req 5.13)
  ghost-depth.ts                  pure: ghostDepth(ghostId, order), DEPTH_TABLE, ghostScalePercent (Req 5.20, 5.21)
  effect-budget.ts                pure: effectTier(rows, roamingGhosts), EFFECT_BUDGET, mistLayersFor (Req 4.17)
  GhostDefs.tsx                   shared <defs> of one svg: shroud gradient, wisp gradient, socket gradient, tatter filter
  GhostFigure.tsx                 one film ghost: shroud, hem, wisps, hollow face, sockets, three variants
  GhostFigure.css                 socket pulse, sway, depth blur classes, reduced-motion block
  FogSheet.tsx                    one turbulence fog rect with its own filter (recipe table below)
  FogSheet.css                    drift keyframes (translate and scale), opposite directions, reduced-motion block
  GrainVignette.tsx               static vignette gradient and 256 by 256 Film_Grain pattern tile
  GrainVignette.css               grain opacity and vignette classes
  use-reduced-motion.ts           React hook over matchMedia('(prefers-reduced-motion: reduce)'), used to skip SMIL and one-shots

src/ui/landing/
  fence.ts                        pure: ironFencePath, barLean, barCount (Req 14.17)
  LandingBackdrop.tsx             the landing svg: sky, stars, moon, clouds, bats, Bank_Crypt, trees, fence, ghosts, stones, lanterns, eyes, mist, embers (Req 14.9 to 14.18)
  LandingBackdrop.css             all landing scene colours (classes), keyframes, narrow-viewport rule, reduced-motion block
  LandingDetails.tsx              steps, legend and Privacy_Pledge below the Summon_Panel (Req 14.26)
  LandingDetails.css              styles of the Landing_Details, surface-pair base rules
  PageBackdrop.tsx                static fixed backdrop for seance and exorcism (gradient, vignette, grain)

src/ui/graveyard/
  GroundFog.tsx                   Ground_Fog Fog_Sheet with mask (Req 4.13)
  LightShafts.tsx                 up to 3 blurred moon shafts (Req 4.15)
  calm-plan.ts                    pure: calmPlan(calm, fogLevel), fireflyPlan(index) (Req 15.2, 15.7)
  Fireflies.tsx                   12 fireflies, static dots under Reduced_Motion
  Calm.css                        3 s transitions: mist, fog rect, moon brightness, halo scale; firefly keyframes
  mist-table.ts                   (edit) returns the five fields of Req 4.1
  Mist.tsx                        (edit) draws Fog_Sheets through FogSheet, applies effectTier and the leaving class
  RoamingGhost.tsx                (edit) roam wrapper + sway wrapper + bob + Ghost_Pocket + 2 echo wrappers + GhostFigure
  GraveyardView.tsx               (edit) calls guideStateFor, calmPlan, effectTier, setFogLevel, setCalm

src/ui/halloween/
  (no StonePanel.tsx: the Summon_Panel of Req 16.2 lives in import/ImportScreen.css)
  StoneSlab.tsx                   wrapper with stone gradient, 4 rivets, engraved headings (Req 16.5)
  AgedBorder.tsx                  aria-hidden svg torn-paper frame for the Death_Certificate (Req 16.6)
  halloween.css                   slab, rivet and carved-control classes

src/ui/audio/
  recipes.ts                      pure: every number of the audio recipes as typed constants (Req 9.7 to 9.11, 9.19 to 9.26)
  reverb-ir.ts                    pure: impulseResponse(sampleRate, seed) -> two Float32Array channels (Req 9.20)
  ambient-schedule.ts             pure: ambientEvent(tick, history), heartbeatActive(fogLevel, calm) (Req 9.21 to 9.23, 9.25)
  web-audio-engine.ts             (edit) builds the graph below, scheduler, calm fade, Limiter
  sound-engine.ts                 (edit) SoundCue adds "calm"; interface adds setFogLevel and setCalm

src/ui/ (edits)
  GraveyardApp.tsx                (edit) passes compact/onTrySample/onPasteOwn to LandingScreen, wraps ImportScreen in div.landing-summon, renders LandingDetails, wraps GraveyardView in div.stage-enter, scrolls to top when the graveyard appears
  LandingScreen.tsx               (rewritten, landing redesign) full-screen hero or Compact_Header; heading, tagline and toggle text unchanged
  LandingScreen.css               (rewritten) hero, Compact_Header, scrim, Summon_Panel frame, stage fade-in
  import/ImportScreen.tsx         (edit) class names on every element, styles in ImportScreen.css, inline minHeight kept
  import/ImportScreen.css         new: the Summon_Panel look (Req 16.2, 16.4), surface-pair base rules
  exorcism/DeathCertificate.tsx   (edit) additive wrapper for AgedBorder; export code untouched
  guide/GhostGuide.tsx            (edit) GhostFigure at 96 by 96 in the dark theme, Speech_Glow sibling

tests/
  landing-contrast.test.ts        // @vitest-environment node: worst-case contrast of the scrim, panel, slab, note, bubble
  atmosphere-assets.test.ts       // @vitest-environment node: no emoji, no img/image, no data: URI, url(#id) only
```

### Pure helper signatures

No bodies. All are synchronous, total (never throw on an in-range or out-of-range number) and
framework-free, matching the `src/core` purity style though these live in `src/ui/graveyard` per
Module 2 Decision D3 (SVG-coordinate/presentation helpers stay in `src/ui`).

```typescript
// src/ui/graveyard/mist-table.ts
export interface MistLevel {
  readonly layerCount: number; // integer 1 to 5
  readonly layerOpacity: number; // multiple of 0.001, 0.04 to 0.44
  readonly groundOpacity: number; // (100 + 3 x level) / 1000, multiple of 0.001, 0.100 to 0.400 (Req 4.13)
  readonly shaftCount: number; // 0 below 70, 2 for 70 to 89, 3 for 90 to 100 (Req 4.15)
  readonly shaftOpacity: number; // 2 x (level - 50) / 1000 from level 70, else 0; 0.040 to 0.100 (Req 4.15)
}

// Req 4.1-4.6: clamps any input to an integer 0 to 100 (0 for a non-number) before mapping.
export function mistTable(fogLevel: number): MistLevel;

// src/ui/graveyard/tombstone-shape.ts
export type TombstoneShape = 'rounded' | 'cross' | 'obelisk';

// Req 3.3: 32-bit FNV-1a over the UTF-16 code units of the Normalised_Description, as an
// unsigned integer (reuses the UTF-8-over-code-units approach of src/core/model/ids.ts's
// fnv1a32Hex, but Req 3.3 wants the hash as a number here, not a hex string).
export function shapeHash(normalisedDescription: string): number;

export function tombstoneShape(normalisedDescription: string): TombstoneShape;

// Req 3.5: 1 or 2 cracks, and the moss side ('left' | 'right').
export function crackCount(normalisedDescription: string): number;
export function mossSide(normalisedDescription: string): 'left' | 'right';

// src/ui/graveyard/roam-plan.ts
export type RoamDirection = 'left' | 'right';

export interface RoamPlan {
  readonly periodSeconds: number; // integer 12 to 15
  readonly delaySeconds: number; // integer 0 up to (not including) periodSeconds
  readonly direction: RoamDirection;
}

// Req 5.5, 5.7, 5.8: pure in (ghostId, homeX, sceneWidth); no Math.random/Date/performance.now/raf.
export function roamPlan(ghostId: string, homeX: number, sceneWidth: number): RoamPlan;

// src/ui/graveyard/stars.ts
export interface Star {
  readonly x: number; // integer, inside the view box, above the horizon
  readonly y: number;
  readonly radius: 1 | 2;
  readonly twinkle: boolean; // true for exactly 12 of the 40
  readonly periodSeconds: number; // 4 to 9, only meaningful when twinkle is true
}

// Req 2.3, 2.4: fixed integer seed, always the same 40 stars, always the same 12 twinkling ones.
export function starField(sceneWidth: number, horizonY: number): readonly Star[];
```

### Audio interface

```typescript
// src/ui/audio/sound-engine.ts
export type SoundCue = 'crossing' | 'banish' | 'bring-back' | 'calm';

export interface SoundEngine {
  /** Req 9.3: creates the AudioContext, builds the graph, starts drone, wind and the scheduler. Idempotent. */
  start(): void;
  /** Req 9.23: heartbeat runs while level > 75 and not calm; no effect while stopped. */
  setFogLevel(level: number): void;
  /** Req 9.24: true fades to the calm pad in 3 s, false restores the haunted layers in 2 s; no effect while stopped. */
  setCalm(calm: boolean): void;
  /** Req 9.4, 9.14: stops every sound, disconnects nodes and closes the AudioContext. Idempotent. */
  stop(): void;
  /** Req 9.8, 9.9, 9.12: plays one Sound_Cue; "crossing" is throttled to once per 8 context-seconds. */
  cue(name: SoundCue): void;
}

// src/ui/audio/null-engine.ts
// Req 9.2, 9.16: the default-before-press and the no-AudioContext fallback. start/stop/cue are no-ops.
export const NULL_ENGINE: SoundEngine;

// src/ui/audio/web-audio-engine.ts
export interface WebAudioEngineOptions {
  readonly reducedMotion: boolean; // Req 9.15: skip the wind loop, allow only one-shot cues
  readonly audioContextFactory?: () => AudioContext; // injection point for tests (fake AudioContext)
  readonly onUnavailable?: () => void; // Req 9.27: called when resume() rejects or the context stays suspended
}

// Req 9.5, 9.17: returns null (not a NULL_ENGINE instance) only if AudioContext construction throws,
// so the caller can show the "Sound is not available" text (Req 9.16) and fall back to NULL_ENGINE.
export function createWebAudioEngine(options: WebAudioEngineOptions): SoundEngine | null;

// src/ui/audio/noise-buffer.ts
// Req 9.6: seeded integer generator (xorshift32-style, no Math.random), same seed -> same buffer.
export function noiseSamples(lengthFrames: number, seed: number): Float32Array;
```

The amendment extends this interface with `setFogLevel`, `setCalm` and the Sound_Cue "calm" (see the
signature block above and the "Audio recipes" section below). `NULL_ENGINE` and `MockSoundEngine` get the
same two no-op or recording methods.

`SoundEngineContext.tsx` exposes `useSoundEngine(): SoundEngine` via `createContext`, defaulting to
a lazily-constructed real engine factory (Req 9.17: "the real engine as default"); `GraveyardView`
and tests override it with `SoundEngineContext.Provider value={mockEngine}`.

### Pure helper signatures (amendment)

No bodies. All are synchronous, total and free of React, DOM, `Date` and randomness. Integer arithmetic
only, except the audio files, which hold unit-less gain and frequency numbers.

```typescript
// src/ui/atmosphere/ghost-variant.ts
export type GhostVariant = 'wraith' | 'spectre' | 'lady';
// Req 5.13: ['wraith','spectre','lady'][(shapeHash(ghostId) >>> 12) % 3]. shapeHash comes from
// src/ui/graveyard/tombstone-shape.ts (Decision D8).
export function ghostVariant(ghostId: string): GhostVariant;

// src/ui/atmosphere/ghost-depth.ts
export type GhostDepth = 'far' | 'mid' | 'near';
export interface DepthLook {
  readonly sizePercent: number; // 70 | 85 | 100
  readonly blurPx: number; // 1.5 | 0.7 | 0
  readonly opacityFactor: number; // 0.65 | 0.85 | 1
  readonly travelFraction: number; // 0.6 | 0.8 | 1
}
export const DEPTH_TABLE: Readonly<Record<GhostDepth, DepthLook>>;
// Req 5.20: 'near' when order is 0, else ['far','mid','near'][(shapeHash(ghostId) >>> 16) % 3].
export function ghostDepth(ghostId: string, order: number): GhostDepth;
// Req 5.21: 90 + floor(30 * (size - minSize) / (maxSize - minSize)), clamped to 90..120; 90 when maxSize <= minSize.
export function ghostScalePercent(size: number, minSize: number, maxSize: number): number;

// src/ui/atmosphere/effect-budget.ts
export type EffectTier = 'full' | 'reduced' | 'minimal';
export interface EffectBudget {
  readonly layerCap: number; // 5 | 4 | 3
  readonly churnCap: number; // 2 | 1 | 0
  readonly shaftCap: number; // 3 | 3 | 1
  readonly echoGhostCap: number; // 4 | 2 | 0
  readonly displaceShroud: boolean; // true | true | false
}
export const EFFECT_BUDGET: Readonly<Record<EffectTier, EffectBudget>>;
// Req 4.17: 'full' for rows <= 2 and roamingGhosts <= 4; 'minimal' for (rows >= 3 and roamingGhosts >= 5)
// or roamingGhosts >= 7; 'reduced' otherwise. Non-integers are floored, negatives and NaN count as 0.
export function effectTier(rows: number, roamingGhosts: number): EffectTier;
// min(tableLayerCount, layerCap), at least 1.
export function mistLayersFor(tier: EffectTier, tableLayerCount: number): number;

// src/ui/landing/fence.ts (landing redesign; replaces landing-plan.ts)
export const FENCE_SPACING = 22;
// Req 14.17: a repeating integer lean from -3 to 3, chosen by the bar index.
export function barLean(index: number): number;
// 0 for an empty or reversed span, else floor(span / 22) + 1.
export function barCount(x0: number, x1: number): number;
// One closed bar with a spearhead per FENCE_SPACING units; every third bar 10 units shorter.
export function ironFencePath(x0: number, x1: number, topY: number, bottomY: number): string;

// src/ui/graveyard/calm-plan.ts
export const CALM_FOG_CEILING = 12;
export interface CalmPlan {
  readonly effectiveFogLevel: number; // fogLevel off; min(fogLevel, 12) on
  readonly moonHaloRadius: number; // 120 off, 200 on
  readonly moonBrightnessPercent: number; // 100 off, 125 on
  readonly fireflyCount: number; // 0 off, 12 on
}
// Req 15.2: fogLevel is clamped to an integer 0..100 first (0 for a non-number), as in mistTable.
export function calmPlan(calm: boolean, fogLevel: number): CalmPlan;

export interface FireflyPlan {
  readonly xUnits: number; // (index * 61 + 23) % sceneWidth
  readonly riseUnits: number; // 80 + (index * 37) % 121 -> 80..200
  readonly periodSeconds: number; // 9 + (index * 5) % 7 -> 9..15
  readonly delaySeconds: number; // (index * 7) % periodSeconds
  readonly swayUnits: number; // 10 + (index * 3) % 11 -> 10..20
  readonly radiusTenths: number; // 15 + (index * 4) % 16 -> 15..30
}
export function fireflyPlan(index: number, sceneWidth: number): FireflyPlan;

// src/ui/audio/reverb-ir.ts
// Req 9.20: 2.8 s of seeded integer noise, exp(-t / 0.45 s) decay, first 20 ms silent, tail darkened by a
// one-pole low-pass whose coefficient grows with t. Left channel seed = seed, right = seed XOR 0x9e3779b9.
export function impulseResponse(sampleRate: number, seed: number): readonly [Float32Array, Float32Array];

// src/ui/audio/ambient-schedule.ts
export type AmbientKind = 'whisper' | 'bell' | 'creak';
export interface AmbientHistory {
  readonly lastWhisperTick: number; // start value -1000
  readonly lastBellTick: number;
  readonly lastCreakTick: number;
}
export const AMBIENT_SEED = 0x2f6e2b1;
// One tick is 2 seconds of audio time. Odd ticks give null. On even ticks r = mix32(tick ^ AMBIENT_SEED) % 100:
// r < 22 whisper if tick - lastWhisperTick >= 3; 22 <= r < 27 bell if gap >= 15; 27 <= r < 33 creak if gap >= 10.
export function ambientEvent(tick: number, history: AmbientHistory): AmbientKind | null;
// Req 9.23: fogLevel > 75 and not calm.
export function heartbeatActive(fogLevel: number, calm: boolean): boolean;
```

### SVG filter and drawing recipes

All colours come from classes (`fill`, `stop-color`, `flood-color` set in the style sheets from
`--scene-*` and Base_Tokens). Ids are built with `useId` (Req 12.12). Numbers below are the starting
values; a task may adjust a value by eye, but the ranges in the requirements stay.

**Fog_Sheet (Req 4.8, 4.9, 4.16, 4.19).** Rect x = −360, width = 720 + 720, y = 45 percent of the Scene
height, height = 55 percent. Filter region `x=-5% y=-20% width=110% height=140%`. Chain:
`feTurbulence type=fractalNoise baseFrequency=<fx fy> numOctaves=<n> seed=<s> result=noise` →
`feColorMatrix in=noise type=matrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  S 0 0 0 B" result=alpha` (alpha = S × red
noise + B) → `feComposite in=SourceGraphic in2=alpha operator=in` → `feGaussianBlur stdDeviation=<blur>`.

| Layer | baseFrequency (x y) | Octaves | Seed | S | B | Blur | Drift period | Direction |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 0.0060 0.0180 | 4 | 3 | 2.2 | −0.80 | 4 | 46 s | right |
| 1 | 0.0075 0.0210 | 4 | 11 | 2.3 | −0.84 | 4 | 38 s | left |
| 2 | 0.0090 0.0240 | 4 | 19 | 2.4 | −0.88 | 3 | 31 s | right |
| 3 | 0.0110 0.0280 | 3 | 27 | 2.6 | −0.95 | 3 | 25 s | left |
| 4 | 0.0130 0.0320 | 3 | 35 | 2.8 | −1.02 | 2 | 19 s | right |

Drift keyframes translate by ±120 units horizontally and −40 vertically, and scale 1 to 1.06, `alternate`,
`ease-in-out`, `infinite`. Because the turbulence is part of the filtered rect, the pattern moves with
the rect and the compositor can cache it. The billow comes from three things: adjacent layers drift in
opposite directions, the scale breathes, and the two highest visible layers also run Churn:
`<animate attributeName="baseFrequency" values="fx fy; 1.12fx 1.1fy; fx fy" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1" dur="47s|37s" repeatCount="indefinite">`
(the change is at most 12 percent, below the 15 percent cap of Req 4.16). `animate` is rendered only
when `useReducedMotion()` is false and the tier allows it (Req 4.18, 11.4).

**Ground_Fog (Req 4.13).** One Fog_Sheet per tombstone row: height 70 units ending at the row bottom,
width as above, `baseFrequency` 0.012 0.05 (vertical value 4.2 times the horizontal one, so the fog
streaks horizontally), 4 octaves, seed 43, S = 3.0, B = −1.0, blur 3, `fill-opacity` = `groundOpacity`.
A `mask` (linear gradient, alpha 0 at the top edge, 1 at the bottom edge) fades the top. Drift period 52 s,
distance 90 units. One Ground_Fog `filter` serves all rows (the filter is defined once, the rect is
repeated), so the Scene stays within 7 fog filters.

**Ghost_Pocket (Req 4.14).** `ellipse rx=70 ry=40` filled with `radialGradient` (`--scene-mist` at 0.35
opacity at 0 percent, 0 at 100 percent). No filter, so a pocket costs only a gradient fill.

**Light_Shaft (Req 4.15).** Trapezoid polygon from the moon (width 20 units at the moon, 60, 90 or 50
units at the ground) to the row-1 ground line, tilted 12, 20 and 28 degrees, filled with a vertical
`linearGradient` of `--scene-moon` (opacity 0.9 at the moon, 0 at the ground), one shared
`feGaussianBlur stdDeviation=8` filter, `fill-opacity` = `shaftOpacity`, breathing 0.7 to 1 with periods
13, 17 and 21 s. Drawn between Mist_Layer 1 and 2 (after the last layer when fewer than 3 are drawn).

**Ghost (Req 5.2, 5.13 to 5.19).** Local box 60 by 96 units. Defs (once per svg, ids from `useId`):
`shroudGradient` (vertical; stops 0% opacity 0.85 `--scene-shroud-top`, 45% 0.6, 100% 0
`--scene-shroud-bottom`), `wispGradient` (stroke, opacity 0.6 to 0), `socketGradient` (radial,
`--scene-socket` 0.8 to 0), and the `tatter` filter:
`feTurbulence fractalNoise 0.035 0.07 numOctaves=2 seed=5 result=n` →
`feDisplacementMap in=SourceGraphic in2=n scale=6 xChannelSelector=R yChannelSelector=G result=torn` →
`feGaussianBlur in=torn stdDeviation=6 result=blur` → `feFlood` (class `flood-ghost`, from `--ghost`) →
`feComposite in2=blur operator=in result=glow` → `feMerge glow, torn`. Filter region
`x=-30% y=-10% width=160% height=150%`. When the tier says `displaceShroud` is false, the filter drops
the `feTurbulence` and `feDisplacementMap` steps and keeps the glow.

| Variant | Silhouette | Face | Hem tears | Wisps |
| --- | --- | --- | --- | --- |
| wraith | pointed hood (apex at 30,2), cowl 34 wide, cloak flares to 56 wide at the hem, no arms | sockets at (24,22) and (36,22), rx 4.5 ry 7; mouth at (30,35), 4.5 by 6.5 radius (13 tall) | 8 | 3 |
| spectre | round head r 13 at (30,18), narrow shoulders, 2 raised arms with 3 tattered tips each | sockets at (24,17) and (36,17), rx 4.5 ry 7; mouth at (30,29), 5 by 6.5 radius | 7 | 4 |
| lady | head r 12 tilted 8 degrees, 6 hair strands to y = 70 (stroke 2 to 0.5, opacity 0.7 to 0), long gown | sockets rx 4 ry 8; mouth 5 by 9 radius (18 tall, wailing) | 9 | 5 |

Hem tears: the lower edge is a path of `Q` curves whose x offsets and depths come from the variant table
(depths between 6 and 22 units, never two equal in a row). Wisps: 40 to 64 units long, stroke width 3 to
0.5, drawn with `wispGradient`. Sockets: ink ellipses (opacity 0.9) and, in the same group
`graveyard__ghost-eye`, a `circle` filled with `socketGradient` whose opacity pulses 0.5 to 1 with
period `5 + ((hash >>> 20) % 4)` seconds. Mouth: ink path at opacity 0.9. Echo_Trails use the Shroud
path only, with opacity 0.35 and 0.18 and an `animation-delay` offset of 0.6 and 1.2 s on a copy of the
roam wrapper. Sway wrapper: `rotate(-3deg)` to `rotate(3deg)` around the head (`transform-origin` at the
head centre), `alternate`, `ease-in-out`, period `7 + (hash % 4)` s. Depth look comes from
`DEPTH_TABLE` (scale, CSS `blur()`, group opacity), size from `ghostScalePercent`.

**Landing scene recipes (Req 14, landing redesign).**

| Part | Recipe |
| --- | --- |
| Sky | `linearGradient` 0 `--ink`, 0.5 `--scene-sky-top`, 1 `--scene-sky-bottom` over the whole view box |
| Stars | `starField(1600, 560)`: 40 circles of `--bone` (radius 1 or 1.6), the 12 twinkling ones animate opacity 0.25 to 1 with their own 4 to 9 s period (inline `animationDuration`) |
| Moon | halos: 2 circles (r 330 and 190) with a radial gradient of `--scene-moon-glow` from 0.5 to 0; the outer one breathes 0.65 to 1 over 11 s; disc r 105 at (1300, 190) of `--scene-moon`; craters: the same disc with `feTurbulence fractalNoise 0.022 oct 4 seed 7` â†’ alpha 3.2 Ã— red âˆ’ 1.35 â†’ composite `in`, fill `--scene-silhouette` at 0.22; shadow: a circle of `--ink` at 0.1 offset by (42, 24), clipped to the disc |
| Clouds | 2 rects (2000 by 96 and 2000 by 72) of `--scene-cloud` with the `FogFilter` of mist layer 0, drifting Â±140 and Â±120 units over 90 and 70 s |
| Bats | 3 paths of `--ink`, glide `translateX(-80px â†’ 1700px)` linear over 26, 34 and 41 s with negative delays, inner bob and tilt Â±10 units and Â±6 degrees over 4 s; not rendered under Reduced_Motion |
| Bank_Crypt | at (1150, 468): 3 step rects, 6 columns with capitals, an entablature and a pediment split by a crack, all `--scene-silhouette`; a glow rect of `--scene-window` behind the columns (opacity 0.38 to 0.62 over 7 s), an arched door of `--scene-window` and a coin of `--scene-firefly` |
| Trees | big tree: one tapered trunk path and 14 tapered branch strokes on the left; small tree: one trunk and 5 branches on the right; `--scene-silhouette` |
| Fence | `ironFencePath(0, 1600, 696, 784)` plus 2 rails, `--scene-silhouette` |
| Ghosts | `GhostFigure` with the svg's own `GhostDefs` (ids from `useId`): spectre far at (1010, 455) Ã— 0.85, lady mid at (420, 540) Ã— 1.15, wraith near at (1250, 650) Ã— 1.55; drift wrappers 19, 23 and 9 s, alternate |
| Tombstones | 8 stones in 4 shapes at scales 0.44 to 1.3 with the stone gradient, a shade face of `--ink` at 0.3, engraved lines and a crack (not on crosses), and a moss ellipse of `--scene-moss` |
| Mist | `FogSheet` with the recipes of layer 1, layer 3 and the Ground_Fog, at fill opacities 0.36, 0.30 and 0.24, the existing `fog-sheet--layer-1`, `-2` and `-4` drift classes, one shared `FadeMask` |
| Lanterns and eyes | 2 jack-o'-lanterns (rind `--ember` mixed with `--ink`, face of `--scene-window` flickering over 5 s); 2 eye pairs (`--ghost` and `--ember`) blinking by `scaleY(0.1)` for 3 percent of a 7 s loop; both under one blur-and-merge glow filter |
| Embers | 10 circles of `--ember` from y 870, rising 320 or 380 units with a sideways drift of âˆ’28 or 30 units over 9 to 16 s, opacity 0 â†’ 0.9 â†’ 0; not rendered under Reduced_Motion |
| Finish | a vignette (radial gradient of `--ink`, 0 at 55 percent, 0.8 at the edge) and a bottom fade to `--ink` over the last 70 units, so the hero blends into the page |

That is 7 `filter` elements in the landing `svg` (craters, glow, cloud, 3 mist sheets and the ghost tatter filter
of `GhostDefs`). No SMIL element is rendered (every `FogSheet` uses `churnSeconds={null}`).

**Stage_Transition (Req 14.28).** `Flow` renders the Graveyard_View inside `div.stage-enter`, which mounts when
the Stage leaves "summon". Outside Lights-On it runs `stage-enter 0.6s ease-out` (opacity 0 to 1) once; the
reduced-motion block sets `animation: none`. No timer, no `requestAnimationFrame`, no leaving state.

### Audio recipes

All numbers are constants in `recipes.ts` so that tests can read them. Gains are fractions of the
Master_Gain (the layer bus gain; the Master_Gain node itself is 0.25).

**Graph (Req 9.20, 9.26).** Sources → layer gain → `dry` bus → `master` (gain 0.25) → `limiter`
(`DynamicsCompressorNode`: threshold −16 dB, knee 12 dB, ratio 10, attack 0.003 s, release 0.25 s) →
`destination`. Each layer gain also feeds a `send` gain → `ConvolverNode` (Impulse_Response, `normalize = true`)
→ `wet` gain 0.9 → `master`. Send levels: Drone 0.20, wind 0.25, whisper 0.60, bell 0.70, creak 0.40,
heartbeat 0.10, pad 0.30, crossing 0.50, banish 0.60, bring-back 0.40, calm 0.50.

**Impulse_Response (Req 9.20).** 2.8 s (`round(2.8 × sampleRate)` frames, at most 3 s), stereo.
Sample i = `noise(i) × exp(−t / 0.45)` with `t = i / sampleRate`; the first 0.02 s are 0; after that a
one-pole low-pass `y = y + a × (x − y)` with `a = 0.55 − 0.4 × t / 2.8` darkens the tail. Seed 0x51a7e5
(left) and 0x51a7e5 XOR 0x9e3779b9 (right), xorshift32 as in `noise-buffer.ts`. At t = 2.8 s the envelope is
about 0.002 (−54 dB).

**Drone (Req 9.19).** Peak 0.30. Four oscillators: sine 41.0 Hz, sine 41.25 Hz (beats at 0.25 Hz, one slow
swell every 4 s), triangle 61.7 Hz detuned −9 cents, triangle 82.5 Hz at 0.35 of the Drone level (so that
small speakers still reproduce the bed). Sum → low-pass 180 Hz, Q 0.7 → layer gain. Gain LFO: sine 0.05 Hz,
depth ±30 percent. Fade-in: `linearRampToValueAtTime` from 0 to 0.30 over 2 s.

**Wind (Req 9.7).** Peak 0.30. Looped seeded noise buffer (4 s) → two parallel band-pass filters:
BP1 centre 500 Hz with an LFO of 0.059 Hz (17 s) and depth ±200 Hz, Q 0.9, level 1; BP2 centre 1200 Hz with
an LFO of 0.091 Hz (11 s) and depth ±300 Hz, Q 1.4, level 0.5. Summed → gain with an LFO of 0.1 Hz, depth
±35 percent. Each LFO is an `OscillatorNode` into a `GainNode` into `filter.frequency`.

**Whisper (Req 9.21).** Peak 0.20, length 1.6 s: attack 0.4 s, hold 0.4 s, release 0.8 s. Seeded noise →
three parallel band-pass formants with Q 8, 10 and 12 and levels 1, 0.5 and 0.25. Centre frequencies
ramp linearly over 1.2 s: F1 700 → 300 Hz, F2 1100 → 870 Hz, F3 2600 → 2240 Hz (an "ah" to "oo" vowel).
A second whisper variant swaps the direction (300 → 700, 870 → 1100, 2240 → 2600), chosen by the parity of the
tick. Pan: `StereoPannerNode.pan` ramps from −0.8 to +0.8, or the reverse on odd whispers (the event count
parity). Send 0.60.

**Bell (Req 9.22).** Peak 0.45. Six sine partials on a 220 Hz fundamental with ratios 0.5, 1, 1.19, 1.56, 2,
2.51 at relative levels 0.3, 1, 0.6, 0.4, 0.25, 0.15 and exponential decay times 4.0, 3.0, 2.2, 1.6, 1.1,
0.8 s (the longest partial sets the Ambient_Event length of 4.5 s with a 0.3 s release). Attack 0.012 s.
Low-pass 2000 Hz. Send 0.70, so the bell sounds distant.

**Creak (Req 9.22).** Peak 0.30, length 1.5 s: attack 0.1 s, release 0.5 s. Sawtooth 38 Hz (a stick-slip
pulse train) → band-pass Q 12 whose centre glides 500 → 1100 Hz over 1.4 s, plus an LFO of 7 Hz at ±20
percent on the gain for the stuttering. Send 0.40.

**Heartbeat (Req 9.23).** Two thumps per beat at 60 beats per minute: "lub" (sine 55 → 38 Hz glide over
0.12 s, attack 0.01 s, decay 0.12 s, peak 0.35) and "dub" 0.28 s later (sine 48 → 34 Hz, peak 0.25). Each tick
(2 s) schedules 2 beats (at +0 s and +1 s) while `heartbeatActive(fogLevel, calm)`. Send 0.10.

**Crossing (Req 9.8).** Peak 0.70, dry length 1.75 s, throttled to one per 8 context seconds. Whoosh:
noise → band-pass Q 3 whose centre rises exponentially 250 → 1800 Hz over 1.4 s, gain 0 → 0.55 at 0.9 s →
0 at 1.5 s. Moan: sine 180 → 330 Hz over 1.4 s with a 5 Hz vibrato of ±6 Hz, gain 0 → 0.3 → 0. Laugh: from
1.1 s, 4 bursts of 90 ms spaced 140 ms (ends at 1.61 s plus a 0.1 s release); each burst is sawtooth plus
noise through two band-pass formants (F1 650 → 420 Hz Q 6, F2 1100 → 800 Hz Q 8), pitch stepping down
230, 210, 190, 170 Hz, gain peak 0.35 with attack 0.012 s. Pan −0.6 → +0.6 over the whole cue. Send 0.50.

**Banish (Req 9.9).** Peak 0.70, dry length 1.9 s. Triangle oscillator 520 → 190 Hz (exponential ramp over
1.6 s) plus a sine one octave up at 0.25 level; vibrato LFO 5.5 Hz with depth ramping 4 → 18 Hz; formant
band-pass Q 5 gliding 1100 → 600 Hz. Envelope: attack 0.08 s, peak at 0.3 s, exponential decay to 0.001
at 1.9 s. Send 0.60 (the reverb tail comes on top, up to 2.8 s).

**Bring back (Req 9.9).** Peak 0.60, dry length 1.5 s. Three sines at 523.25, 784, 1046.5 Hz at levels 1,
0.6, 0.3, attack 0.015 s, exponential decay 1.4 s, low-pass 3000 Hz. Send 0.40.

**Calm (Req 9.24).** Cue "calm": sine 880 Hz and 1318.5 Hz, levels 1 and 0.5, attack 0.02 s, decay 1.98 s
(dry length 2.0 s), peak 0.50, send 0.50. `setCalm(true)`: over 3 s ramp the Drone gain to 0 and the wind
gain to 40 percent, stop scheduling ambient events and heartbeat at the next tick, and fade in the pad:
sines 220 Hz, 329.6 Hz and 440 Hz detuned ±4 cents, low-pass 900 Hz, gain LFO 0.07 Hz at ±20 percent,
peak 0.25, send 0.30. `setCalm(false)`: over 2 s ramp the pad to 0 (then stop its oscillators), the
Drone back to 0.30 and the wind back to 0.30. Both calls cancel scheduled ramps first
(`cancelScheduledValues`) so a quick Banish and Bring back gives no click. Under Reduced_Motion only the
cue plays.

**Scheduler (Req 9.25).** `start()` creates a silent `AudioBufferSourceNode` of 2 s whose `onended`
handler runs the tick: it increments `tick`, calls `ambientEvent(tick, history)` on even ticks and
schedules the event at `ctx.currentTime + 0.05`, schedules heartbeats, and starts the next silent source.
`stop()` sets `onended = null` on the current source before closing the context. Only the audio clock is
used, so there is no `setTimeout` or `setInterval`. When the tab is hidden the browser may delay
`onended`; the scheduler never catches up (it schedules from `currentTime`), so no burst of events
follows.

**Autoplay (Req 9.27).** `start()` runs in the click handler, calls `ctx.resume()` and checks `ctx.state`
in the returned promise handler; a rejection or a state other than "running" calls `onUnavailable`, which
closes the context and sets the Sound_Toggle back to "Sound: Off".

### Landing composition

Landing redesign amendment. `LandingScreen` renders `main.landing--hero` (grid of the Top_Bar and the centred
copy column, `min-height: 100vh` then `100svh`, `overflow: hidden`, `isolation: isolate`) and, unless compact or in
Lights-On, the `LandingBackdrop` `svg` as its first child (`position: absolute; inset: 0; z-index: -2`). The
Landing_Scrim is `.landing--hero::before` at `z-index: -1`:
`radial-gradient(ellipse 42rem 30rem at 50% 55%, <ink 86%> 0%, <ink 72%> 55%, transparent 100%)`, active only
outside Lights-On. Below the hero, `Flow` renders `div.landing-summon` (the Summon_Panel frame, at most 46rem)
around `ImportScreen`, then `LandingDetails`.

Counts of elements with `data-motion` on the summon page: 12 twinkling stars, 1 halo, 2 clouds, 3 bat glides,
3 bat bobs, 1 Bank_Crypt glow, 3 ghost drifts, 3 ghost sways and their socket pulses from `GhostFigure`, 2
lantern faces, 2 eye pairs, 10 Embers and 3 ground mist sheets, about 48 in all, under the cap of 72 (Req 14.23).
The hero copy carries its own CSS animations (title glow 8 s, button glow 3.5 s, whisper ghost bob 4 s), which
are not inside the `svg` and are stopped by the reduced-motion block of `LandingScreen.css`.

Contrast: the scrim floor of 72 percent `--ink` over `--scene-sky-top`, `--scene-sky-bottom`, `--scene-cloud`,
the hills mix and the stacked ground mist keeps `--bone`, `--ember` and `--ghost` text at 4.5:1 or more, and
over `--scene-moon` keeps `--bone` text above 4.5:1. `tests/landing-contrast.test.ts` reads the scrim stops from
`LandingScreen.css` and the token mixes from `tokens.css` and computes every pair.

### Calm ending

`GraveyardView` computes `calm = guideStateFor(state) === 'all-banished' && !state.lightsOn`, then
`plan = calmPlan(calm, fogLevel)`, `table = mistTable(plan.effectiveFogLevel)` and the Scene root class
`graveyard--calm`. The moon halo and brightness reach the CSS through two custom properties set on the
Scene root (`--halo-scale` = haloRadius / 120, `--moon-brightness` = percent / 100) from one typed helper.

| Element | Haunted | Calm | Transition |
| --- | --- | --- | --- |
| Mist layers | table(fogLevel) | table(min(fogLevel, 12)); layers beyond the new count get `data-calm-leaving` | `fill-opacity` 3 s linear; removed on `transitionend` |
| `graveyard__fog` rect | attribute opacity (Module 2) | CSS `opacity: 0.2` | `opacity` 3 s linear |
| Light_Shafts | per fog level | 0 | removed at once |
| Moon core | brightness 1 | `filter: brightness(1.25)` | `filter` 3 s ease |
| Moon halo | scale 1 | `scale(1.667)` (radius 200) | `transform` 3 s ease, `transform-box: fill-box` |
| Roaming ghosts | one per unbanished Ghost | none | Dissolve_Copy 1 s |
| Fireflies | none | 12 | enter at once, rise 9 to 15 s |
| Sound | full bed | pad + soft wind | 3 s (Req 9.24) |

`Fireflies`: circle (radius `radiusTenths / 10`) with `--scene-firefly` fill and a CSS drop-shadow glow of the
same colour (no extra `filter` element); keyframes `0% opacity 0.2, translate(0,0)` | `50% opacity 0.9,
translate(sway, -rise/2)` | `100% opacity 0.2, translate(-sway/2, -rise)`; period from the plan (9 to 15 s),
so the opacity changes less than once per 4.5 s. Under Reduced_Motion the circles are drawn once at the
plan start position and carry no `data-motion`. Bring back: `calm` turns false, the class `graveyard--calm`
and the leaving marks go away, the layers re-enter at the haunted opacity, and the 3 s transitions run
backwards from their current values.

### Follow-up states

| State | What shows (dark theme) | Plain in Lights-On |
| --- | --- | --- |
| summon, empty | Landing_Hero with the Landing_Backdrop, Summon_Panel around the Import_Screen with the breathing Sample_Button, Landing_Details, big guide ghost | `--surface-bg` page, plain hero, plain section and buttons, plain guide icon |
| summon, pasted text | same, plus the "Detected format" line on the panel | same as above |
| import-error | same, plus Scratched_Notes in the issues list | plain list |
| seance and exorcism | Page_Backdrop, Scene, Stone_Slab around the graveyard panel, the import summary and "Start over" in the Summon_Panel style, Aged_Border on the certificate | plain page, table, plain certificate |
| all-banished | as above in the Calm_State | as above |

Construction (landing redesign): no Stone_Panel is built. The Import_Screen is styled by `ImportScreen.css` as the
Summon_Panel of Req 16.2, and its issues list as the notes of Req 16.4. (`ImportScreen.css`
styles the Summon_Panel of Req 16.2 with class names, base rules in the surface pair and the moonlit look under
`:root:not([data-theme='lights-on'])`.) Carved_Control classes (`halloween.css`): `box-shadow: inset 0 1px 0
<bone 25%>, inset 0 -3px 0 <ink 60%>, 0 2px 0 <ink>`, `text-shadow: 0 1px 0 <ink>`, `background-image:
linear-gradient(<bone 6%>, transparent)`; active state inverts the inset; no `outline` rule. Issue note (Req 16.4, landing redesign): `li.import__issue` with `border-left: 4px solid var(--ember)`,
`background: var(--fog)` and the excerpt in a `code` of `--ghost`; no rotation and no scratch lines. Stone_Slab: wrapper with `--scene-slab`, the stone gradient, 4 rivets (`circle`s with a radial
gradient) in an `aria-hidden` SVG, headings with `text-shadow: 0 1px 0 <ink>`. Aged_Border: an SVG frame
`path` with `feTurbulence fractalNoise 0.05 0.05 oct 2` → `feDisplacementMap scale=5`, fill none, stroke
`--scene-paper-edge`, corner stains `radialGradient` of `--scene-paper-stain`; placed around (not over) the
certificate content and the export button.

Guide: `GhostGuide` renders `GhostFigure` (spectre) in its single svg with its own `GhostDefs` (ids from
`useId`) at 96 by 96 (72 below 640 px). The Speech_Glow is a sibling `span aria-hidden data-motion` behind
the `p` (`box-shadow: 0 0 24px <ghost 35%>`, opacity 0.6 to 1 over 6 s); Lights-On renders the Module 2
plain icon and no `span`.

### Scene tokens (amendment)

Added to `tokens.css` as `color-mix(in srgb, ...)` of Base_Tokens only (no new hex literal, the count
stays 7): `--scene-cloud` (`--fog` 70 percent, `--ink`), `--scene-window` (`--ember` 65 percent, `--bone`),
`--scene-shroud-top` (`--ghost` 55 percent, `--bone`), `--scene-shroud-bottom` (`--ghost` 80 percent,
`--fog`), `--scene-socket` (`--ghost` 60 percent, `--bone`), `--scene-firefly` (`--ember` 55 percent,
`--bone`), `--scene-parchment` (`--bone` 8 percent, `--fog`), `--scene-slab` (`--bone` 18 percent, `--fog`),
`--scene-note` (`--bone` 6 percent, `--fog`), `--scene-candle` (`--ember` 14 percent, transparent),
`--scene-scrim` (`--ink` 78 percent, transparent), `--scene-paper-edge` (`--bone` 40 percent, `--fog`) and
`--scene-paper-stain` (`--ember` 10 percent, transparent). The token set of Task 1 already covers sky,
moon, ground, silhouette, stone, moss and mist.

## Data Models

No new persisted or core data model. Module 3 adds presentation-only values, computed every render
from existing `AppState`/`CurrencyView` fields:

- **MistLevel** `{ layerCount, layerOpacity }` — derived from `fogLevel(...)`, not stored.
- **RoamPlan** `{ periodSeconds, delaySeconds, direction }` — derived from `Ghost.id` and the
  Tombstone's `x` slot from `layoutTombstones`, not stored.
- **TombstoneShape** `'rounded' | 'cross' | 'obelisk'` plus crack count and moss side — derived from
  `Tombstone.normalisedDescription`, not stored.
- **Star** `{ x, y, radius, twinkle, periodSeconds }` — derived once from `(VIEW_WIDTH, horizonY)`,
  constant across renders (pure function of fixed inputs), not stored.
- **DissolveCopy** (component-local React state, capped at 3, keyed by a counter) — a transient list
  of `{ key, homeX, homeY }` triggered by `Banished_Set` growing; removed on `animationend` or when
  the 4th arrives (oldest shifted out). Not part of `AppState`.
- **SweepPlayed** (component-local boolean, reset on `start-over`) — whether the Sweep_Ghost has
  already played for the current import; not part of `AppState`, so Requirement 8.8's unchanged-
  reducer rule holds.
- **Sound_Engine** lifecycle (on/off boolean, component-local `useState`) — never persisted (Req
  9.14, 12.5: "SHALL NOT store the Sound state").

Money stays integer minor units with explicit currency throughout (Backdrop/mist/ghosts never touch
money); no Module 3 file performs money arithmetic.

Amendment, presentation-only values (none stored, none in `AppState`):

- **GhostVariant, GhostDepth, DepthLook** from `Ghost.id` and the Module 2 Ghost order; **ghostScalePercent**
  from the existing `Tombstone_Size` (an integer from `layoutTombstones`, not money).
- **EffectTier, EffectBudget** from `(tombstone rows, roaming Ghost count)`.
- **MistLevel** now holds five fields (layer count, layer opacity, Ground_Fog opacity, shaft count, shaft opacity).
- **CalmPlan, FireflyPlan** from `calm` (derived from `guideStateFor(state)` and `lightsOn`), the Fog_Level and the index.
- **The landing fence path** (`ironFencePath`, `barLean`) from its numeric inputs only; the other landing placements are fixed tables in `LandingBackdrop.tsx`.
- **Leaving layers** (component-local set of mist layer indexes that carry `data-calm-leaving`). It is not stored or persisted.
- **AmbientHistory** (engine-local, three tick numbers) and the audio graph nodes (engine-local, closed on `stop()`).

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a
system — essentially, a formal statement about what the system should do. Properties serve as the
bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: [P1] Mist_Table layer count and opacity are bounded and integer-valued

*For all* integers (and non-integer or out-of-range numbers, after clamping), `mistTable(fogLevel)`
returns a `layerCount` that is an integer from 1 to 5 and a `layerOpacity` that is a multiple of
0.001 from 0.04 to 0.44, computed from `(40 + 4 × clamp(fogLevel)) / 1000`.

**Validates: Requirements 4.2, 4.3, 4.5**

### Property 2: [P1] Mist_Table is monotonic in the Fog_Level

*For all* pairs of Fog_Levels `a <= b`, `mistTable(a).layerCount <= mistTable(b).layerCount` and
`mistTable(a).layerOpacity <= mistTable(b).layerOpacity`.

**Validates: Requirements 4.6**

### Property 3: [P1] Mist_Table clamps any input to 0–100, with 0 for a non-number

*For all* numbers (including negative, above 100, non-integer and `NaN`), `mistTable(x)` equals
`mistTable(clampToIntegerRange(x, 0, 100, fallback: 0))`.

**Validates: Requirements 4.4**

### Property 4: [P1] Tombstone_Shape is one of three values and deterministic

*For all* strings, `tombstoneShape(s)` is one of `"rounded" | "cross" | "obelisk"`, and
`tombstoneShape(s) === tombstoneShape(s)` called again with the same string (determinism), and the
value depends only on `shapeHash(s) % 3`.

**Validates: Requirements 3.3**

### Property 5: [P1] Tombstone_Shape and crack/moss choice are stable under letter-case changes to an already-normalised description

*For all* Normalised_Descriptions (already lowercased per Module 2 Requirement 1), re-applying any
case transform that Module 2's normaliser would collapse back to the same string yields the same
`tombstoneShape`, `crackCount` and `mossSide` (the function is exercised directly on the
Normalised_Description; this restates the determinism clause above through Module 2's normaliser,
with a guard that two distinct raw inputs normalising to the same string give the same shape).

**Validates: Requirements 3.3, 13.3**

### Property 6: [P1] Crack count and moss side stay in range

*For all* strings, `crackCount(s)` is 1 or 2, and `mossSide(s)` is `"left"` or `"right"`, each
computed from `shapeHash(s)` by the bit-shift formulas of Requirement 3.5.

**Validates: Requirements 3.5**

### Property 7: [P1] Roam_Plan period and delay stay in range

*For all* `(ghostId, homeX, sceneWidth)`, `roamPlan(...).periodSeconds` is an integer from 12 to 15,
and `roamPlan(...).delaySeconds` is an integer from 0 up to (not including) `periodSeconds`.

**Validates: Requirements 5.7**

### Property 8: [P1] Roam_Plan direction follows the home half of the Scene

*For all* `(ghostId, homeX, sceneWidth)`, `roamPlan(...).direction` is `"right"` when
`homeX < sceneWidth / 2` and `"left"` otherwise.

**Validates: Requirements 5.5**

### Property 9: [P1] Roam_Plan is deterministic and uses no clock or randomness

*For all* `(ghostId, homeX, sceneWidth)`, calling `roamPlan` twice with the same arguments returns
two results with equal `periodSeconds`, `delaySeconds` and `direction` (checked by re-import-free
double invocation in the same test; the "no Math.random/Date/performance.now/raf" half of this
criterion is checked statically by `network-scan.test.ts`'s sibling style, not by this property —
see Testing Strategy).

**Validates: Requirements 5.8**

### Property 10: [P1] Star field has a fixed count, bounded positions and a fixed twinkle subset

*For all* calls with the same `(sceneWidth, horizonY)`, `starField(...)` returns exactly 40 stars,
each with an integer `x` inside `[0, sceneWidth)` and `y` inside `[0, horizonY)`, a `radius` of 1 or
2, exactly 12 of which have `twinkle === true`, and the same field is returned on a second call
(determinism).

**Validates: Requirements 2.3, 2.4**

### Property 11: [P1] Mist_Table Ground_Fog and Light_Shaft fields are bounded and integer-valued

*For all* integers (and non-integer or out-of-range numbers, after clamping), `mistTable(fogLevel).groundOpacity`
equals `(100 + 3 × clamp(fogLevel)) / 1000` (a multiple of 0.001 from 0.100 to 0.400), `shaftCount` is 0 below 70,
2 from 70 to 89 and 3 from 90 to 100, and `shaftOpacity` is 0 when `shaftCount` is 0 and `2 × (clamp − 50) / 1000`
otherwise (0.040 to 0.100).

**Validates: Requirements 4.1, 4.13, 4.15**

### Property 12: [P1] Mist_Table extended fields are monotonic in the Fog_Level

*For all* pairs of Fog_Levels `a <= b`, `groundOpacity`, `shaftCount` and `shaftOpacity` of `a` are less than or
equal to those of `b`.

**Validates: Requirements 4.13, 4.15**

### Property 13: [P1] Effect_Tier never improves when the scene gets larger

*For all* `(rows, ghosts)` and all `rows' >= rows`, `ghosts' >= ghosts`, `effectTier(rows', ghosts')` is not better
than `effectTier(rows, ghosts)` in the order full, reduced, minimal; and for the tiers in that order every cap in
`EFFECT_BUDGET` (layers, churn, shafts, echo ghosts) is less than or equal to the cap of the previous tier.

**Validates: Requirements 4.17**

### Property 14: [P1] mistLayersFor stays within the table count and the tier cap

*For all* tiers and table layer counts from 1 to 5, `mistLayersFor(tier, n)` is an integer, at least 1, at most
`n` and at most `EFFECT_BUDGET[tier].layerCap`, and equals `n` for the tier "full".

**Validates: Requirements 4.7, 4.17**

### Property 15: [P1] Ghost_Variant is one of three values and deterministic

*For all* strings, `ghostVariant(id)` is `"wraith"`, `"spectre"` or `"lady"`, is the same on a second call, and
depends only on `(shapeHash(id) >>> 12) % 3`.

**Validates: Requirements 5.13**

### Property 16: [P1] Ghost_Depth is near for the first Ghost and deterministic for the others

*For all* ids, `ghostDepth(id, 0)` is `"near"`; *for all* ids and orders from 1 up, `ghostDepth(id, order)` is one of
`"far" | "mid" | "near"`, equals `ghostDepth(id, order')` for any other order from 1 up, and depends only on
`(shapeHash(id) >>> 16) % 3`.

**Validates: Requirements 5.7, 5.20**

### Property 17: [P1] ghostScalePercent is bounded, monotonic and hits both ends

*For all* integer sizes (including values outside the range), `ghostScalePercent(size, min, max)` is an integer from
90 to 120, is non-decreasing in `size`, returns 90 at `size = min` and 120 at `size = max`.

**Validates: Requirements 5.21**

### Property 18: [P1] The landing fence path is deterministic and bounded

*For all* integer start positions, spans and heights, `ironFencePath(x0, x0 + span, top, top + height)` returns
the same string on a second call, holds exactly `barCount` closed sub-paths (one `M` and one `Z` per bar, with
`barCount` 0 for an empty span and `floor(span / 22) + 1` otherwise) and contains no `NaN` or `Infinity`; and for
all integer indexes, `barLean(index)` is an integer from âˆ’3 to 3. (Landing redesign: replaces the landing plans.)

**Validates: Requirements 14.17, 13.17**

### Property 19: [P1] Calm_Plan thins the fog and never raises it
_Superseded by owner revision 7: the calm ending keeps the fog, and no `calmPlan` exists. Not tested._

*For all* Fog_Levels and both calm flags, `calmPlan(false, f).effectiveFogLevel` equals the clamped `f`;
`calmPlan(true, f).effectiveFogLevel` is at most 12 and at most the clamped `f`; the value is non-decreasing in `f`;
`mistTable(calmPlan(true, f).effectiveFogLevel).layerCount <= mistTable(f).layerCount`; the Firefly count is 0 when
the flag is off and 12 when it is on; the halo radius is 120 or 200 and the brightness 100 or 125 by the flag.

**Validates: Requirements 15.2, 15.3**

### Property 20: [P1] Firefly plan stays in range and is deterministic
_Superseded by Property 28 (owner revision 7), which adds the Scene height and the twelve bands._

*For all* indexes and scene widths from 360 to 2000, `fireflyPlan` returns `xUnits` from 0 up to but not including
the width, a rise from 80 to 200, a period from 9 to 15 seconds, a delay from 0 up to but not including the period, a
sway from 10 to 20 and a radius of 1.5 to 3 units, and the same result on a second call.

**Validates: Requirements 15.7**

### Property 21: [P1] Impulse_Response is bounded, silent at the start, decaying and deterministic

*For all* sample rates from 22050 to 96000 and seeds, `impulseResponse(sampleRate, seed)` returns two channels of
`round(2.8 × sampleRate)` frames (at most 3 seconds), every sample has an absolute value of at most 1, the first
0.02 seconds are 0, the RMS of the last 0.28 seconds is below 2 percent of the RMS of the window from 0.02 to 0.30
seconds, the two channels differ, and a second call returns equal arrays.

**Validates: Requirements 9.6, 9.20**

### Property 22: [P2] Ambient_Event schedule keeps its gaps and its parity

*For all* simulated runs of 2000 ticks that update the history after each event, odd ticks give no event; two
whispers are at least 3 ticks (6 seconds) apart, two bells at least 15 ticks (30 seconds) and two creaks at least 10
ticks (20 seconds); each of the three kinds occurs at least once; and the same run gives the same sequence.

**Validates: Requirements 9.21, 9.22, 9.25**

### Property 23: [P1] Heartbeat is active exactly above Fog_Level 75 when not calm

*For all* Fog_Levels (integers, and non-integers or out-of-range values after clamping with 0 for a non-number) and
both calm flags, `heartbeatActive(f, calm)` is true exactly when the clamped level is above 75 and `calm` is false.

**Validates: Requirements 9.23, 9.24**

### Property 24: [P2] Every recipe respects the gain, attack, release and length caps

*For all* entries of the typed recipe table (drone, wind, pad, whisper, bell, creak, heartbeat, crossing, banish,
bring-back, calm), the peak gain fraction is at most the cap of its class (Drone and wind 0.3, Ambient_Events 0.45,
Sound_Cues 0.8), the attack is at least 0.01 seconds, the release is at least 0.05 seconds, and the dry length is at
most 2 seconds for a Sound_Cue and at most 6 seconds for an Ambient_Event; and the Master_Gain constant is at most
0.25.

**Validates: Requirements 9.10, 9.11**

### Property 27: [P1] Stage geometry places layers in percent, keeps signs and order, and bleeds only over budget

_For any_ Scene size from 1 to 4000 units, a box that fills the Scene is 0, 0, 100 and 100 percent and every box
scales linearly; a Scene size of zero or a non-number never divides by zero. _For any_ home, the Ghost box is
centred on it with a fixed size of 160 by 170 units. _For any_ distance and layer size, `layerPercent` keeps the
sign and converts back within 0.1 percent of the layer. `riseDelaySeconds` starts at 1.2 seconds, never shrinks
with the order and stays within 4.8 seconds. `isBloodMoon(spent, budget)` is exactly `spent > budget` (a budget
below 1 counts as 1), and more spending never heals the moon.

**Validates: Requirements 20.2, 20.4, 20.5, 20.6**

### Property 28: [P1] Fireflies start inside the Scene, in twelve bands, and stay in range
Added by owner revision 7. _For any_ index and Scene size, `fireflyPlan(index, width, height)` starts the firefly
inside the Scene (`0 <= x <= width`, `0 <= y <= height`), with a rise from 80 to 200, a sway from 10 to 20, a flight
from 9 to 15 seconds, a delay from 0 up to but not including the flight and a radius from 1.5 to 3 in steps of 0.5,
and returns the same plan on a second call. The twelve indexes 0 to 11 start in twelve different twelfths of the
width. A width or height of zero, a negative value or a non-number never breaks the plan. `isCalm` is true only for
the Guide_State "all-banished".
**Validates: Requirements 21.1, 21.2**
### Redundancy check across properties

The shape/crack/moss stability property above restates the Tombstone_Shape determinism property
applied through Module 2's normaliser rather than a distinct computation; it is kept separate only
because Requirement 13.3
names it explicitly as its own test target ("same name in a different letter case gives the same
shape"), but the two share one implementation path and may be collapsed into a single test file
with two `it` blocks rather than two property generators. No other pair of properties above
overlaps: Mist_Table (1–3), Tombstone_Shape family (4–6), Roam_Plan (7–9) and the star field (10)
each test a distinct pure function with disjoint acceptance criteria.

The amendment properties (11 to 24) each test a distinct pure function: the extended Mist_Table fields (11, 12),
the Effect_Tier (13, 14), the ghost helpers (15 to 17), the landing plans (18), the calm helpers (19, 20) and the
audio helpers (21 to 24). The monotonicity test of the new fields (number 12) could share a generator with the
earlier Mist_Table monotonicity test (number 2), but it stays separate so that a regression names the field. The
recipe test (number 24) iterates a finite table and acts as an exhaustive check rather than a search. The ghost
variant and depth tests (15 and 16) share the "depends only on the hash" idea with the tombstone shape test (4)
but test different functions.

PBT does not apply to the remaining Module 3 acceptance criteria (SVG layer order, ARIA attributes,
Sound button text, CSS keyframe shapes, README content): these are rendering, accessibility and
file-content concerns with no meaningful "for all inputs" statement, covered instead by RTL example
tests and node-environment CSS/text tests per the workflow's PBT-applicability rule.

## Error Handling

| Situation | What happens | Requirement |
| --- | --- | --- |
| `mistTable` given a negative, above-100, non-integer or `NaN` Fog_Level | Clamped to 0–100 (0 for non-number), never throws | 4.4 |
| Browser has no `AudioContext`, or `new AudioContext()` throws | `createWebAudioEngine` returns `null`; caller keeps `NULL_ENGINE`, Sound_Toggle stays "Sound: Off", a `aria-live="polite"` (not `role="status"`) message appears | 9.16 |
| User presses Sound_Toggle twice quickly (rapid on/off) | `start()`/`stop()` are idempotent; a second `start()` while started is a no-op, a second `stop()` while stopped is a no-op | 9.3, 9.4 |
| `cue("crossing")` fires less than 8 audio-context seconds after the previous one | Ignored (no node is scheduled) | 9.12 |
| Any `cue(...)` call while sound is off (engine not started) | Ignored | 9.12 |
| `Reduced_Motion` is set and sound is turned on | Wind loop never starts; only `cue("banish")`/`cue("bring-back")` play | 9.15, 11.5 |
| Lights-On turned on while sound is on | `stop()` is called, Sound_Toggle unmounts, no sound plays while Lights-On is on | 9.13 |
| `GraveyardView` unmounts (e.g. "Start over") while sound is on | `stop()` is called in a cleanup effect; the next mount starts with sound off | 9.14 |
| 4th Ghost banished while 3 Dissolve_Copies are still animating | The oldest copy is removed immediately, the new one is added | 6.5 |
| A Ghost is banished mid-roam | The Dissolve_Copy plays at the Ghost's home position, not its current roam position (documented limitation, not a bug) | Open issue 5 (requirements) |
| `Reduced_Motion` is set and a Ghost is banished/brought back/a sweep would play | No Dissolve_Copy, no fade-in, no Sweep_Ghost; the Ghost appears/disappears at once | 6.9, 8.4 (criterion), 11.4 |
| Fresh load with `data-theme="lights-on"` already set on `<html>` by a stale script or hot reload | `AppStateProvider`'s mount effect overwrites it to `"dark"` on first run (state starts `lightsOn: false`) | 1.3 |
| More than 8 unbanished Ghosts exist | Ghosts 9+ (by Module 2 order) keep the bob and Socket_Glow but get no roam wrapper, no echo, no sway and are not animated beyond that | 5.10 |
| Large scene: 3 rows with 5 or more roaming Ghosts, or 7 or more roaming Ghosts | `effectTier` returns "minimal": at most 3 mist layers, no Churn, at most 1 shaft, no Echo_Trails, tatter displacement off | 4.17 |
| 3 rows with 1 to 4 roaming Ghosts, or 2 rows with 5 or 6 | `effectTier` returns "reduced": at most 4 layers, 1 Churn, 2 echo Ghosts | 4.17 |
| Browser without `feTurbulence` or `feDisplacementMap` support | Not polyfilled; the Fog_Sheet filter fails closed (filter ignored, the rect is drawn with its `fill-opacity` as a plain veil) and the ghost keeps its gradient shroud | 4.8, 5.15 |
| Reduced_Motion is set | No SMIL element is rendered, no CSS animation runs, fog and ghosts are static, no bats, no Embers, no Fireflies animation, one-shot sound cues only | 4.18, 11.4, 14.17, 15.11 |
| Reduced_Motion changes while the page is open | `useReducedMotion` re-renders the components; SMIL elements unmount, CSS rules switch at once; `GraveyardView` calls `stop()` when the setting turns on while sound is on, and the toggle returns to "Sound: Off" (the user can turn it on again for one-shot cues only) | 9.15, 11.4 |
| Budget changes while the Calm_State is on | `calmPlan(true, f)` keeps the effective Fog_Level at most 12, so the layer count stays at 1 or 2 | 15.3 |
| Last Ghost banished, then currency changed to one with Ghosts left | Guide_State leaves "all-banished" for the new currency; the Calm_State turns off with the 3 s reverse transition | 15.10 |
| Ghost banished and brought back within 3 s | CSS transitions reverse from their current values; the audio ramps are cancelled and restarted, no click | 15.10, 9.24 |
| Guide_State "graveyard-ready" (no Ghost at all) | No Calm_State; the scene stays in the haunted mood with the mist of the real Fog_Level | 15.13 |
| Stage leaves "summon" | The hero becomes the Compact_Header and drops the Landing_Backdrop; `Flow` scrolls to the top; the Graveyard_View fades in through `div.stage-enter` | 14.8, 14.28 |
| Lights-On turns on while the Landing_Backdrop is drawn | `LandingScreen` stops rendering it at once; the hero stays, in the surface pair | 14.22 |
| "Start over" | The full hero and the Landing_Backdrop come back at once | 14.8 |
| Paste_Button pressed while the textarea is already focused | Focus stays; the browser keeps the box in view | 14.4 |
| `AudioContext.resume()` rejects (autoplay policy) | `onUnavailable` closes the context, toggle back to Off, message of Req 9.16 appears | 9.27 |
| Tab hidden while sound is on | The browser may delay `onended`; the scheduler continues from `currentTime` and never catches up, so no burst of events | 9.25 |
| `setFogLevel` or `setCalm` called while sound is off | Ignored (the NULL_ENGINE and a stopped engine do nothing) | 9.12 |
| Viewport narrower than 640 px | Elements with `landing__extra` are hidden by CSS: 1 bat, 2 Tombstones, 1 jack-o'-lantern and 5 Embers; the badge line hides too | 14.24, 14.2 |
| Contrast over the backdrop: a bright moon near the heading | The Landing_Scrim keeps at least 72 percent `--ink` over the text column; the contrast test uses every scene colour behind the text and the moon for `--bone` | 14.19 |
| `shapeHash` of an empty Ghost_Id | Defined (the FNV-1a offset basis), so `ghostVariant("")` and `ghostDepth("", n)` return valid values | 5.13, 5.20 |
| `ghostScalePercent` with `max <= min` | Returns 90 (no division by zero) | 5.21 |

## Testing Strategy

**Property tests.** fast-check, `numRuns: 100` minimum, one test per Correctness Property above,
tagged in the test body comment as **Feature: 03-atmosphere, Property N: `<property text>`**,
following the Module 2 (`fog.property.test.ts`, `recurring.property.test.ts`) pattern of one
arbitrary per axis.

**Example tests.** `tombstone-shape.test.ts` runs the three CSV sample Ghost names ("Spectral
Streaming", "Gloom Gym", "Moonlight Cloud Storage") through `tombstoneShape`/`crackCount`/`mossSide`
and asserts fixed results; `mist-table.test.ts` runs the ten named Fog_Levels (0, 9, 10, 29, 30, 49,
50, 69, 70, 100) and asserts the exact layer count and opacity at each boundary.

**React Testing Library.** `GraveyardView.test.tsx` gains cases for: the `graveyard__mist` group
count after a Budget change (Req 13.5); `aria-hidden="true"` on every Backdrop/mood group; the
roles and labels of the Scene/Tombstones/Ghosts staying as in Module 2; the Sound_Toggle text and
`aria-pressed`; the Sound_Toggle's absence in Lights-On mode; a Dissolve_Copy appearing after Banish
and its absence under a `matchMedia` mock reporting `prefers-reduced-motion: reduce`; the Sweep_Ghost
playing once per import and not again after a Banish/currency-change/Lights-On toggle, but again
after "Start over"; and a count of `[data-motion]` elements staying within the caps of Requirement 12.2 (100 in the graveyard stages, 88 at the ceiling of the allowance). `SoundToggle`
tests use `SoundEngineContext.Provider` with a `MockSoundEngine` from `SoundEngineContext.testkit.ts`
and assert `start`, `stop`, `cue("banish")`, `cue("bring-back")`, `cue("crossing")` calls, and that no
real `AudioContext` global is touched before the first press (the mock never constructs one; a
separate `web-audio-engine.test.ts` proves the real engine's own lazy construction).

**Audio engine tests.** `web-audio-engine.test.ts` builds a fake `AudioContext`/`OscillatorNode`/
`GainNode`/`BiquadFilterNode`/`AudioBufferSourceNode` (plain objects recording calls; jsdom has no
Web Audio API) and checks: the Master_Gain value and its 0.25 cap; the wind gain at ≤0.3 of Master and
each cue's peak at ≤0.8 of Master; every cue's total scheduled duration ≤2 seconds; the 8-second
"crossing" throttle using a fake `currentTime` that the test advances manually; `stop()` calling
`close()` on the fake context; and that with `reducedMotion: true` the wind loop's gain node is never
started while `cue("banish")`/`cue("bring-back")` still schedule nodes.

**Reduced-motion CSS test.** `tests/graveyard-atmosphere-css.test.ts` (first line
`// @vitest-environment node`) reads every `src/ui/**/*.css` file that contains `animation` or
`@keyframes` and asserts each has a `@media (prefers-reduced-motion: reduce)` block setting
`animation: none` for its animated selectors, that no `@keyframes` block's CSS `animation` duration
on any selector is below 3s except the named one-shot exceptions (dissolve, fade-in, sweep,
`graveyard-ghost-float`'s existing 4s bob is already ≥3s), that no hex colour, no `http` string and no `url(` other than `url(#id)`
appears, the Scene `svg` carries `height: 60vh`, the Landing_Hero rules match Requirement 10.1's
numeric limits, and every `var(--…)` name used is a Base_Token, a Scene_Token or a surface token —
extending the existing `graveyard-css.test.ts` technique (reading CSS as text, since jsdom does not
apply stylesheets or evaluate media queries) to the new files rather than duplicating the Module 2
test.

**Scene token contrast test.** `tests/scene-token-contrast.test.ts` (node environment) computes each
`color-mix(in srgb, X Y%, Z)` Scene_Token result from the Base_Token hex values in-code (a small pure
mixer mirroring `color-mix`'s linear sRGB blend, local to the test file) and checks `--bone` on the
lightest and darkest mixed stone colour reaches ≥4.5:1 via the existing `contrastRatio` from
`src/ui/a11y/contrast.ts`, and that `tokens.css` still has exactly 7 hex literals (extends
`repo-conformance.test.ts`'s existing count check; this new file owns the Scene_Token-specific
contrast math so `contrast-tokens.test.ts` is not edited for Scene_Tokens).

**No-`node:fs` scan.** `tests/no-fs-import.test.ts` (node environment) scans `src/**/*.{ts,tsx}` text
for `node:fs`/`node:path` imports and fails if any exist, catching an accidental Node-only import
landing in `src/ui`.

**Lights-On default test.** Renders `<GraveyardApp />` after setting
`document.documentElement.setAttribute('data-theme', 'lights-on')`, then asserts the attribute reads
`"dark"` once the effect in `AppStateProvider` runs (Requirement 1.3).

**"Req N.M" naming rule.** Every new test title contains the literal tag, e.g. `Req 4.6`, following
Module 1/2 convention.

**Lint unchanged.** `eslint.config.js` is not edited; Module 3 files pass the existing `src/ui/**`
block (network ban, React Hooks rules) with zero changes to the config (Requirement 12.6).

**Owner mutation checks.** Three places get a deliberate-bug review pass during implementation,
mirroring Module 2's technique: (1) `mist-table.ts` — flip a boundary (`<=` to `<` at Fog_Level 10)
and confirm Property 2/example tests fail, then revert; (2) `roam-plan.ts` — swap the direction
condition (`<` to `>`) and confirm Property 8 fails, then revert; (3) `web-audio-engine.ts` — remove
the 8-second "crossing" throttle check and confirm its dedicated test fails, then revert. Recorded as
a task-completion check in the tasks document, not an automated test.

### Testing strategy additions (amendment)

**Property tests.** Properties 11 to 24 above, `numRuns: 100` minimum, one test each, tagged
**Feature: 03-atmosphere, Property N: `<text>`** in the file named after the helper
(`mist-table.property.test.ts` for 11 and 12, `effect-budget.property.test.ts` for 13 and 14,
`ghost-variant.property.test.ts`, `ghost-depth.property.test.ts` for 15 to 17, `fence.property.test.ts`
for 18, `calm-plan.property.test.ts` for 19 and 20, `reverb-ir.property.test.ts` for 21,
`ambient-schedule.property.test.ts` for 22 and 23, `recipes.property.test.ts` for 24). Property 21 uses small
sample rates (22050) in most runs to keep the run time low.

**Example tests.** Fixed Ghost_Ids ("spectral-streaming", "gloom-gym", "moonlight-cloud-storage") for the variant
and depth; `DEPTH_TABLE` values; Mist_Table Ground_Fog and shaft values at the Fog_Levels 0, 69, 70, 89, 90, 100;
`effectTier` at (1, 4), (2, 4), (3, 4), (2, 5), (3, 5), (1, 7); `calmPlan` at the Fog_Levels 0, 12, 13, 100;
`ironFencePath` for an empty and a reversed span;
`ambientEvent` on a fixed tick list; `heartbeatActive` at 75 and 76.

**React Testing Library.** New files `LandingBackdrop.test.tsx`, `LandingHero.test.tsx`, `LandingFlow.test.tsx`,
`SummonPanel.test.tsx`, `PageBackdrop.test.tsx`, `StoneSlab.test.tsx`, `AgedBorder.test.tsx`,
`Fireflies.test.tsx`, `GhostFigure.test.tsx` and appended `03-atmosphere` cases in `GraveyardView.test.tsx`,
`GhostGuide.test.tsx`, `GraveyardApp.test.tsx`, `ImportScreen.test.tsx` and `DeathCertificate.test.tsx`:
the Landing_Backdrop is one `aria-hidden` `svg` with no text, 3 ghosts, 3 bats, 10 Embers, 40 stars and 8
Tombstones, every animated element carries `data-motion` and the summon page holds at most 72; it is absent in
Lights-On and in the Compact_Header, and draws no bat and no Ember under Reduced_Motion; the hero keeps the
toggle first in the Tab order, the Hero_Sample_Button reaches the graveyard in one click inside `div.stage-enter`,
the Paste_Button focuses the textarea, and the Summon_Panel keeps the inline heights of Module 2; the
Calm_State test drives the real reducer to "all-banished" and asserts 12 Fireflies, `data-calm-leaving` on the
extra layers, the unchanged Soul_Score text and guide line, and the restore after Bring back; every Guide_State
shows the follow-up classes (Req 16.8) and none of them in Lights-On; the Ghost figures carry the variant, depth
and scale attributes, 2 sockets, the tatter filter reference, echo wrappers for the first 4 roaming Ghosts under the
"full" tier and none under "minimal"; no element of a Ghost has an opacity above 0.85 (attribute and inline style);
under Reduced_Motion the DOM contains no SMIL element (`animate`, `animateTransform`, `animateMotion`).

**Node-environment tests.** `tests/graveyard-atmosphere-css.test.ts` gains: every Module 3 sheet
that declares `animation` has the `prefers-reduced-motion` block with `animation: none`; the one allowed loop
below 3 seconds is the bat flap (0.7 s, `transform` only, no `opacity`); the CTA glow loop is 5 s; the transition
sheet's one-shot is 0.6 s with `forwards` or `1` iteration; the narrow-viewport rule hides the `extra`
elements; every `var(--...)` name is a Base_Token, a Scene_Token or a surface token. `tests/landing-contrast.test.ts` computes the
Landing_Scrim worst case, the Summon_Panel and issue-note pairs, the Stone_Slab (`--scene-slab`) pairs and the
`--bone` on `--fog` bubble with `contrastRatio` at 4.5:1 or more, and that
`tokens.css` still has exactly 7 hex literals. `tests/atmosphere-assets.test.ts` scans `src/ui` for emoji
code points (the ranges U+1F300 to U+1FAFF, U+2600 to U+27BF), `img` and `image` elements, `data:` URIs and
`url(` that is not `url(#`.

**Audio engine tests.** `web-audio-engine.test.ts` extends the fake `AudioContext` with `ConvolverNode`,
`DynamicsCompressorNode`, `StereoPannerNode`, `ConstantSource`-free silent buffer sources and `resume()`:
the node graph ends in the Limiter with the parameters of Req 9.26; `start()` creates one convolver with a
buffer of at most 3 s; the Drone, wind, whisper, bell, creak, heartbeat, pad and cue peaks stay within the caps of
`recipes.ts`; a manual call of the silent source `onended` advances the tick, schedules a heartbeat only when
`setFogLevel(76)` was called and `setCalm` is off, and starts the next silent source; `setCalm(true)` ramps the
Drone and pad gains as in the recipe and `cue("calm")` stays under 2 s dry length; `stop()` nulls `onended`, stops
all sources and closes the context; no `setTimeout` or `setInterval` call occurs (the test replaces them with
throwing stubs); `resume()` rejecting calls `onUnavailable`; `reducedMotion: true` schedules nothing except cues.

**Mutation checks (owner).** Three more, run by hand after the matching task, in the style of the existing three: flip the
heartbeat boundary (`> 75` to `>= 75`), change the Calm_Plan ceiling (12 to 13), and swap the near and far travel
fractions in `DEPTH_TABLE`; each must make a test fail, then is reverted.

## Traceability

| Requirement | Source file(s) | Test file(s) |
| --- | --- | --- |
| 1 Fresh load starts dark | `src/ui/state/AppStateProvider.tsx` | `tests/lights-on-default.test.ts`, `AppStateProvider` RTL case in `GraveyardApp.test.tsx` |
| 2 Moonlit backdrop | `src/ui/graveyard/Backdrop.tsx`, `Backdrop.css`, `stars.ts` | `GraveyardView.test.tsx`, `stars.test.ts`, `stars.property.test.ts`, `tests/graveyard-atmosphere-css.test.ts` |
| 3 Tombstone texture | `src/ui/graveyard/tombstone-shape.ts`, `GraveyardView.tsx` (stone/crack/moss/RIP markup) | `tombstone-shape.test.ts`, `tombstone-shape.property.test.ts`, `GraveyardView.test.tsx` |
| 4 Mist layers | `src/ui/graveyard/mist-table.ts`, `Mist.tsx`, `Mist.css` | `mist-table.test.ts`, `mist-table.property.test.ts`, `GraveyardView.test.tsx`, `tests/graveyard-atmosphere-css.test.ts` |
| 5 Roaming ghosts | `src/ui/graveyard/roam-plan.ts`, `RoamingGhost.tsx`, `RoamingGhost.css` | `roam-plan.test.ts`, `roam-plan.property.test.ts`, `GraveyardView.test.tsx` |
| 6 Banish/Bring-back effects | `src/ui/graveyard/DissolveCopy.tsx`, `FadeInGhost.css` | `GraveyardView.test.tsx` |
| 7 Guide ghost | `src/ui/guide/GhostGuide.tsx`, `GhostGuide.css` | `GhostGuide.test.tsx` |
| 8 Screen mood | `src/ui/graveyard/SceneMood.tsx`, `SceneMood.css` | `GraveyardView.test.tsx`, `tests/graveyard-atmosphere-css.test.ts` |
| 9 Sound, opt-in | `src/ui/audio/*`, `src/ui/graveyard/SoundToggle.tsx` | `web-audio-engine.test.ts`, `noise-buffer.test.ts`, `GraveyardView.test.tsx` |
| 10 Layout | `src/ui/LandingScreen.css`, `src/ui/graveyard/GraveyardView.css` | `tests/graveyard-atmosphere-css.test.ts`, `LandingScreen.test.tsx` |
| 11 Accessibility and safety | all Module 3 view files | `GraveyardView.test.tsx`, `tests/graveyard-atmosphere-css.test.ts` |
| 12 Performance and privacy | all Module 3 files; `eslint.config.js` (unchanged) | `tests/network-scan.test.ts` (reused), `tests/no-fs-import.test.ts`, `GraveyardView.test.tsx` (motion-budget count) |
| 13 Tests and README | all test files above; `README.md` | `tests/repo-conformance.test.ts` (reused), `tests/scene-token-contrast.test.ts` |
| 4 (strengthened: 4.13 to 4.20) | `mist-table.ts`, `Mist.tsx`, `GroundFog.tsx`, `LightShafts.tsx`, `src/ui/atmosphere/FogSheet.tsx`, `effect-budget.ts`, `use-reduced-motion.ts` | `mist-table.property.test.ts` (P11, P12), `effect-budget.property.test.ts` (P13, P14), `GraveyardView.test.tsx`, `tests/graveyard-atmosphere-css.test.ts` |
| 5 (strengthened: 5.13 to 5.21) | `ghost-variant.ts`, `ghost-depth.ts`, `GhostDefs.tsx`, `GhostFigure.tsx`, `RoamingGhost.tsx` | `ghost-variant.property.test.ts` (P15), `ghost-depth.property.test.ts` (P16, P17), `GhostFigure.test.tsx`, `GraveyardView.test.tsx` |
| 7 (strengthened: 7.1, 7.5, 7.8) | `GhostGuide.tsx`, `GhostGuide.css`, `GhostFigure.tsx` | `GhostGuide.test.tsx` |
| 9 (strengthened: 9.7 to 9.11, 9.15, 9.17, 9.19 to 9.27) | `recipes.ts`, `reverb-ir.ts`, `ambient-schedule.ts`, `web-audio-engine.ts`, `sound-engine.ts` | `reverb-ir.property.test.ts` (P21), `ambient-schedule.property.test.ts` (P22, P23), `recipes.property.test.ts` (P24), `web-audio-engine.test.ts` |
| 14 Landing page (redesign) | `LandingScreen.tsx`, `LandingScreen.css`, `src/ui/landing/*`, `GraveyardApp.tsx`, `ImportScreen.tsx`, `ImportScreen.css` | `fence.property.test.ts` (P18), `LandingBackdrop.test.tsx`, `LandingHero.test.tsx`, `LandingFlow.test.tsx`, `SummonPanel.test.tsx`, `tests/landing-css.test.ts`, `tests/landing-contrast.test.ts`, `tests/no-brand-names.test.ts`, `tests/graveyard-atmosphere-css.test.ts` |
| 15 Calm ending | `calm-plan.ts`, `Fireflies.tsx`, `Calm.css`, `Mist.tsx`, `GraveyardView.tsx`, `web-audio-engine.ts` | `calm-plan.property.test.ts` (P19, P20), `Fireflies.test.tsx`, `GraveyardView.test.tsx`, `web-audio-engine.test.ts` |
| 16 Halloween follow-up states | `src/ui/halloween/*`, `PageBackdrop.tsx`, `ImportScreen.tsx`, `ImportScreen.css`, `DeathCertificate.tsx`, `GraveyardView.tsx` | `SummonPanel.test.tsx`, `StoneSlab.test.tsx`, `AgedBorder.test.tsx`, `PageBackdrop.test.tsx`, `tests/landing-contrast.test.ts`, `tests/atmosphere-assets.test.ts` |

## Risks

1. **Shared blur filter and up to 5 drifting mist layers plus 8 roam wrappers risk exceeding the 80
   `data-motion` cap.** Mitigated by the explicit allowance table in Requirement 12.2 and a dedicated
   RTL test that counts `[data-motion]` elements at the maximum scenario (12 stars twinkling, 5 mist
   layers, 1 moon glow, 1 flicker, 8 roam wrappers + 8 bobs + 8 eye pairs, 3 dissolve copies × 6
   particles = 18, 1 sweep, 1 guide = 63 in the original allowance; the amended allowance of Requirement 12.2 sums to 88 under a cap of 100); any new always-on animated element
   must come out of this budget, not be added on top.
2. **`color-mix(in srgb, …)` browser support.** Flagged already in Module 2 requirements Open issue
   4; this design accepts the same limitation (no fallback for browsers without `color-mix`), noted
   again below.
3. **`graveyard-css.test.ts` forbids `translateX`/`rotate`/`scale(` in `GraveyardView.css` and caps
   its `var(--…)` names to six Module 2 tokens.** The roam animation needs `translateX` and the
   Backdrop needs more Scene_Tokens. Mitigated by moving all new motion and all Scene_Token usage
   into new files (`RoamingGhost.css`, `Backdrop.css`, `Mist.css`, `SceneMood.css`, `GhostGuide.css`)
   that `graveyard-css.test.ts` never reads, leaving `GraveyardView.css` itself touched only for
   Requirement 10's layout rules (which stay within its existing six-token allow-list) — see Open
   issue 2 below for the one case (the layout rule's `height: 60vh`) that needs a token not in that
   list, resolved by keeping that specific rule in a new file too.
4. **FNV-1a hash reuse across two different output shapes.** `src/core/model/ids.ts`'s
   `fnv1a32Hex` returns an 8-hex-digit string; `shapeHash` needs an unsigned 32-bit number for the
   `% 3`/shift arithmetic in Requirement 3. The two are kept as separate small functions (duplicated
   ~10-line hash loop) rather than one parsing the other's hex string back to a number, because
   `src/ui` must not import from `src/core/model` internals not re-exported via `src/core/index.ts`,
   and re-exporting an id-hashing internal for an unrelated visual purpose would widen the barrel for
   no shared benefit.
5. **Web Audio API absence in jsdom.** No real `AudioContext` exists in tests; every audio test
   substitutes a hand-written fake per Module 2's canvas/Image precedent (`certificate-export.testkit.ts`).

6. **Performance of `feTurbulence`.** Turbulence is the most expensive filter primitive: its cost grows with
   the filter area and the octave count, and an animated `baseFrequency` forces a repaint of the whole
   filter region on every frame. Mitigations: at most 2 `baseFrequency` animations in the Scene and 1 in the
   Landing_Backdrop (Req 4.16; the redesigned landing uses none); the other layers move by compositor-friendly `translate` and `scale` of an
   already filtered rect; octave counts of 3 or 4; the Ground_Fog and the grain use a squashed or tiny
   region (the grain is a 256 by 256 tile); the Effect_Tier drops Churn and layers on large scenes. The owner
   checks the frame rate by eye with `npm run dev` after tasks 2, 3 and 5; if a laptop stutters, the first
   fallback is the "reduced" tier caps (a one-line table change in `EFFECT_BUDGET`), the second is setting
   `churnCap` to 0.
7. **Filter cost on large scenes and moving ghosts.** A CSS transform on an ancestor of a filtered ghost can
   make some browsers re-run the filter each frame. Mitigations: one shared ghost filter, `will-change:
   transform` on the roam wrapper (at most 8 wrappers), the "minimal" tier turns the displacement step off, and
   the Ghost_Pocket uses a gradient instead of a filter.
8. **Audio autoplay policy.** Browsers refuse to start audio without a user gesture and may suspend a
   context. The engine creates the context inside the click handler and calls `resume()` there; a rejection
   falls back to the "Sound: Off" state and the message of Req 9.16 (Req 9.27). The landing scene is silent
   (Open issue 19 of the requirements). Browsers may also lower the priority of `onended` in a hidden tab; the
   scheduler never catches up.
9. **Contrast over the backdrop.** Text sits over a busy scene. Mitigations: the Landing_Scrim (86 percent `--ink`
   at the centre, 72 percent at 55 percent of the radius), a dark `text-shadow` on the hero text, the moon in the
   upper right (outside the slice on phones, beside the column on wide screens), and `tests/landing-contrast.test.ts`,
   which lays the scrim floor over every scene colour behind the text (and over the moon for `--bone`).
10. **Many SVG ids on one page.** Four `svg` elements (Landing_Backdrop, Scene, Guide_Ghost, panel textures)
    may each define the same gradient or filter names. Mitigation: ids from `useId` (Req 12.12).
11. **Leaving backdrop and the motion count.** During the 0.6 s transition the leaving backdrop and the Scene
    coexist. The caps of Requirement 12.2 apply to a stable DOM (the count tests wait for the removal, or run under
    Reduced_Motion where the removal is immediate), and the leaving backdrop pauses its animations.
12. **Fractional pixel sizes of the 96 by 96 Guide_Ghost.** The ghost uses a filter inside its own `svg`, so the
    Ghost_Guide stays one `svg` element (Req 7.4) but is heavier than the old icon; only one guide exists per page.

## Decisions

- **D1 — The Lights-On fresh-load fix lives in `AppStateProvider.tsx`, not in `LandingScreen.tsx`.**
  `LandingScreen` keeps its own `useState<Theme>('dark')` untouched (so `LandingScreen.test.tsx`
  stays passing unmodified); `AppStateProvider`'s existing `useEffect` already derives `data-theme`
  from `state.lightsOn` on every render including the first, so Requirement 1.3's "replace that
  value... during the first mount" is already satisfied by the existing effect's first run. No
  reducer change, no new state. This closes Module 2 requirements' Open issue 8 rather than merging
  the two theme sources (which the requirements document explicitly declines to require).
- **D2 — Backdrop, Mist, RoamingGhost, DissolveCopy and SceneMood are separate components/files, not
  inlined in `GraveyardView.tsx`.** Keeps `GraveyardView.tsx` from growing past a readable size and
  lets `graveyard-css.test.ts`'s forbidden-pattern checks stay scoped to the one file they already
  read, per Risk 3.
- **D3 — `shapeHash` is a fresh 32-bit FNV-1a implementation local to `src/ui/graveyard`, not an
  import of `src/core/model/ids.ts`.** See Risk 4.
- **D4 — The Sound_Engine default is a lazily-constructed real engine, exposed through React
  context, not a module-level singleton.** `SoundEngineContext.tsx`'s default value is a factory
  function invoked only on first `start()`, so importing the context module never constructs an
  `AudioContext` (Requirement 9.2) and component tests can override the context value entirely
  without touching any global.
- **D5 — Scene_Tokens are added to `tokens.css` as `color-mix(in srgb, …)` expressions over existing
  Base_Tokens, never as new hex literals**, keeping `repo-conformance.test.ts`'s "exactly 7 hex
  literals" assertion and `contrast-tokens.test.ts` unmodified; stone-top/stone-bottom use `--bone`
  mixed into `--fog` at a ratio chosen so the ≤25% `--bone` ceiling (Requirement 3.8) and the ≥4.5:1
  contrast for `--bone` text on the lightest stone colour both hold (verified by
  `tests/scene-token-contrast.test.ts`, not asserted here as a fixed percentage — the exact mix ratio
  is an implementation-task computation against the real sRGB values).
- **D6 — The dissolve/fade-in/sweep animations target only the decorative copies, never the real
  Ghost/Tombstone DOM nodes that Module 2's tests query by role/label**, so every Module 2 RTL
  assertion about immediate Ghost-count changes after Banish/Bring-back keeps passing unedited (this
  is the mechanism behind Requirements Open issue 5, restated here as the implementation choice).
- **D7 â€” The landing is drawn by `LandingScreen.tsx`; the Page_Backdrop mounts from `GraveyardApp.tsx` (`Flow`).**
  (Landing redesign.) `LandingScreen` receives `compact`, `onTrySample` and `onPasteOwn` from `Flow`, which owns
  `state.stage`, and draws the Landing_Backdrop inside the hero only while it is not compact and its own theme is
  not Lights-On. The scene is `position: absolute` inside the hero, so it scrolls away with the hero and never
  covers the Summon_Panel. `Flow` wraps the Import_Screen in `div.landing-summon` while summoning, renders
  `LandingDetails` after it, wraps the Graveyard_View in `div.stage-enter`, and scrolls to the top when the
  graveyard appears. The Module 0 heading, tagline and toggle keep their texts, and the toggle stays the first
  control, so every `LandingScreen` and `GraveyardApp` test passes unedited.
- **D8 — `shapeHash` stays in `src/ui/graveyard/tombstone-shape.ts`; `src/ui/atmosphere` imports it.** One hash
  function serves tombstone shape, roam plan, ghost variant, ghost depth and the socket period, each using
  different bit ranges of the same value (shape: modulo 3 of the low bits; roam period: low 2 bits; delay:
  `>>> 8`; variant: `>>> 12`; depth: `>>> 16`; socket period: `>>> 20`). The bit ranges are listed here so
  that no two uses collide.
- **D9 — SMIL is rendered only when `useReducedMotion()` is false.** A style sheet cannot stop SMIL, so the
  components do not render `animate` elements under Reduced_Motion (Req 11.4). CSS animation is used wherever
  CSS is enough; SMIL is used only for `baseFrequency` Churn, which CSS cannot animate.
- **D10 — The audio scheduler uses the `onended` event of a silent 2-second source instead of a timer.** It
  keeps the engine free of `setTimeout` and `setInterval`, works with the audio clock, and is testable by
  calling `onended` by hand in the fake context.
- **D11 — Fog uses one filter per layer and a table of parameters, not one shared filter.** Real fog needs
  different seeds, frequencies and slopes per layer; the filter count (7 for fog) is paid for by the higher
  caps of Requirement 12.3 and by the Effect_Tier fallback.
- **D12 — The calm state is derived in the view from `guideStateFor(state)`.** No reducer or `AppState` field
  is added (Req 15.14). Leaving layers are component-local state.
- **D13 — The import panel keeps its inline styles.** `ImportScreen.test.tsx` reads `style.minHeight` of the
  buttons and checks that no element sets `style.outline`, so inline styles stay. Texture comes from a wrapper
  and from CSS properties that the inline styles do not set (`box-shadow`, `text-shadow`,
  `background-image`), and the section's inline background becomes
  `var(--import-panel-bg, var(--surface-bg))`, the only inline change.

## Open issues

1. **Decoration without data meaning (Backdrop, vignette, flicker, sweep).** Steering's
   `design-language.md`/`product.md` "every spooky element must carry data or function" rule
   conflicts with `graveyard.md`'s own "Atmosphere (Module 3)" section asking for exactly this scene.
   **Decision followed:** the Atmosphere steering section governs the Backdrop and mood layer; mist
   (Fog_Level), roaming/eyes (recurring charge), tombstone shape/cracks/moss (deterministic from the
   charge name, so still data-carrying at the level of "this merchant always looks the same"), the
   Guide_Ghost and sound (function) keep data meaning. No requirement or test is changed; this is the
   same resolution the requirements document already states, carried into the design unchanged. The
   owner may instead ask that the sky/moon/trees/fence be removed or made to encode something (for
   example, moon phase tied to Soul Score) — not done here without that direction.
2. **Ghosts "near their tombstone only" and "vertical movement only" (Module 2 Req 10.8, 10.16)
   are superseded by Requirement 5's roam.** Decision followed: the Module 2 bob
   (`graveyard__ghost`, `translateY(-4px)`, 4s) stays byte-for-byte in `GraveyardView.css` so
   `graveyard-css.test.ts` keeps passing unedited; the roam lives in a new wrapper and a new file
   (`RoamingGhost.css`) that test never reads. Module 2's requirements document itself is not edited
   (out of this module's scope boundary); the supersession is recorded here and in Requirements Open
   issue 2. The owner should confirm this is acceptable rather than a requested edit to the Module 2
   requirements wording.
3. **Fog layer opacity 0.7 at Fog_Level 100 (Module 2 Req 10.10) vs. the brief's softer mist look.**
   Decision followed, matching Requirements Open issue 3 exactly: `graveyard__fog` keeps its Module 2
   attributes, math (`fogOpacity`, unchanged, still reaching ≥0.6 at 100) and position in the DOM
   (before every `graveyard__epitaph`), recoloured from `--bone` to `--scene-mist` (a Scene_Token);
   the "thin at low fog" visual comes from the separate `graveyard__mist` layers (0.04 at Fog_Level
   0). No test is edited. The owner may instead ask to lower Module 2's 0.6 floor, which would need a
   Module 2 requirements and test edit — not done here without that direction.
4. **Exactly 7 hex literals in `tokens.css`.** Resolved by Decision D5: no new hex literal is added;
   Scene_Tokens are `color-mix` expressions. `tests/scene-token-contrast.test.ts` is the new place
   that proves the resulting colours meet contrast, since `contrast-tokens.test.ts` only reads literal
   hex tokens. Browsers without `color-mix` support see unstyled (initial-value) fills for the
   Scene_Token-dependent rules; this is accepted the same way Module 2's Open issue 4 accepted it,
   and is not polyfilled (no new dependency, Requirement 12.6).
5. **`graveyard-css.test.ts`'s forbidden-pattern and six-token allow-list scope only
   `GraveyardView.css`.** Resolved by Decision D2: every new animation and every new Scene_Token
   lives in a new CSS file (`Backdrop.css`, `Mist.css`, `RoamingGhost.css`, `FadeInGhost.css`,
   `SceneMood.css`, `GhostGuide.css`) that this existing test never reads, so it keeps passing
   unedited. `GraveyardView.css` itself gains only the Requirement 10 layout rules; if any of those
   needs a token outside its current six-token list (none are expected to, since layout rules are
   geometry, not colour), that rule moves to a new file too rather than widening the existing test's
   allow-list silently.
6. **README staleness.** The checked-in `README.md` still describes a Module 0/1-only state ("The
   graveyard and banishing features do not exist yet"). Requirement 13.13 requires listing every
   Module 3 file and `tests/repo-conformance.test.ts`'s "lists only paths that exist" check requires
   every listed path to be real. This design assumes Module 2's own README update (adding its file
   list and the "does not exist yet" sentence's removal) lands before or together with Module 3's
   README task, exactly as Module 2's design made the same assumption about Module 1/0. If Module 2's
   README update has not landed when Module 3's README task runs, that task must do both updates
   together rather than building Module 3's list on top of stale Module 0/1 text.
7. **CSV sample April data (Module 2 design's Sample data change section).** Not in this module's
   scope boundary (`src/samples` is untouched here); flagged only so the owner is aware Module 3's
   "scary first impression" goal depends on Module 2's fog fix having landed, since a near-zero
   Fog_Level at fresh load would also make the new Mist_Layer-1-of-5 look barely different from
   Module 2's flat fog rectangle. No action taken in this design.
8. **Compact hero versus full-viewport backdrop (Requirements 10.1 and 14).** Superseded by the landing redesign:
   the owner chose a full-screen hero with the scene inside it and a one-click Hero_Sample_Button, and the hero
   shrinks to the Compact_Header when the Stage leaves "summon". Requirements Open issue 12.
9. **Decoration without data meaning, again (landing, bats, embers, fireflies, panel textures).** Decision
   followed: the owner brief and the "Atmosphere (Module 3)" steering section govern; the landing is silent.
   Same as Requirements Open issues 1 and 14.
10. **Loops below 3 seconds and the 3-flashes-per-second rule.** Decision followed (landing redesign): no loop of
    any kind is below 3 s; the bats glide without a wing flap, and the landing flickers (Bank_Crypt light 7 s,
    lantern faces 5 s) change opacity smoothly with 2 keyframes. Requirements Open issue 15.
11. **Master_Gain, `url(` and caps.** Master_Gain 0.25 (was 0.2), `url(#id)` allowed (was no `url(`), 12
    Scene filters (was 3), 100 and 72 animated elements (was 80). The old 80 did not match its own allowance
    (63). Requirements Open issues 16 and 17.
12. **Module 2 Requirement 13.9 (Import_Screen uses only the surface pair).** Superseded in the dark theme by the
    Summon_Panel of Req 16.2 (landing redesign); the base rules of `ImportScreen.css` stay in the surface pair, so
    Lights-On is unchanged, and every dark pair is in the contrast test (D13).
13. **Ghost order for "near".** The first Ghost in the Module 2 order is always "near" (Req 5.7, 5.20) so that a
    full-width crossing exists every 15 s. This makes the first Ghost's look depend on order, not only on its id.
    Decision followed; the alternative (depth from the id only) would allow a scene with no near ghost.
14. **Calm state and the guide state names.** The Calm_State uses `guideStateFor(state) === 'all-banished'`
    as the single source of truth. `all-banished` is true only when at least one Ghost exists and every Ghost
    of the selected currency is banished, so a data set without Ghosts never calms (Req 15.13).
15. **The Death_Certificate on screen versus the export.** The Aged_Border is screen only. If the owner wants it
    in the exported PNG, `certificate-export.ts` and Requirement 12.9 change (Module 2 scope, not done here).
16. **Browser support.** `color-mix`, `feTurbulence` and SMIL need a current browser; there is no polyfill and no
    fallback beyond the plain veil and gradient described in the error table (Requirements Open issue 4).
