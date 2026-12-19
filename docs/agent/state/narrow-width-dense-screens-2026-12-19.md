SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Narrow-width dense screens — keeper build, 2026-12-19

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

Shape 3 look job from Bea, 2026-12-19 03:29 CST: walk the dense screens and print routes at
**390, 360 and 320 px** and say what a keeper loses at each width. The look job changed no app code
or test.

**Fix job (2026-12-19 03:59 CST):** closed all three defects from the look job. Code started on
fresh `origin/main` `cdd842431`; keeper build `assets/index-D8S3aSUW.js`, commit `cdd84243`, built
`2026-12-19T10:14:18.544Z`, `dev: false`. Source changes: `PreviewToolbar.tsx`, `src/index.css` and
`AnimalProfileView.tsx`; tests: `printPreviewModes.render.test.tsx` and
`animalProfileView.render.test.tsx`. No gate, ceiling, bundle budget, `release.yml`, live deploy or
master prompt changed.

**Look build stamp:** keeper build `assets/index-CbVS7EXh.js`, `appVersion` `0.1.0-alpha.3`, commit
`1e375b2b`, built `2026-12-19T09:30:37.674Z`, `dev: false`, on fresh `origin/main` `1e375b2b0`.
Workspace: fresh sample Rabbit workspace (293 demo animals, 327 demo records, 1 species; 11 active
rabbits on Herd, 7 shown; 5 open tasks; 3 breedings), loaded in the cloud browser at 390 × 844,
360 × 844 and 320 × 844. Screens walked: Pedigree, Pedigree print preview, Breeding Certificate
preview, Birth Certificate preview, one-sheet Rabbit Master Task List print preview, Herd list,
Species Hub, Breeding Record with the Update Kindling litter dialog, the animal profile Weights &
Care Journal, and Bench.

**The short answer.** No keeper page scrolls sideways; dense content is either clipped, truncated,
scaled down or moved inside its own pane. The print previews fit a 976 px sheet to **36% / 33% /
28%**, so the smallest printed text renders at about **3.4 / 3.1 / 2.7 px** and the keeper cannot
read the preview without manual zoom. The three defects recorded below (task print preview close
button **22 × 38 px**, Direct Lineage sire button clipped at 320 px, and print-preview titles from
the shared `PHONE-WIDTH-PEDIGREE-1` root cause) were **closed in the fix job** on 2026-12-19.

### One line per screen: what the keeper loses

