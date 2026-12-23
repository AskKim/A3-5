SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — starter template button in 2B only (STARTER-TEMPLATE-2A-1) (2026-12-22)

**Last-Edited Timestamp:** 2026-12-22
**Job:** `STARTER-TEMPLATE-2A-1` (work order `plans/workorder-starter-template-2a.yaml` in `AskKim/staging`). The hub must never offer a starter template in 2A that `Import Herd (.CSV)` in 2A refuses.
**Base:** fresh `AskKim/A3-5` `origin/main` `5e650c467` (the commit that raised the precache ceilings by 12 KiB: keeper 4643 → 4655 KiB, dev preview 4961 → 4973 KiB). Branch `freebuff/bc46d79ffddda1f9a9b81b5b`. No gate, cap, ceiling, chunk budget, boot lock or deploy file changed.
**Build:** keeper build `npm run build`; `dist/build.json` → `commit: 5e650c46`, `entry: assets/index-ClgyGL1B.js`, `builtAt: 2026-12-22T21:47:48.960Z`, `dev: false`, app version `0.1.0-alpha.4`. Precache measured `125 entries (4639.17 KiB)` against the 4655 KiB keeper ceiling. The walk ran on commit `5e650c46` before merge `e114e40ce`.
**Browser:** Playwright Chromium (headless), viewport 390 × 844 and 1280 × 900, fresh context per width, served from `dist/` with the service worker blocked. Each run finished Getting Started with the Rabbit sample herd, then opened `?route=importExport`.

## PART 1 — FOR HUMANS

### What changed

- **One Download button on the hub, in 2B only.** `StarterCsvTemplateButton` is still the one shared button in `src/components/external-importer/ArchiveStagingSection.tsx:31` and now renders only in the 2B staging controls (same file, line 185). 2A no longer imports or renders it.
- **2A keeps `Import Herd (.CSV)`** as a single button in the native grid.
- **Old 2A line** (`src/components/hub/HubImportsPanel.tsx:528-530`): `The 15-column Download Starter CSV Template file goes in 2B below, not here.`
- **New 2A line** (`src/components/hub/HubImportsPanel.tsx:480-481`): `The 15-column starter template downloads in 2B below.`
- **No import, refusal or file format changed.** 2A still refuses a 15-column file with its current sentence; 2B still takes the starter template and other programs’ files. The dead 2A download handler, its two notice states and their alert/status blocks were removed from `HubImportsPanel.tsx`; 2B keeps its own handler, notice and error in `useExternalImporterBindings.tsx`.
- **Tests:** updated the one test that pinned the 2A copy and the two-button row (`src/components/__tests__/hubImportsPanel.render.test.tsx`), now `offers the starter template download only in 2B and downloads the same CSV`: it checks the new 2A sentence, no Download button in 2A, exactly one Download button on the page inside `#external-platform-importer`, and that the 2B button downloads the same file and shows the same notice. No test added. The `ArchiveStagingSection.tsx` header comment now says the button is in 2B.

### Browser walk

| | 390 × 844 | 1280 × 900 |
| --- | --- | --- |
| Page width | `390` (no horizontal overflow) | `1280` (no horizontal overflow) |
| Download buttons on the hub | `1` | `1` |
| Download buttons in 2A | `0` | `0` |
| Download buttons in `#external-platform-importer` (2B) | `1` | `1` |
| `Import Herd (.CSV)` count in 2A | `1` | `1` |
| `Import Herd (.CSV)` box | `x 33, 324 × 44` | `x 645, 586 × 64.5` |
| 2B Download button box | `x 37, 236 × 42` | `x 237, 236 × 42` |
| 2A sentence | shown in full, no clip | shown in full, no clip |

- **2B download:** a click on the one button in 2B downloaded `free-pedigree-starter-template.csv` (626 B). Notice: `Downloaded free-pedigree-starter-template.csv with all 15 columns and 3 example animals. Your browser saved it in your Downloads folder. The example animals are real records; delete them before you import. Fill it out in Excel or Google Sheets, then upload it from this screen.`
- **2B import:** the same downloaded file picked in 2B produced `Merge 3 Animals Into This App`; after the press the receipt read `Spreadsheet or backup file import complete: 3 new animals (0 parent links), 3 weights saved on the animals, 0 breedings, 0 care journal entries. Removed 327 of the app's own starter Rabbit records (sample data the app added, not your records).` The Herd screen then showed `Active (3)` (1 buck, 2 does).
- **2A refusal:** the same downloaded 15-column file picked at `Import Herd (.CSV)` in 2A was refused with the current sentence: `"starter-390.csv" belongs in section 2B below if it is the 15-column starter template or another program's spreadsheet. Import Herd (.CSV) in 2A takes only the 41-column Herd export this app writes in 01 · System Backup. Nothing in your records was changed.` (and the same for `starter-1280.csv` at 1280).
- **Console:** no console error and no page error was recorded on either width.

