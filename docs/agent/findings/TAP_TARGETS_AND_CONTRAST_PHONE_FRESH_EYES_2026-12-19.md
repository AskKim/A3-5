SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Tap targets and contrast at phone width — fresh eyes (shape 21, 2026-12-19)

**Last-Edited Timestamp:** 2026-12-19

**Base:** fresh `origin/main` `cd876c1aa` (fetched 2026-12-19). Main moved from
`8390e2cad` to `cd876c1aa` before measurement; the audit build and every number below were
measured on `cd876c1aa`.

**Build walked:** `npm run build:audit` on `cd876c1aa`; `dist/build.json` entry
`assets/index-D9bGO2_E.js`, app version `0.1.0-alpha.3`, built
`2026-12-19T12:46:57.161Z`, `dev: false`; `dist/hidden-omitted.json` is
`{"omitted":[],"auditBuild":true,"devPreview":false,"stubs":[]}`. A fresh copy of `dist/`
served from `127.0.0.1:3015`.

## PART 1 — FOR HUMANS

**The short answer: 0 breaks.** At 390 × 844 in headless Chromium, with mobile/touch emulation
on, the eight requested keeper screens — plus the hidden Personal Journal route as an extra —
have **no enabled control under 44 × 44 CSS px** and **no enabled text, placeholder or icon
below its contrast floor**.

- **Tap targets:** 384 enabled controls across the 8 keeper screens (411 with Personal
  Journal). **0 are under 44 × 44 px and 0 are under 24 px.** Every one of the 384 measures
  at least 44 px wide and 44 px tall. The 4 disabled controls (Home reorder buttons and Bench
  save buttons) also all meet 44 × 44; they are not needed to pass, but none is a small thumb
  target either.
- **Text contrast:** 1,413 text nodes, 27 placeholders and 266 icons across the 8 keeper
  screens (1,461 / 28 / 284 with Personal Journal). **0 enabled pairs are under 4.5:1 for
  normal text, or 3:1 for large text and icons.** The lowest enabled pairs are white on the
  terracotta button (`#ffffff` on `#aa6548`) at **4.50:1** and terracotta badges/placeholders
  at **4.54:1**. No measured text sits on a gradient or image.
- **Disabled-only pairs under the floor:** the only pairs under 4.5:1 are on disabled
  controls. They are named below with ratios and lines; WCAG exempts inactive controls, and
  they are not counted as failures.
- **Width and errors:** every screen's document width is 390 px (no sideways scroll), and
  the browser reported 0 console or page errors.

### What "Care Journal" means here

`Care Journal` is the animal record's **Weights, Show Legs & Care Journal** panel
(`src/components/herd/HerdCareJournal.tsx:184`) with the **Log Weight / Care** form open
(`:220`). The hidden `journal` route (Personal Journal) is also measured and reported as an
extra row so either reading is covered.

### Method in brief

- Fresh Rabbit sample workspace seeded through Getting Started (sample mode): 329 records
  across 1 species; Herd shows Active (11) and Archived (282), with 7 rows shown.
- Audit build with all 28 shipped hidden module ids switched on in the test browser through
  the app's own browser-local override (`pedigree.dev.moduleStatusOverrides.v1`), so hidden
  panels and routes render as in audit walks. No source file or module setting was changed.
- Viewport 390 × 844, DPR 2, mobile/touch; `(hover: none)` true and `(pointer: coarse)` true;
  service workers blocked.
- Screens opened in the UI: Home (`/`), Herd animal list (`/herd/`), animal record
  (`Copper Creek Firestorm`, NZR-201, `/herd/`), Add Animal dialog (`Add Rabbit` → `Keep both`
  → dialog `Add Rabbit`), Care Journal panel with the weight/care form open, Bench
  (`/bench/`), Import/Export (`/import-export/`), Settings (`/settings/`, all sections
  opened), and the hidden Personal Journal (`/journal/`).
- Measured controls, text, placeholders and icons from rendered geometry and computed
  colours; backgrounds composited through the ancestor chain. Floors: 4.5:1 normal text,
  3:1 large text and icons, 24 px only where a control has no spacing (none found).
