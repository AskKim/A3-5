SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Tap targets and contrast at phone width — keeper build, 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

Shape 21 look job: **68 enabled controls are under 44 px on one side** across the five keeper screens measured at 390 × 844 (Home, Herd, Pedigree, Tasks, Settings), and **1 contrast item fails** (3.83:1 below the 4.5:1 floor). No app code changed. Build stamp: keeper build `assets/index-FBTcXqBv.js`, commit `629ddbf3`, `dev: false`.

**Fix landed:** `TAP-AND-CONTRAST-PHONE-FIX-1` landed in `61e4b7425`. Its fresh 390 × 844 re-walk shows **0 enabled controls under 44 px and 0 contrast failures**. The numbers below are the before-fix record for build `629ddbf3`.

**How it was measured:** the production keeper build from `npm run build` on fresh `origin/main` `629ddbf38`, served from `dist/` and driven in headless Chromium 159 with Playwright at 390 × 844, `deviceScaleFactor: 2`, `isMobile: true`, `hasTouch: true`, service workers blocked. Workspace: a fresh Rabbit workspace with the sample herd (293 sample animals, 327 records, 11 active rabbits on Herd with 7 shown). No animal or record was edited. Screens: Home (All Species), Herd list, Pedigree tree, Tasks list, Settings with all 6 closed sections opened. Zero console or page errors; no screen scrolls sideways (390/390).

**Controls a thumb would miss, worst screen first:** Settings 36, Tasks 13, Herd 12, Pedigree 5, Home 2. Most are inputs/selects outside the 44 px touch floor, 24–32 px checkbox label boxes, 32–36 px icon-only buttons and one 110 × 13 px link.

**Contrast:** one failure — on Pedigree, the `Doe` sex label on the selected subject card `Cinnamon Hollow Ember` is `#c88265` on effective `#293c2e` (selected card fill over the `#0f1611` canvas), **3.83:1** at 10 px / 500 weight, floor 4.5:1. The other seven `Doe` labels on unselected cards are 5.98:1 and pass. Every other text node, placeholder (8 measured, 4.54:1), and icon (97 measured) passes.

## PART 2 — FOR AI / DEVELOPERS

- **Build / tip:** `origin/main` `629ddbf38`; `dist/build.json` entry `assets/index-FBTcXqBv.js`, commit `629ddbf3`, `appVersion` `0.1.0-alpha.3`, `dev: false`.
- **Method:** rendered controls matching `button, a[href], input, select, textarea, summary, [role=button|link|tab|switch|checkbox|radio|menuitem|option], [contenteditable=true]`, visible and enabled; checkbox/radio measured by its wrapping label when larger; skip link and `.sr-only` excluded; disabled controls excluded (2 on Home: `Move Rabbit up`, `Move Rabbit down`, both 28 × 44 px, listed here so nothing is hidden). Fails when width or height < 44 px. Contrast from computed colours composited over the ancestor background chain (canvas sRGB conversion for `oklab()` colours), normal text floor 4.5:1, large text 3:1, icons 3:1.
- **Totals:** 233 visible enabled controls measured; 68 distinct controls under 44 px. 750 text nodes, 8 shown placeholders (9 placeholder inputs), 97 icons measured; 1 text contrast failure, 0 placeholder failures, 0 icon failures.

### Tap targets under 44 px, by screen

Sizes are rendered CSS pixels at 390 × 844 with touch emulation. `×N` means the same label and size repeated N times. Labels are the exact accessible/visible names.

#### Home — All Species — 2 controls

- **36 × 44 px** — button: `Close device capability notice`
- **28 × 44 px** — button: `Close Rabbit memo reminder`

#### Herd — list — 12 controls

- **271 × 38 px** — select: `Species:`
- **366 × 42 px** — text input: `Search Rabbit by name, Ear Tattoo, breed, variety`
- **257 × 42 px** — select: `Sort herd list`
- **284 × 42 px** — select: `Herd breed view`
- **138 × 24 px** — checkbox: `Select All Shown (7)`
- **40 × 24 px** — checkbox (×7): `Select Cinnamon Hollow Ember`; `Select Copper Creek Crimson Clover`; `Select Copper Creek Firestorm`; `Select Copper Creek Rabbitry Ember Cross`; `Select Copper Creek Rabbitry Ivy`; `Select Copper Creek Rabbitry Regent`; `Select Copper Creek Rabbitry Tansy`

#### Pedigree — tree and controls — 5 controls

- **271 × 38 px** — select: `Species:`
- **332 × 42 px** — select: `Select Rabbit Subject`
- **37 × 44 px** — button: `Fit`
- **34 × 44 px** — button (×2): `Zoom out pedigree`; `Zoom in pedigree`

#### Tasks — list — 13 controls

