SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — accept each Getting Started card's default from above the fold

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**Author:** Casey. **Branch:** `fix/getting-started-accept-default-2026-12-15`, cut from fresh
`origin/main` `a0df87b16` (which includes the welcome-back merge `e78ab37c4`), merged with fresh
`origin/main` `f0a48f41d` in `ed421c8d7`, then with fresh `origin/main` `af221978c` in `79d9a5fa6`.
**Code commit:** `57622b115`. **Status:** branch work and proof done on the final merged tree;
landing is recorded on `docs/agent/team/LANDED.md` by the merge train. No ceiling, budget, gate or
deploy file changed.

### The request

Kim asked on **2026-12-15** that each Getting Started card offer a way to accept that card's
default from above the fold, preferably at the top right of the card, so a keeper who is happy with
the defaults does not have to read and scroll the whole list. The optional choices must stay
visible below for anyone who wants them.

### Before: what the screen offered

Walked as a first-time keeper with nothing set up, on the fresh `main` build at **390 × 844** and
**1280 × 900** in headless Chromium. Each card had one bottom action; the default could only be
accepted by reaching that action.

| Card | Heading | What the keeper must do to accept the default | Before 390 × 844 accept control | Before 1280 × 900 accept control |
| --- | --- | --- | --- | --- |
| 1. Farm | `Name your farm` | Leave `Name` blank so setup keeps `My Workspace`, then press `Continue` at the card bottom | `Continue` at x 243.7, **y 611**, height 44, bottom 655 — above the 844 fold | `Continue` at x 886.7, **y 539.5**, height 44, bottom 583.5 — above the 900 fold |
| 2. Species | `Choose your species` | Leave only `Rabbit` selected (1 of 11), then scroll to `Continue` at the card bottom | `Continue` at x 243.7, **y 1232.5**, height 44, bottom 1276.5 — **below the 844 fold** (page 1480 high) | `Continue` at x 886.7, **y 1161**, height 44, bottom 1205 — **below the 900 fold** (page 1988 high) |
| 3. Records | `Choose how to start` | Leave `Explore with a sample herd` (`Recommended`) selected, wait for the sample count (293 animals, 327 records across 1 species), then press `Finish setup` at the card bottom | `Finish setup` at x 228.4, **y 844.28**, height 44, bottom 888.28 — **0.28 px below the 844 fold** (page 1091 high) | `Finish setup` at x 871.4, **y 667.5**, height 44, bottom 711.5 — above the 900 fold |

The card headings sat at y 402.5 (390 × 844) and y 347 (1280 × 900). At 1280 the Species step alone
needed scrolling to reach its accept control; at 390 the Species and Records steps both required
scrolling, and the Records `Finish setup` button sat just below the phone fold. A main landing
merged during this job (`af221978c`, SETUP-HEADING-STACK-1) later removed the second `Name your farm`
heading on step 1 and kept one page heading plus the explanation sentence; the after layout below
keeps that change and places the Farm control in the explanation sentence's row.

### After: the top-right accept-default controls

Each card now has one compact control in its top row at the top right, 44 px tall, 1 px inside the
card's top and right border. On Species and Records it shares the heading row; on Farm it shares the
row with the step 1 explanation sentence. It sits at **y 402.5** at 390 × 844 and **y 347** at
1280 × 900, both far above the fold, and is before every optional input in the card.

| Card | Control words | What it accepts and nothing more | After 390 × 844 box | After 1280 × 900 box |
| --- | --- | --- | --- | --- |
| 1. Farm | `Use My Workspace` | Sets the name to the default `My Workspace` (clears a typed name) and moves to Species. Species and start mode stay as they were. | x 228.2, **y 402.5**, width 122.8, height 44, bottom 446.5 — above fold, beside the step 1 explanation sentence | x 871.2, **y 347**, width 122.8, height 44, bottom 391 — above fold, beside the step 1 explanation sentence |
| 2. Species | `Use Rabbit` | Resets to the default `Rabbit` only and moves to Records. The farm name and start mode stay as they were. | x 271.4, **y 402.5**, width 79.6, height 44, bottom 446.5 — above fold | x 914.4, **y 347**, width 79.6, height 44, bottom 391 — above fold |
| 3. Records | `Use sample herd` | Sets the start mode to the default sample herd and finishes setup. The farm name and chosen species stay as they were. When the sample cannot fit this device, the default is the empty workspace and the control says `Use empty workspace`; while the sample count is still being built the control is disabled. | x 241.5, **y 402.5**, width 109.5, height 44, bottom 446.5 — above fold | x 884.5, **y 347**, width 109.5, height 44, bottom 391 — above fold |

The words name the default choice, not `Skip setup`: a keeper sees exactly what the control accepts.
Nothing is removed: the `Name` field, all 11 species checkboxes, and all three start-mode radios
remain visible and editable below the control. `Use My Workspace`, `Use Rabbit`, `Use sample herd`
and `Use empty workspace` are short, plain, and put no blame on the keeper.