- The touch floor in `src/index.css:280-311` (`@media (hover: none)`) sets 44 px minimum
  height and width on buttons, roles, links, summaries, inputs, selects, textareas and
  checkbox labels.

### Per-screen counts (audit build, 390 × 844)

| Screen | Enabled controls | Under 44 | Under 24 | Disabled | Text | Placeholders | Icons | Contrast failures |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Home — All Species | 27 | 0 | 0 | 2 | 68 | 0 | 27 | 0 |
| Herd — animal list | 37 | 0 | 0 | 0 | 124 | 2 | 12 | 0 |
| Animal record — Copper Creek Firestorm | 30 | 0 | 0 | 0 | 168 | 0 | 27 | 0 |
| Add Animal — editor dialog | 26 | 0 | 0 | 0 | 42 | 8 | 6 | 0 |
| Care Journal — record panel, form open | 38 | 0 | 0 | 0 | 174 | 3 | 28 | 0 |
| Bench — quick updates | 55 | 0 | 0 | 2 | 214 | 4 | 25 | 0 |
| Import/Export | 68 | 0 | 0 | 0 | 284 | 1 | 73 | 0 |
| Settings — all sections open | 103 | 0 | 0 | 0 | 339 | 9 | 68 | 0 |
| **8 keeper screens total** | **384** | **0** | **0** | **4** | **1,413** | **27** | **266** | **0** |
| Personal Journal — hidden route, extra | 27 | 0 | 0 | 0 | 48 | 1 | 18 | 0 |
| **All 9 measured screens** | **411** | **0** | **0** | **4** | **1,461** | **28** | **284** | **0** |

### Smallest and lightest text on each screen

Every enabled pair below passes its floor. Line cites are the source of the rendered text
and colour class.

| Screen | Smallest text (measured) | Lightest text (measured) | Lowest enabled pair (measured) |
| --- | --- | --- | --- |
| Home | `Sample ·` — 10 px / 600, `#8dd6a3` on `#2f4635`, **6.00:1** (`src/components/HomeSpeciesScreen.tsx:903`) | `Remove sample data — choose a species or all` — 11 px / 600, `#ffffff` on `#aa6548`, **4.50:1** (`src/components/SampleDataNotice.tsx:276,279`) | Same `Remove sample data` button, **4.50:1** |
| Herd | `All Species` — 10 px / 500, `#aeafa7` on `#172119`, **7.47:1** (`src/components/MobileBottomNav.tsx:18,55-56,67`) | `The Free Pedigree Project` — 12 px / 600, `#efece4` on `#172119`, **14.00:1** (`src/App.tsx:752,772-774`) | Placeholder `Name, ID, breed…` — `#84887f` on `#172219`, **4.54:1** (`src/components/HerdScreen.tsx:1334`; token `src/index.css:121`) |
| Animal record | `+` and `1 leg` — 10 px / 600, `#c88265` on `#392919`, **4.54:1** (`src/components/herd/AnimalProfileView.tsx:1099-1100`) | `The Free Pedigree Project` — **14.00:1** (`src/App.tsx:772-774`) | Same `+` / `1 leg` badge, **4.54:1** |
| Add Animal | `More below` — 10 px / 500, `#aeafa7` on `#172219`, **7.42:1** (`src/components/DialogShell.tsx:193-195`) | `Doe` — 12 px / 500, `#fff8f0` on `#783519`, **8.59:1** (`src/components/herd/AnimalEditorSections.tsx:335,350-352`) | Placeholder `e.g. Copper Creek Ruby Rose` — `#84887f` on `#0f1611`, **5.08:1** (`src/components/herd/AnimalEditorSections.tsx:117`) |
| Care Journal | `+` and `1 leg` — 10 px / 600, `#c88265` on `#392919`, **4.54:1** (`src/components/herd/AnimalProfileView.tsx:1099-1100`) | `The Free Pedigree Project` — **14.00:1** (`src/App.tsx:772-774`) | Same `+` / `1 leg` badge, **4.54:1**; placeholder `e.g. 10.5 or 10#5 (10 lb 5 oz)` — `#84887f` on `#172219`, **4.54:1** (`src/domain/models/weightInput.ts:37`) |
| Bench | `All Species` — 10 px / 500, `#aeafa7` on `#172119`, **7.47:1** (`src/components/MobileBottomNav.tsx:18,55-56,67`) | `All Fields` — 12 px / 600, `#fff8f0` on `#783519`, **8.59:1** (`src/components/BenchScreen.tsx:98,699-708`) | Placeholder `e.g. 10.5 or 10#5 (10 lb 5 oz)` — `#84887f` on `#172219`, **4.54:1** (`src/domain/models/weightInput.ts:37`) |
| Import/Export | `Not recommended` — 10 px / 700, `#c88265` on `#392919`, **4.54:1** (`src/components/hub/HubBackupPanel.tsx:255-257`) | `All Sections` — 12 px / 600, `#fff8f0` on `#783519`, **8.59:1** (`src/components/ImportExportHubScreen.tsx:598`; `src/components/hub/HubHeader.tsx:209,219-225`) | Same `Not recommended` badge, **4.54:1**; placeholder `Optional snapshot label (e.g. Pre-show weekend check)` — `#84887f` on `#0f1611`, **5.08:1** (`src/components/UnifiedBackupVaultPanel.tsx:340`) |
| Settings | `Experimental` — 10 px / 700, `#c88265` on `#392919`, **4.54:1** (`src/components/settings-sync/BackupInstallShortcutsSection.tsx:169-171`) | `Open Import/Export` — 12 px / 600, `#ffffff` on `#aa6548`, **4.50:1** (`src/components/settings-sync/SettingsOverviewPanel.tsx:390-397`) | Same `Open Import/Export` button, **4.50:1**; placeholder `e.g. 1420 Meadow Lane` — `#84887f` on `#172219`, **4.54:1** (`src/components/settings-sync/IdentitySection.tsx:267`) |
| Personal Journal (extra) | `All Species` — **7.47:1** (`src/components/MobileBottomNav.tsx:18,55-56,67`) | `The Free Pedigree Project` — **14.00:1** (`src/App.tsx:772-774`) | Placeholder `Full-text search across titles, notes, #tags, category, dates & linked animals...` — `#84887f` on `#0f1611`, **5.08:1** (`src/components/JournalScreen.tsx:529`) |