- **271 × 38 px** — select: `Species:`
- **81 × 30 px** — select: `Last 35 days 60 days`
- **40 × 44 px** — button: `All`
- **32 × 44 px** — button (×10): `Complete Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover (Overdue)`; `Delete Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover`; `Complete Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Delete Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Complete Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Delete Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Complete Rebreed Readiness Check: Copper Creek Crimson Clover`; `Delete Rebreed Readiness Check: Copper Creek Crimson Clover`; `Complete Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Delete Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firestorm)`

#### Settings — all sections open — 36 controls

- **324 × 42 px** — text input (×2): `Farm / Rabbitry Name`; `Breeder Name (for Pedigrees)`
- **290 × 38 px** — input (×5): `Street Address`; `City / State / Region`; `Phone Number`; `Inquiry Email`; `Website / Public Link`
- **141 × 38 px** — input (×2): `ZIP / Postal Code`; `Country`
- **324 × 42 px** — select (×4): `Default Primary Species`; `Pinned Startup Landing Page`; `Report Currency`; `Image Optimization Profile`
- **324 × 32 px** — checkbox: `Show condensed 4-square summary strip on Home and Species pages`
- **324 × 24 px** — checkbox: `Show show-breeder terms (ARBA)`
- **36 × 36 px** — colour input (×5): `Primary Action Fill`; `Warm Copper / Dam Chip`; `Sire / Male Accent`; `Page Background`; `Card & Panel Surface`
- **294 × 36 px** — select (×2): `Entries name animals by` (`Animal name` / `Number / tattoo` / `Full name and number`); `Pairing order` (`Either — read the sexes` / `Sire first` / `Dam first`)
- **268 × 32 px** — checkbox: `Include tasks auto-generated from new breeding events`
- **268 × 24 px** — checkbox (×2): `Include manually created tasks`; `Include configured species / herd prefix`
- **294 × 40 px** — time input: `Scheduled local time on due date`
- **294 × 24 px** — checkbox: `Calendar event with an alarm`
- **144 × 28.7 px** — checkbox (×7): `At scheduled task time`; `15 minutes before`; `30 minutes before`; `1 hour before`; `2 hours before`; `1 day before`; `2 days before`
- **294 × 32 px** — checkbox: `Include animal name in titles (uncheck to show ID only)`
- **110 × 13 px** — link: `Privacy and data map`

### Contrast failures

| Screen | Item | Foreground | Background | Ratio | Floor | Size / weight |
| --- | --- | --- | --- | ---: | ---: | --- |
| Pedigree — selected subject card `Cinnamon Hollow Ember` | `Doe` sex label | `#c88265` | `#293c2e` (selected card fill over `#0f1611`) | **3.83:1** | 4.5:1 | 10 px / 500 |

No other text, placeholder or icon contrast failure was found on the five screens. The seven unselected `Doe` labels use `#c88265` on `#0f1611` (5.98:1) and pass.

### Not proved

A real phone or thumb, a screen reader, other themes, focus/hover/active colours, the hidden modules omitted from the keeper build, Tasks with the add form open, and the other screens outside the five named here.

## Checks

- `npm run verify:gates` — PASS (every gate in this half is green); `verify:coverage` NOT run (docs-only change, CI-owned).
- `npm run audit:docs -- --check` — PASS (0 findings); `npm run verify:agent-doc-links` — PASS; `npm run verify:wire` — PASS; `npm run verify:wire-index` — PASS; `npm run verify:landing-tree` — PASS; `git diff --check` — clean.
- `node prompts/preflight/uni/scripts/gen-preflight.mjs` — PASS (manifest valid, 31 steps); `npm run preflight:lint` — PASS.
- `npm run check:doc-index -- --dry-run` shows no missing row for this page; its 4 missing `docs/agent/README.md` rows and 8 `COVERAGE_DARK_LINES.md` rule links are pre-existing and untouched.
- No source, test, gate, ceiling, budget, prompt or live-repo file changed. `npm run build` and the browser gates were not re-run for this docs-only page; the measurement ran against the keeper build named above.

## Housekeeping

- **Removed:** scratch measurement/probe scripts and result JSON under `/tmp` (`/tmp/measure-a35.cjs`, `/tmp/probe-*.cjs`, `/tmp/tap-contrast-result.json`, `/tmp/pedigree.png`, `/tmp/serve-a35.mjs`, `/tmp/serve-a35.log`, `/tmp/serve-a35.pid`), the local static server, the temporary queue branch after it lands, and Playwright's downloaded browser/libraries in the home cache (outside the repo).
- **Kept:** this state page, its README rows and the wire entry. No closeable test data was created in the repo (the sample workspace lived only in the throwaway browser profile).
- **Why:** the measurement left no tracked scratch, worktree, claim or test data; only the durable record stays.

## Next job

Fix job `TAP-AND-CONTRAST-PHONE-FIX-1` already landed in `61e4b7425`; its fresh re-walk shows 0 controls under 44 px and 0 contrast failures. No next job remains; no gate or budget changed.