### Browser proof

Method: keeper build from this branch, base `/`, served through the chat preview hostname in
headless Chromium (Freebuff Preview Playwright), one fresh browser context per width at
**390 × 844** and **1280 × 900**, with the signed-in preview cookies copied in and no existing site
data. This is a fresh first-run workspace and **not a real phone**.

At both widths:

- **Farm:** measured `Use My Workspace` at the box above, typed `Copper Creek` in `Name`, pressed
  `Use My Workspace`, and reached `Choose your species`. Pressed `Back`; the `Name` field was empty,
  so the default `My Workspace` was accepted, and the field was still editable.
- **Species:** measured `Use Rabbit` at the box above, selected only `Goat` by unchecking `Rabbit`
  and checking `Goat`, pressed `Use Rabbit`, and reached `Choose how to start`. Pressed `Back`;
  `Rabbit` was checked and `Goat` was unchecked. The 11 checkboxes were still on the screen, and
  the farm name was still at its default.
- **Records:** measured `Use sample herd` at the box above; all 3 radio choices were present with
  the sample herd checked. Selected `Add your first animal` (empty workspace), then pressed
  `Use sample herd`. Setup finished and left Getting Started on `/`; the workspace header read
  `My Workspace — All Species` and the page said
  `Workspace ready — sample herds loaded for Rabbit.` The selected empty mode was not kept, and
  the farm name and species remained as the earlier cards left them.
- The over-budget label `Use empty workspace` and the disabled pending state are covered by render
  tests.

Screenshots under `docs/agent/state/getting-started-defaults-2026-12-15/`:

- [`390x844-farm.png`](./getting-started-defaults-2026-12-15/390x844-farm.png) — `Use My Workspace`
  at the top right of the Farm card, beside the step 1 explanation sentence.
- [`390x844-species.png`](./getting-started-defaults-2026-12-15/390x844-species.png) — `Use Rabbit`
  at the top right of `Choose your species`, with the 11 choices below.
- [`390x844-records.png`](./getting-started-defaults-2026-12-15/390x844-records.png) — `Use sample herd`
  at the top right of `Choose how to start`, with all three modes below.
- [`1280x900-farm.png`](./getting-started-defaults-2026-12-15/1280x900-farm.png) — desktop Farm card.
- [`1280x900-species.png`](./getting-started-defaults-2026-12-15/1280x900-species.png) — desktop Species card.
- [`1280x900-records.png`](./getting-started-defaults-2026-12-15/1280x900-records.png) — desktop Records card.

### Tests and checks

- **Red-first:** before the implementation, the new tests failed **6 of 20** on
  `src/components/__tests__/gettingStarted.render.test.tsx` (14 passed). After the fix, **20 of 20**
  passed on that file; after merging fresh main's added step 1 heading test, **21 of 21** passed on
  the final merged file.
- The six new tests cover:
  1. the accept-default control sitting in each card's heading row before every optional choice at
     390 × 844 (with the measured browser proof above for the actual fold);
  2. `Use My Workspace` resetting a typed name and leaving species and start mode as they were;
  3. `Use Rabbit` resetting a Goat-only selection to Rabbit only and leaving the farm name and start
     mode as they were;
  4. `Use sample herd` finishing with the sample mode and leaving the farm name and species as they
     were;
  5. every optional choice — the name field, all 11 species checkboxes, all three start-mode radios
     — still present and usable after accepting defaults;
  6. the honest `Use empty workspace` label when the device cannot hold the sample herd.
- Wider focused run for this change: **4 files, 96 tests passed** on the final merged tree, adding
  `welcomeBack.render.test.tsx` (6), `componentsScreenResiduals.test.tsx` (48) and
  `firstRunDeepLinks.render.test.tsx` (21).
- `npx tsc --noEmit`: exit 0.
- `npm run build`: exit 0.
- `npm run verify:chunks`: PASS — 108 chunks, 630 static edges, 0 cycles, largest code chunk
  372 KiB (`index-CqTIb-TI.js`), precache 128 entries / 4,371 KiB, boot 25 chunks / 1,212 KiB.
- `npm run verify:bundle-budget`: PASS for both keeper (base `/`) and dev preview (base `/A3-5/`).
- `npm run verify:audit-budget -- --build`: PASS on the final merged tree — all-modules build 136
  chunks, 5,308 KiB against the derived 5,649 KiB ceiling (340.3 KiB spare).
- `npm run verify:gates`: PASS after `npm run knowledge:write` refreshed the generated inventory.
- `npm run audit:docs -- --check`: PASS.
- `npm run verify:wire` and `npm run verify:wire-index`: run after the wire entry (see landing
  record).

### Room