### Disabled-only pairs under the floor (not failures)

These are measured on controls that are disabled at rest; both contrast and dimming opacity
are applied, and they are exempt as inactive controls. No enabled pair is under its floor.

| Screen | Disabled control | Measured size | Pair (measured) | Line |
| --- | --- | --- | --- | --- |
| Home | `Move Rabbit up`, `Move Rabbit down` icons | 44 × 44 each | 16 px icon `#3f443e` on `#0f1611`, **1.84:1** (disabled opacity-30) | `src/components/HomeSpeciesScreen.tsx:941,945,951,955` |
| Bench | `Save & Stay` text | 103 × 44 | 12 px / 600 `#6d736a` on `#172219`, **3.37:1** (disabled opacity-40) | `src/components/BenchScreen.tsx:1275-1281` |
| Bench | `Save & Next Cage` text and two icons | 330 × 48 | 16 px / 600 `#538764` on `#8dd6a3`, **2.45:1** for text; icons **2.45:1** (disabled opacity-45) | `src/components/BenchScreen.tsx:1285-1303,1293,1298,1307-1308` |

### What passed

- All 384 enabled controls on the 8 keeper screens meet 44 × 44 px (minimum width and height
  ≥ 44 px); none is under 24 px.
- All enabled text (1,413 nodes), placeholders (27) and icons (266) meet 4.5:1 / 3:1. The
  closest enabled pairs are the 4.50:1 terracotta-button text and the 4.54:1 terracotta
  badges and dark-field placeholders.
- No horizontal overflow: document width 390 px on all 9 screens.
- 0 console errors and 0 page errors.

### What was not checked

- A physical phone or thumb; only emulated 390 × 844 mobile/touch in headless Chromium.
- Other widths, the light theme, other accent themes, OS font scaling or page zoom.
- Hover, focus, active and pressed colour states; only the at-rest states listed above.
- States not opened: deeper Add Animal form sections, other Care Journal entry types,
  Import/Export restore and snapshot dialogs, Settings modal dialogs, other Bench focus
  modes, and Herd filters or menus other than the default list and first record.