### Screenshots

All 14 PNG files are in `docs/agent/state/starter-template-2a-2026-12-22/` beside this page:

- `390-2a-no-template-button.webp`, `390-2a-refuses-template.webp`, `390-2b-template-button.webp`, `390-2b-template-notice.webp`, `390-2b-template-review.webp`, `390-2b-template-imported.webp`, `390-herd-after-2b-import.webp`
- `1280-2a-no-template-button.webp`, `1280-2a-refuses-template.webp`, `1280-2b-template-button.webp`, `1280-2b-template-notice.webp`, `1280-2b-template-review.webp`, `1280-2b-template-imported.webp`, `1280-herd-after-2b-import.webp`

![2A at 390 with no Download button](./starter-template-2a-2026-12-22/390-2a-no-template-button.webp)
![2A at 1280 with the new sentence](./starter-template-2a-2026-12-22/1280-2a-no-template-button.webp)
![The one Download button in 2B at 390](./starter-template-2a-2026-12-22/390-2b-template-button.webp)
![2B import receipt at 1280](./starter-template-2a-2026-12-22/1280-2b-template-imported.webp)
![2A refuses the 15-column template at 390](./starter-template-2a-2026-12-22/390-2a-refuses-template.webp)

### Checks (work order done_when)

- `npm run verify:gates` — PASS on the landing commit.
- `npm run build` — PASS on the landing commit: `vite build` exit 0; precache `125 entries (4639.17 KiB)` against the 4655 KiB keeper ceiling, no ceiling changed.
- `npm run verify:landing-tree` — PASS on the landing commit: `[verify:landing-tree] PASS — no test-made file in the tree or in this branch's commits`.
- `npx tsc --noEmit` — PASS. Focused tests on the changed suites (`hubImportsPanel.render`, `externalImporterPanel.render`, `externalImporterPanel.deep.render`, `importOutcomeMessages`) — 4 files, 80 tests passed.

### Landing

This page, the 14 screenshots in `docs/agent/state/starter-template-2a-2026-12-22/`, the three changed source/test files, the regenerated `KNOWLEDGE_BASE.md` inventory counts (`npm run knowledge:write`) and the index rows in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt` are the commit on branch `freebuff/bc46d79ffddda1f9a9b81b5b` (base `origin/main` `5e650c467`), landed on `AskKim/A3-5` `main` through the Merge Train as a `queue-*` branch. The queue push time, merge time and wait in seconds are recorded in the completed work order on `AskKim/staging`.

## PART 2 — FOR AI / DEVELOPERS

- **`src/components/hub/HubImportsPanel.tsx`**: removed the `StarterCsvTemplateButton` and `useExternalImporterBindings` imports, the 2A `starterTemplateNotice`/`starterTemplateError` state and `handleDownloadStarterCsvTemplate` handler, the 2A alert and status blocks, and the `StarterCsvTemplateButton` element beside `Import Herd (.CSV)`. The helper paragraph now ends `The 15-column starter template downloads in <strong>2B</strong> below.` The intro line at `:314` still says `The 15-column starter template and other programs’ spreadsheets go in 2B below.`
- **`src/components/external-importer/ArchiveStagingSection.tsx`**: unchanged behaviour; the header comment (`:27-28`) now says the one `Download Starter CSV Template` button is in section 2B. `StarterCsvTemplateButton` (`:31-45`) stays the only button with that label, rendered at `:185` in the `flex flex-wrap` row with `Choose files to import`.
- **`src/components/__tests__/hubImportsPanel.render.test.tsx`**: the 2A button test became `offers the starter template download only in 2B and downloads the same CSV`, asserting the new copy, `queryByRole` null in the 2A block, `getAllByRole(...)` length 1 inside `#external-platform-importer`, the same `free-pedigree-starter-template.csv` content and the same 15-column notice. No test file added or removed.
- **`KNOWLEDGE_BASE.md`**: regenerated by `npm run knowledge:write`; only the generated footprint lines changed (source lines 249,735 → 249,686; test lines 251,514 → 251,518; `src/components/` 112,673 → 112,624).
- **No change** to `ImportExportHubScreen.tsx` refusal copy, any importer, `useExternalImporterBindings.tsx`, `scripts/chunk-budget.json`, gates or deploy files.