| Screen (keeper name) | What the keeper loses at narrow width |
| --- | --- |
| Pedigree (`Pedigree`) | At all three widths the 1050 px tree sits inside a 354 / 324 / 284 px chart viewport, showing only the subject card and a small left slice of ancestors; the keeper must drag/pinch sideways inside the chart to reach most cards, and at 320 the `8 Gen` control wraps to a second row (no page sideways scroll). |
| Pedigree print preview (`4-Generation Pedigree — Cinnamon Hollow Ember`, style `Formal Certificate · Landscape · Classic Full Tree`) | Auto-fit shows the 976 × 780 sheet at 36% / 33% / 28% in a 348 / 318 / 278 px frame; `TD` text 8.6 px renders at about 3.1 / 2.8 / 2.45 px, so the keeper loses readable names and dates at open and must zoom in or use Print/Save PDF; the title used to lose the subject tail (fixed in the fix job; see below). |
| Breeding Certificate preview (`Breeding Certificate — Copper Creek Firestorm × Copper Creek Crimson Clover`) | Same 36% / 33% / 28% fit and 976 × 780 sheet; the 22 px heading renders at 7.9 / 7.2 / 6.3 px and 10 px body text at 3.6 / 3.3 / 2.8 px, so the keeper cannot read the certificate at open; the title clipped from 534 px of text to 302 / 272 / 232 px before the fix job and now wraps to show the full title; `Print` still wraps to a third toolbar row at 360 and 320. |
| Birth Certificate preview (`Pet Birth Certificate — Copper Creek Crimson Clover`; sheet `Certificate of Birth`) | Same 36% / 33% / 28% fit; the 30 px sheet heading renders at 10.7 / 9.8 / 8.5 px, the 28 px name at 10.0 / 9.1 / 8.0 px and 10 px fine print at 3.6 / 3.3 / 2.8 px, so only the big headings are barely visible at open; the title now wraps in full (was clipped from 353 px to 302 / 272 / 232 px) and the preview sits lower at 320 (iframe y 376.3). |
| One-sheet task print (`Rabbit Master Task List`, `5 open tasks`) | Same 36% / 33% / 28% fit in a 348 / 318 / 278 px frame; the 19 px sheet heading renders at 6.8 / 6.2 / 5.4 px and 9.5 px table headings at 3.4 / 3.1 / 2.7 px, so the keeper cannot read task rows at open; the `Close preview` button was 22 × 38 px before the fix job and is now 38 × 44 px, and this preview has no `Save PDF` button (only `Share Web Page`, `Save Web Page`, `Print`). |
| Herd list (`Herd`) | No page overflow or clipped controls, but the breed/status line ends in an ellipsis: at 390 rows needing more than 212 px lose the tail (e.g. `Doe · New Zealand — Broken Red · Active` needs 229 px; the Ember Cross row needs 258 px), and at 360 and 320 all 7 active rows lose the tail (needs 186–258 px in 182 / 142 px); the keeper must open each row for the full breed/status line while name, ID, weight and COI stay visible (row height grows 107 → 127 → 147 px at 320). |
| Litter dialog (`Update Kindling: Copper Creek Rabbitry Ember Cross × Copper Creek Rabbitry Regent`, `Log Kindling / Counts`) | The full-screen dialog has no sideways page scroll and the status/date and kit-count fields fit (kit-count inputs 72.5 / 65 / 55 px wide at 390 / 360 / 320), but the five kit name inputs hold 321–325 px of text in 240 / 210 / 170 px and the `Litter outcome notes` field holds 959 px in 288 / 258 / 218 px; those single-line fields hide the rest of each kit name and most of the note and must be scrolled inside the field. |
| Weights (`Weights & Care Journal (1 entry)` on `Copper Creek Crimson Clover`) | No table and no cut-off content; at 320 the `Log Weight / Care` button wraps to two lines (98.8 × 62 px), the entry title/weight and note wrap, and the delete button is 34 × 34 px; opening the form shows 218 px full-width fields, select, date and buttons with no overflow. (The Growth & Survival Lab's `Litter growth by parent` table and weight analytics are hidden in this keeper build; `/growth/` says `Growth is not switched on in this build.`) |
| Bench (`Bench · Rabbit`, Quick Updates) | No page sideways scroll or clipped controls; BCS 1–9 buttons are 52.4 / 46.4 / 38.4 px wide at 390 / 360 / 320 (38.4 at 320 is under 44 px), queue rows grow taller (58 → 82.5 → 120.5 / 138.5 px), and `Working on Cinnamon Hollow Ember · #1 of 11` truncates at 320 (scrollWidth 257 vs clientWidth 250). |
| Species Hub (`Species Hub`) | `Upcoming Kindlings & Active Pairings` is ellipsis-truncated at every width (scrollWidth 331 vs clientWidth 295 / 265 / 225), the `Rabbit Herd 293 (11 active)` tab truncates at 360 and 320 (166 vs 154 / 134), and `Print list` wraps below the List/Gantt toggle at 360 and 320; no page sideways scroll. |
| Breeding Record (`Breeding Record`) | No page overflow or clipped controls; the pairing action buttons stack vertically at 360 and 320 and a minor inner flex is 53 px against 66 px scrollWidth at 320. |

### Defects found — all three closed in the fix job

| Defect ID | Status | Screen, before/after and fix | Check |
| --- | --- | --- | --- |
| `NARROW-TASK-PREVIEW-CLOSE-1` | **CLOSED** (2026-12-19 fix job) | Species Hub → Rabbit Master Task List → `Print list`: visible `Close preview` was **22 × 38 px**; now **38 × 44 px** at 390 / 360 / 320 (x 331 / 301 / 261; right edge 369 / 339 / 299) with computed `min-width:38px`, `min-height:44px`, `flex-shrink:0`. Fix: `src/index.css` `.flex-wrap .flex/.inline-flex/button/a.shrink-0:not([class*='min-w-'])` no longer resets controls that declare a minimum width, and the mobile close button uses `min-h-[44px] min-w-[38px]`. Toolbar buttons keep their x positions and rows; y moves from 63 to 69 because the title row is now 44 px tall. | `printPreviewModes.render.test.tsx` test `NARROW-TASK-PREVIEW-CLOSE-1...` failed before (missing `min-h-[44px]`) and passes after; cloud browser at 390/360/320 reads 38 × 44 px (expected width ≥ 38, height ≥ 44). |
| `NARROW-LINEAGE-320-1` | **CLOSED** (2026-12-19 fix job) | Herd → `Copper Creek Crimson Clover` → Direct Lineage: before, at 320 the Sire button `Copper Creek Red Baron (NZR-101) [Archived]` was x 42, width 305.7, right edge 347.7 > 320 (27.7 px clipped). After: wrapper `min-w-0 flex-1`, button `break-words whitespace-normal text-left block w-full max-w-full`; at 320 it is **x 42, width 226, height 40, right 268** (card right 281), showing `Copper Creek Red Baron (NZR-101) [Archived]` in full on two lines; at 390/360 it fits as before. | `animalProfileView.render.test.tsx` test `NARROW-LINEAGE-320-1...` failed before (`truncate` present, no `break-words`/`whitespace-normal`, wrapper not `flex-1`) and passes after; cloud browser at 320 reads right 268 ≤ 320. |
| `NARROW-PREVIEW-TITLE-1` | **CLOSED** (2026-12-19 fix job) | Shared print-preview title in `PreviewToolbar.tsx` changed once from `h2.truncate` to `h2.break-words whitespace-normal`: the single shared fix for the `PHONE-WIDTH-PEDIGREE-1` root cause (rows 4 and 8 of `PHONE_WIDTH_PEDIGREE_CERTIFICATE_PRINT_2026-12-15.md`). After: Breeding Certificate `h2` at 390 / 360 / 320 is 302 / 272 / 232 px wide with **scrollWidth == clientWidth**, height 40 / 60 / 60 px, full title shown; Birth Certificate and Pedigree use the same class. Other `PHONE-WIDTH-PEDIGREE-1` rows (subject picker, tap targets) stay open and unchanged. | `printPreviewModes.render.test.tsx` test `NARROW-PREVIEW-TITLE-1...` failed before (`truncate` present) and passes after (`break-words`); cloud browser at 390/360/320 reads scrollWidth == clientWidth. |

**Fix job tests:** each defect has a red-first render test that names the ID. Before the fix,
`npx vitest run src/components/__tests__/printPreviewModes.render.test.tsx src/components/__tests__/animalProfileView.render.test.tsx -t "NARROW-"`
gave **3 failed | 101 skipped**; after the fix the full focused run gave **104 passed**. No source
change was made outside the shared toolbar, index CSS and lineage fixes, tests and generated
`KNOWLEDGE_BASE.md`.

### Other losses and existing open items (no new ID)

- **Print preview fit on open is a known design call:** `PHONE_WIDTH_PEDIGREE_CERTIFICATE_PRINT_2026-12-15.md`
  rows 5 and 9 record the 36% preview at 390; at 320 it is 28% (about 2.8 px body text). Zoom
  controls and Print/Save PDF remain reachable, so this page records the loss and does not relabel
  it a new defect. The same findings page rows 4 and 8 (clipped preview titles) are fixed by the
  shared title class change above; rows 1, 3, 6 and 10 (clipped subject picker and under-44 px tap
  targets) stay open and still apply at 390 and worse at 360 / 320.
- **Herd list breed/status ellipsis** is a deliberate overflow pattern, not a new defect ID; it is
  recorded as a loss above because all 7 active rows lose the tail at 360 and 320.
- **Litter single-line fields:** kit names and `Litter outcome notes` are editable `<input>` fields
  (the value scrolls under the caret); the keeper cannot read the whole value at once on a phone.
- **Bench BCS buttons at 320:** 38.4 px wide is below the 44 px touch floor recorded in
  `TAP_TARGETS_AND_CONTRAST_2026-12-15.md` / plan `TAP-TARGETS-44-1`; `Working on …` truncation is
  a 320-only loss.

### What this environment could not do

- No real phone or Galaxy A16 (or any touch device); all numbers are CSS px in the cloud browser at
  `deviceScaleFactor` 1, not a phone's device pixel ratio, keyboard or touch scroll.
- No real printer or system print dialog. I did not call Print or Save PDF or count printed pages;
  the previews were measured through the iframe transform and the sheet's computed font sizes, not
  through paper or a PDF file. Existing 390-width findings say the certificate and default template
  print one page; that was not re-proved here.
- No local headless browser: the VM cannot start Playwright Chromium (missing system libraries, no
  root), so the measurement used the cloud browser against the keeper build served on port 3006.
- The Growth & Survival Lab tables (`Litter growth by parent`, weight analytics) are not in the
  keeper build (`/growth/` is not available); only the animal profile Weights & Care Journal and
  Bench weights/BCS controls were walked for "weights".
- No screen reader, no keyboard traversal, no 200%/400% browser zoom, and no other themes.

## PART 2 — FOR AI / DEVELOPERS

- **Basis / build:** fresh `origin/main` `1e375b2b0ec6a3a4b1a5b121586b7f849fb33e77`; `npm run build`
  produced `dist/build.json` `{"entry":"assets/index-CbVS7EXh.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-19T09:30:37.674Z","commit":"1e375b2b","dev":false}`.
  Served with `npx vite preview --port 3006 --host 0.0.0.0 --strictPort --bypass-lock`; the cloud
  browser opened the fresh sample Rabbit workspace. No source, test, gate, ceiling, budget, prompt
  or live-repo file changed.
- **How measured:** viewport set to 390 × 844, 360 × 844 and 320 × 844; `getBoundingClientRect()`
  for controls, `scrollWidth` vs `clientWidth` for clipping, iframe transform matrix and
  `contentDocument` computed `fontSize` for preview scale. Page overflow was `document.documentElement.scrollWidth`
  vs `innerWidth` (with root `overflow-x-clip`); the 390 / 360 / 320 `docScroll` gap of 10 px on
  long pages is the vertical scrollbar, not horizontal scroll.
- **Fix job build / files:** started on fresh `origin/main` `cdd842431`; keeper build
  `assets/index-D8S3aSUW.js`, `builtAt` `2026-12-19T10:14:18.544Z`, `commit` `cdd84243`, `dev:false`;
  changed `src/components/print-preview/PreviewToolbar.tsx` (`h2` wraps; mobile close
  `min-h-[44px] min-w-[38px]`), `src/index.css` (`.flex-wrap` shrink reset skips `min-w-*`
  controls), `src/components/herd/AnimalProfileView.tsx` (lineage wrapper `flex-1`, button wraps),
  tests `src/components/__tests__/printPreviewModes.render.test.tsx` and
  `src/components/__tests__/animalProfileView.render.test.tsx`, generated `KNOWLEDGE_BASE.md`, this
  page, README rows and wire entry. No gate, ceiling, bundle budget, `release.yml`, live deploy or
  master prompt changed.
- **Screen anchors:** Pedigree chart `.pedigree-pinch-viewport` (canvas 1050 px at 100%);
  print-preview iframe fit and toolbar `h2` wrapping in `src/components/PrintPreviewModal.tsx` and
  `src/components/print-preview/PreviewToolbar.tsx:76`; task preview caller
  `src/components/speciesDashboard/SpeciesTaskListPrintButton.tsx` (no `onDownloadPdf`, so no
  `Save PDF`); `.flex-wrap .flex/.inline-flex/button/a.shrink-0:not([class*='min-w-'])` in
  `src/index.css` (around line 696) explains the fixed `NARROW-TASK-PREVIEW-CLOSE-1`; Direct
  Lineage in `src/components/herd/AnimalProfileView.tsx` explains the fixed
  `NARROW-LINEAGE-320-1`; `Update Kindling` dialog in
  `src/components/breeding/LitterOutcomeModal.tsx`; weights journal in
  `src/components/herd/HerdCareJournal.tsx`; Bench in `src/components/BenchScreen.tsx` / Quick
  Updates; Growth & Survival tables in `src/components/breeding/GrowthSurvivalPanels.tsx` are
  gated off in the keeper build.
- **Existing carriers:** `docs/agent/findings/PHONE_WIDTH_PEDIGREE_CERTIFICATE_PRINT_2026-12-15.md`
  (390-width Pedigree, certificate and print preview defects/design calls) and plan row
  `PHONE-WIDTH-PEDIGREE-1`; `docs/agent/findings/TAP_TARGETS_AND_CONTRAST_2026-12-15.md` and plan
  row `TAP-TARGETS-44-1`; `docs/agent/rules/IDLE_WORK_SHAPES.md` in `AskKim/buffy` for shape 3.
  The fix job changed the shared title class once for rows 4/8 of the findings page; other rows
  and plan rows stay open. No new plan row was added by the look job or the fix job.

## Checks

### Look job (2026-12-19 03:29 CST)
- `npm run audit:docs -- --check` — PASS (0 findings, 4,984 files scanned, 72 READMEs).
- `npm run verify:agent-doc-links`, `verify:readmes`, `verify:wire`, `verify:wire-index`,
  `verify:landing-tree`, `git diff --check` — PASS; `check:doc-index -- --dry-run` had no missing or
  stale row for this page (its 4 `docs/agent/README.md` rows and 8 `COVERAGE_DARK_LINES.md` rule
  links were pre-existing).
- `npm run build` — PASS before the look walk (`assets/index-CbVS7EXh.js` above).

### Fix job (2026-12-19 03:59 CST)
- Red-first: `npx vitest run src/components/__tests__/printPreviewModes.render.test.tsx src/components/__tests__/animalProfileView.render.test.tsx -t "NARROW-"` — **3 failed | 101 skipped** (the three named defects).
- After: `npx vitest run src/components/__tests__/printPreviewModes.render.test.tsx src/components/__tests__/animalProfileView.render.test.tsx` — **104 passed** (2 files).
- `npm run lint` (tsc --noEmit) — PASS.
- `npm run verify:gates` — PASS after `npm run knowledge:write` refreshed `KNOWLEDGE_BASE.md` (58 gates; coverage half not run by this command).
- `npm run verify:bundle-budget` — PASS both directions: dev preview 115 chunks / 674 edges / 134 entries / 4954 KiB / boot 25 chunks 1217 KiB; keeper 107 chunks / 628 edges / 127 entries / 4589 KiB / boot 25 chunks 1213 KiB.
- `npm run build` — PASS; build stamp `assets/index-D8S3aSUW.js` above.
- Cloud browser after build at 390 / 360 / 320: task preview `Close preview` 38 × 44 px; Direct Lineage sire button at 320 right 268 ≤ 320 and full name/status on two lines; Breeding Certificate title scrollWidth == clientWidth (302 / 272 / 232).
- Docs checks after the page, README rows and wire update: `npm run audit:docs -- --check`, `verify:agent-doc-links`, `verify:readmes`, `verify:wire`, `verify:wire-index`, `verify:landing-tree`, `git diff --check` — PASS; `check:doc-index -- --dry-run` had no row missing for this page.

## Housekeeping

- **Removed (look job):** the port 3006 preview server, `/tmp/narrow-preview.log` and
  `/tmp/narrow-preview.pid`, and its temporary queue branch after landing.
- **Removed (fix job):** the port 3006 preview server, `/tmp/narrow-fix-preview.log` and
  `/tmp/narrow-fix-preview.pid`, and its temporary queue branch after landing. No worktrees, scratch
  scripts, screenshots or temp files were kept in the repo.
- **Kept:** this state page, the code and test changes named above, generated `KNOWLEDGE_BASE.md`,
  one README row in `docs/README.md`, one README row in `docs/agent/README.md`, and the `chats`
  wire entries with generated `INDEX.md`.
- **Why:** the fixes, tests and durable record are the work; the sample workspace lived only in the
  throwaway cloud browser profile and no keeper data or live repo was touched.