- Screen-reader output and keyboard focus order (covered separately by shape 20).

## PART 2 — FOR AI / DEVELOPERS

- **Shape and scope:** shape 21 tap targets and contrast at phone width; docs only. The app,
  tests and gates were not changed.
- **Base:** fresh `origin/main` `cd876c1aa` (`cd876c1aab337f20ed28c4ab1366600c19a8a3e3`),
  fetched 2026-12-19. The earlier build on `8390e2cad` was discarded after main moved and
  changed `BenchScreen.tsx`; the audit bundle was rebuilt on `cd876c1aa`.
- **Build:** `npm run build:audit` → `dist/build.json` `{"entry":"assets/index-D9bGO2_E.js",
  "appVersion":"0.1.0-alpha.3","builtAt":"2026-12-19T12:46:57.161Z","commit":"cd876c1a",
  "dev":false}`; `dist/hidden-omitted.json` `{"omitted":[],"auditBuild":true,
  "devPreview":false,"stubs":[]}`. Served from a fresh `/tmp/tapserve` copy on
  `127.0.0.1:3015`; measurement written `2026-12-19T12:47:51.770Z`.
- **Browser:** Playwright headless Chromium in a persistent context: viewport 390 × 844,
  deviceScaleFactor 2, `isMobile: true`, `hasTouch: true`, `serviceWorkers: 'block'`;
  recorded media `{"hoverNone":true,"coarse":true}` on all 9 screens.
- **Workspace and overrides:** fresh Rabbit sample herd via Getting Started sample mode
  (Home states `Sample data: 329 records across 1 species`; Herd Active 11, Archived 282,
  7 rows shown). Browser-local override
  `localStorage['pedigree.dev.moduleStatusOverrides.v1']` set all 28 shipped hidden ids to
  `active`: `herdboss pedigree-cards cage-cards binder-export report-dto ocr-parser p2p-sync
  cloud-sync admin documentation growth feed economics crm reports journal judge genetics
  shows e-legs calendar healthReference binder qr-codes youth-4h-books youth-ffa-books wool
  cages`. Personal Journal was reached at `/journal/` with the same override. No repo file,
  setting or module status was changed for this.
- **Screens and entry paths (all measured as rendered):**
  - Home — `/` (`My Workspace — All Species`), full page.
  - Herd — `/herd/` (`Herd`), full page.
  - Animal record — clicked `Copper Creek Firestorm` (NZR-201) on `/herd/`, full record view.
  - Add Animal — clicked `Add Rabbit`, then `Keep both` on the sample-before-add prompt;
    measured inside the `[role="dialog"]` named `Add Rabbit` only.
  - Care Journal — animal record, `Weights, Show Legs & Care Journal` panel
    (`HerdCareJournal.tsx:184`) with `Log Weight / Care` (`:220`) form open; full page.
  - Bench — `/bench/` (`Bench · Rabbit`), quick updates form.
  - Import/Export — `/import-export/` (`Import/Export`).
  - Settings — `/settings/` (`Settings & Preferences`), clicked `Open All` to open every
    section.
  - Personal Journal (extra) — `/journal/` (`Rabbit Personal Journal`), hidden route on via
    override.
- **Tap-target measurement:** collected visible candidates in the screen scope (links,
  buttons, roles button/tab/radio/checkbox/switch/menuitem, summary, inputs, selects,
  textareas, and checkbox/radio labels widened to the labelled control). Measured
  `getBoundingClientRect()` width and height; excluded disabled / `aria-disabled` controls
  from the enabled count and measured them into `disabledControls`; recorded `.sr-only` and
  inaccessible elements as excluded. Fail if width or height < 44 px; also counted < 24 px.
  Result: **411 enabled controls (384 on the 8 keeper screens), 0 under 44, 0 under 24; 4
  disabled (all ≥ 44 × 44)**. Source floor: `src/index.css:280-311` unlayered
  `@media (hover: none)` 44 px rules; checkbox-label 24 px rule at `:270` did not leave any
  control under 24 px after sizing.