Keeper build, base `/`, on the final merged tree. The entry chunk is **379,718 B**
(`index-D1OLEa5Q.js`): before this fix on the branch base `a0df87b16` it was `index-BOlaeqxM.js`
380,092 B; after merging fresh `origin/main` through `af221978c` it is 379,718 B. The unchanged
ceiling is **380,928 B (372 KiB)**, so the measured room is **836 B** before and **1,210 B** after;
this fix adds **0 B** to the entry chunk, and fresh main's own changes account for the 374 B
difference. (The earlier 891 B headroom was measured before other landed main changes moved the
entry.)

The Getting Started route chunk moves from **21,382 B** (`GettingStartedScreen-Hd0u4zYQ.js`) on the
branch base to **22,171 B** (`GettingStartedScreen-NOnwsFW_.js`) on the final merged tree. Our
accept-default code adds **710 B** (measured 21,382 → 22,092 B before the later main merge); fresh
main's SETUP-HEADING-STACK-1 change accounts for the rest of the final 22,171 B. All of it stays
inside the existing lazy route chunk, with no new chunk.

- Chunk count is **107** and static edges are **626** on the final merged tree (108 / 630 before the
  later main merge); boot stays **25 chunks / 1,212 KiB** and largest code chunk is 371 KiB
  (`index-D1OLEa5Q.js`).
- Precache is **127 entries** on the final merged tree (128 before the later main merge);
  `verify:chunks` reports 4,370 KiB (the Vite build reports 4,367.09 KiB).
- No ceiling, budget, gate or deploy file was changed.

### What waits, and next exact step

- **Phone check OPEN:** this proof is headless Chromium at 390 × 844 and 1280 × 900, not real Chrome
  on Android.
- **Landing:** record `fix/getting-started-accept-default-2026-12-15` on
  `docs/agent/team/LANDED.md`; the merge train lands it.
- **Pages deploy:** the earlier red note is dropped. The live preview is green now; this job touched
  no deploy file.

### Files touched

- `src/components/GettingStartedScreen.tsx`
- `src/components/__tests__/gettingStarted.render.test.tsx`
- `src/components/README.md`
- `docs/agent/state/getting-started-defaults-2026-12-15.md` (this page)
- `docs/agent/state/getting-started-defaults-2026-12-15/*.png` (6 screenshots)
- `docs/agent/findings/STORAGE_CLEARED_DIALOG.md`
- `docs/README.md`
- `docs/agent/team/LANDED.md`
- `docs/agent/team/wire/casey.md`, `docs/agent/team/wire/INDEX.md`
- generated `MODULES.md`, `KNOWLEDGE_BASE.md`, `AGENT_READING_MAP.md` and any refreshed generated
  inventory blocks

## PART 2 — FOR AI / DEVELOPERS

- **Single component.** All work stays in `src/components/GettingStartedScreen.tsx`; `src/App.tsx`
  and boot/entry files are untouched.
- **Markup.** The card top row is `<div className="flex items-start justify-between gap-2">`
  holding either the existing `<h2>` on steps 2–3 (same ref, focus and `stepHeading`) or main's
  step 1 explanation sentence on step 1, plus one `<button type="button" data-accept-default="">`
  with `min-h-[44px]`, `shrink-0` and `max-w-[55%]`, aligned right by `justify-between`. Optional
  form content remains below in DOM order. This is what makes the control at the top right without
  any layout-only hidden controls, while keeping main's one heading on step 1.
- **Handlers.** `acceptCardDefault` branches on `step`: step 1 sets `workspaceName('')` and
  `setStep(2)`; step 2 sets `selected` to `defaultSpeciesNames(profiles)` and `setStep(3)`; step 3
  sets `mode` to `defaultMode` and calls `finish(defaultMode)`. The other cards' state is never
  touched by the accepted card's handler.
- **Default helper.** `defaultSpeciesNames(profiles)` holds the same Rabbit-first fallback the
  initial `selected` state used, so the initial selection and `Use Rabbit` cannot drift.
- **Honest labels.** `acceptDefaultLabel` is `Use ${DEFAULT_WORKSPACE_NAME}` on step 1,
  `Use ${defaultSpeciesNames(profiles)[0]}` on step 2, and `Use empty workspace` when
  `sampleOverBudget || sampleUnmeasurable` on step 3, otherwise `Use sample herd`. The step 3
  control is disabled while `estimatesPending` or `selected.length === 0` or `busy`; steps 1 and 2
  are disabled only while `busy`. This names the fallback default instead of silently choosing it.
- **No new module or chunk.** The added code is in the lazy Getting Started route chunk; the entry
  chunk stays at 380,092 B. No imports, dependencies, settings fields or storage shape changed.
- **Test shape.** Render tests stub `window.innerWidth`/`innerHeight` to 390/844 and assert the
  heading-row parent and DOM-before-input order because jsdom has no layout; measured browser boxes
  live in the table above and in the state page's proof section. The over-budget test uses the same
  `DeviceCapabilityController` fixture pattern as `componentsScreenResiduals.test.tsx`.