- **Contrast measurement:** walked visible text nodes, placeholders (`::placeholder` config
  → computed input/textarea placeholder text) and icons (`svg`). Foreground from computed
  `color`; background composited up the ancestor chain with alpha (canvas conversion for
  modern colour spaces); fontSize/fontWeight from computed style. Large = ≥ 24 px, or ≥ 18.66
  px with weight ≥ 700; floors 4.5:1 normal, 3:1 large and icons. Inactive controls and their
  descendants measured separately (`inactive: true`, `fails: false`), with rendered opacity
  applied. Totals: **1,461 text / 28 placeholders / 284 icons; 0/0/0 failures**; 8 keeper
  screens = 1,413 / 27 / 266. Every screen `bgImageFlags: []`; every `docWidth: [390,390]`;
  `consoleErrors: []`.
- **Lowest enabled ratios:** `#ffffff` on `#aa6548` 4.50:1 (`--workspace-terracotta-button`,
  Home sample-data button and Settings `Open Import/Export`); `#c88265` on `#392919` 4.54:1
  (terracotta-tint badges, 10 px); `#84887f` on `#172219` 4.54:1 (placeholders);
  `#84887f` on `#0f1611` 5.08:1; `#8dd6a3` on `#2f4635` 6.00:1; `#aeafa7` on `#172119`
  7.47:1; `#aeafa7` on `#172219` 7.42:1; `#fff8f0` on `#783519` 8.59:1 (active accent
  buttons/tabs); `#efece4` on `#172119` 14.00:1 (wordmark). Placeholder token
  `--workspace-placeholder: #84887f` at `src/index.css:121`; dark accent tokens at
  `src/engine/primitives/themeColor.ts:276-300`; pinned contrast tests
  `src/domain/__tests__/themeContrastPins.test.ts:33-36`.
- **Disabled pairs under floor (exempt inactive controls, measured):** Home `Move Rabbit
  up`/`down` 44 × 44 icons, `#3f443e` on `#0f1611` 1.84:1
  (`src/components/HomeSpeciesScreen.tsx:941,945,951,955`); Bench `Save & Stay` 103 × 44,
  12 px/600 `#6d736a` on `#172219` 3.37:1 (`src/components/BenchScreen.tsx:1275-1281`);
  Bench `Save & Next Cage` 330 × 48, 16 px/600 `#538764` on `#8dd6a3` 2.45:1 plus two
  2.45:1 icons (`src/components/BenchScreen.tsx:1285-1303,1293,1298,1307-1308`).
- **Smallest / lightest text per screen:** in the PART 1 table, each with measured px,
  colours, ratio and source line.
- **Source anchors for the touch floor:** `src/index.css:270,280-311`; placeholder
  `src/index.css:23-25,121`; `src/components/MobileBottomNav.tsx:18,55-56,67`; header
  wordmark `src/App.tsx:752,772-774`; dialog pill `src/components/DialogShell.tsx:193-195`;
  badges `src/components/herd/AnimalProfileView.tsx:1099-1100`,
  `src/components/hub/HubBackupPanel.tsx:255-257`,
  `src/components/settings-sync/BackupInstallShortcutsSection.tsx:169-171`; active tabs
  `src/components/BenchScreen.tsx:98,699-708`,
  `src/components/hub/HubHeader.tsx:209,219-225`,
  `src/components/herd/AnimalEditorSections.tsx:335,350-352`; terracotta button
  `src/components/SampleDataNotice.tsx:276,279` and
  `src/components/settings-sync/SettingsOverviewPanel.tsx:390-397`.
- **Break count:** **0** breaks on the eight requested screens and on the extra hidden
  Personal Journal screen. No under-44 or under-24 enabled control exists; no enabled
  contrast failure exists.
- **Docs touched:** `docs/agent/findings/TAP_TARGETS_AND_CONTRAST_PHONE_FRESH_EYES_2026-12-19.md`,
  `docs/README.md`, `docs/agent/README.md`, `docs/agent/team/wire/chats.md`,
  `docs/agent/team/wire/INDEX.md`. App code, tests and gates: unchanged.
- **Checks:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
  `npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:gates`,
  `git diff --check`.
- **Not replayed / limits:** no physical device, real thumb or screen reader; one dark
  theme at 390 × 844 only; only the at-rest states listed above. Scratch measurement files
  lived in `/tmp` and were removed after landing.
