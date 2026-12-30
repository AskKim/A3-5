SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-30

# MODULE-CHART-WOOL — Wool row omits the Show Entry Form checkbox and totals line, the IAGARB quick preset, the exact panel words and the print wool line

**Status:** Open, not fixed.

## PART 1 — FOR HUMANS

Module-chart walk on the admin-on build from `origin/main` `50eb1ea24`, merged into this chat's branch before the walk. No app code, test, or gate changed.

**Row tested, in Admin → Hide Module Helper → Module reference:**

> `wool` — `Hidden by Kim’s WOOL-HIDE-1 ruling (2026-12-15): wool has many problems and is a specialty she is not qualified to assess, so the module ships hidden until it is proved right. No route: while hidden the animal-profile panel and its save/delete controls are stubbed out of the build and do not mount, the IAGARB layout leaves the pedigree print panel, and wool lines, sections and Fur/Wool document columns are omitted. Stored wool records, backups and restores stay untouched.`

`wool` ships hidden by default, so the walk used the all-modules audit build with dev preview on (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`), like the earlier rows, then switched `wool` with **Test Show** and **Test Hide**. `shows` was also switched on with **Test Show** so the Show Entry Form and Remark Cards documents could be checked; it stayed active for both wool runs and was cleared with **Test Hide** at the end.

**Result: FAIL.** The row gets the no-route fact, the animal-profile panel loss, the IAGARB print style loss, the wool line/column omissions and the stored-record stay right. It leaves out the Show Entry Form modal's `Enter Fur / Wool` checkbox, the document's `Fur / Wool Entries: 0` totals line, the `IAGARB German Angora` quick style preset, the exact panel heading, description, button and empty-state words, and the printed pedigree `Wool / Fiber` line.

- **The animal-profile panel leaves as claimed.** With `wool` active, Copper Creek Blaze shows `Wool / Fiber Harvests & IAGARB Scoring`, `Track prime & grade fleece weights (g), 90-day shearing yield vs. 325g benchmark, and IAGARB 7-position scores.`, `Log Wool Harvest`, the empty state `No wool harvests recorded for this animal yet.`, and after a harvest the stats `Lifetime Total`, `Prime vs Grade`, `Latest 90-Day Rate` and `Best IAGARB Score`. The form has `Save Harvest`, and a saved row has the icon button whose accessible name is `Delete wool harvest`. Hidden, the whole section is absent and no save or delete control mounts.
- **The IAGARB print style leaves as claimed, but the quick preset also leaves.** At 1280 × 900 and 390 × 900 the active print panel lists `IAGARB German Angora` twice: once under `Layout:` and once in the quick style preset list. Hidden, both are gone, and the print preview frame loses the active `Wool / Fiber: 750g total (450g prime · 300g grade · 1 harvest) · 750g/90d` line.
- **The Show documents lose more than columns.** The Entry Form modal loses the `Enter Fur / Wool` checkbox, and its document loses both the `FUR/WOOL` column and the `Fur / Wool Entries: 0` totals line. The Remark Cards document loses the `☐ Fur / Wool Quality` rubric line.

**What goes that the row covers:** the animal-profile wool panel, form, save button, delete button and empty-state words; the `IAGARB German Angora` layout option and quick style preset; the `Wool / Fiber` pedigree print line; the Show Entry Form `FUR/WOOL` column; the Remark Cards `☐ Fur / Wool Quality` line; and the `Fur / Wool Entries` count.

**What stays:** the Herd list, animal editor, Show screen, Bench, Home, Settings, Quick-Jump Finder (`No matches for 'wool'` and `No matches for 'IAGARB'` in both runs), Shortcuts Help, phone More sheet, hub quick-action `Customize` slots and the sample-data clear line `Clear Non-Testing Data (1 wool harvest)` in both runs. A saved `450g Prime / 300g Grade` harvest persisted while `wool` was hidden and showed again when `wool` was shown. Backup and restore were not opened in this walk; the stored wool table and snapshot fields remain in source.

**What the row omits:**
- **Show Entry Form modal checkbox changes.** At 1280 × 900 and 390 × 844 the modal has `Enter Fur / Wool` active; hidden, the checkbox is absent. The row names document columns only.
- **Show Entry Form totals line changes.** At 1280 × 900 and 390 × 844 the document has `Total Entries: 2` beside `Fur / Wool Entries: 0`; hidden, the `Fur / Wool Entries` line is gone and only `Total Entries: 2` stays.
- **Remark Cards rubric line changes.** At 1280 × 900 and 390 × 844 the card lists `☐ Fur / Wool Quality`; hidden, the line is gone while the other checklist lines stay.
- **Pedigree print panel quick preset changes.** At 1280 × 900 the active style panel lists `IAGARB German Angora` under both `Layout:` and the quick style list (`Classic Full Tree`, `Grand Champion Cert`, `Family Photo Keepsake`, `IAGARB German Angora`, `Deep 8-Gen Ledger`, `Laser Ink Saver`). Hidden, both `IAGARB German Angora` entries leave. The row names the IAGARB layout only.
- **Printed pedigree wool line changes.** At 1280 × 900 and 390 × 844 the active print preview frame reads `Wool / Fiber: 750g total (450g prime · 300g grade · 1 harvest) · 750g/90d`; hidden, the frame has no wool or fiber line. The row says `wool lines` generally but does not name the line.
- **Animal-profile panel words change.** At 1280 × 900 and 390 × 844 the panel heading `Wool / Fiber Harvests & IAGARB Scoring`, its description, `Log Wool Harvest`, `Save Harvest`, `Delete wool harvest` and `No wool harvests recorded for this animal yet.` all leave with the panel; the row says only `animal-profile panel and its save/delete controls`.

**Row words can fix this:** the app's wool gates hold; the row needs to name the Show Entry Form `Enter Fur / Wool` checkbox and `Fur / Wool Entries: 0` line, the `☐ Fur / Wool Quality` rubric line, both `IAGARB German Angora` style controls, the printed `Wool / Fiber` line and the panel's own words. No app code change is needed.

**Switch back on:** `wool` was shown with **Test Show** for the active run and returned with **Test Hide** to its default hidden state. `shows` was also shown with **Test Show** for the walk and returned with **Test Hide**. Both overrides ended `null` (key removed) and no sandbox banner remains.

## PART 2 — FOR AI / DEVELOPERS

**Build stamp:** admin-on all-modules audit build (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`) from the branch tree at `50eb1ea24`. `dist/build.json`: entry `assets/index-CVTD4p_R.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-30T16:52:27.020Z`, `commit` `50eb1ea2`, `dev` false. `dist/hidden-omitted.json`: `omitted` `[]`, `auditBuild` true, `devPreview` true, `stubs` `[]`.

**Mode:** headless Chromium (Playwright) against the local preview on `http://127.0.0.1:3023/`; sample herd onboarding completed (`293 rabbits, 3 breedings, 7 tasks, 1 photo, 13 cages, 8 care logs, 2 shows`); desktop 1280 × 900 and phone 390 × 844. Browser-local overrides used `pedigree.dev.moduleStatusOverrides.v1`: active run `{"shows":"active","wool":"active"}`; hidden run `{"shows":"active"}`; final state `null` (key removed). The switches used **Test Show** / **Test Hide** on Admin → Hide Module Helper → `The switch`. One wool harvest was saved through the UI on Copper Creek Blaze (`450g Prime / 300g Grade`, `Shear`) so the save and delete controls and stored-row stay could be checked; the scratch browser profile was removed after the walk.

**Row source:** `src/app/moduleReferenceTable.ts` `wool` row; mounted-panel stub at `src/app/moduleHiderIds.ts` (`MODULE_MOUNTED_PANELS.wool` → `WoolHarvestPanel`); panel at `src/components/WoolHarvestPanel.tsx`; profile mount at `src/components/herd/animalProfile/AnimalProfileCare.tsx:117-128`.

**Source note:** the animal-profile `ModuleOwned moduleId="wool"` wrapper and the build stub both gate the panel. The Show Entry Form checkbox is gated at `src/components/shows/ShowsScreenModals.tsx:131-144`; the document column and `Fur / Wool Entries` line at `src/domain/showDocuments.ts:150-267`; the Remark Cards rubric line at `src/domain/showDocuments.ts:55-64`. The pedigree style controls are filtered at `src/components/print-preview/PedigreeStylePanel.tsx:93-103`; the `Wool / Fiber` print line and `IAGARB` panel are gated in `src/domain/syncExportBuilders.ts` and `src/domain/syncExportBuilders/syncExportBuildersMarkup.ts:102-112`.

### Numbered walk results

| # | Module | Place checked | Width | Exact words with `wool` active | Exact words after hiding `wool` | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `wool` | Admin → Hide Module Helper → `The switch` | 1280 × 900 and 390 × 844 | **Test Show** → active overrides; banner `Sandbox preview active (2 overrides) — local to this browser only; source code is unchanged.` | **Test Hide** → hidden override removed; final overrides `null`; no banner. | PASS — switch state; overrides restored. |
| 2 | `wool` | Home, Settings, Quick-Jump Finder, Shortcuts Help, phone More sheet, hub Customize slots | 1280 × 900 and 390 × 844 | Home and Settings have no wool words; Quick-Jump `wool` and `IAGARB` both return `0 matches`; Shortcuts Help has no wool words; More sheet lists `Shows` (active) and no wool entry; Customize slots stay `Bench`, `Herd`, `Breeding`, `Tasks`. | Same results; Quick-Jump still `0 matches`; same More sheet and slot lists. | PASS — no change. |
| 3 | `wool` | Herd list, herd toolbar, Bench | 1280 × 900 and 390 × 844 | Herd rows, toolbar and Bench have no wool words; Bench queue and controls unchanged. | Same; no wool words. | PASS — no change. |
| 4 | `wool` | Animal page → wool panel, form and saved row | 1280 × 900 and 390 × 844 | `Wool / Fiber Harvests & IAGARB Scoring`; `Track prime & grade fleece weights (g), 90-day shearing yield vs. 325g benchmark, and IAGARB 7-position scores.`; `Log Wool Harvest`; empty state `No wool harvests recorded for this animal yet.`; form `Save Harvest`; saved row `750 g (1 clip)`, `450g Prime / 300g Grade`, `750 g/90d· ≥325g Pass`, `Best IAGARB Score`, delete button accessible name `Delete wool harvest`. | Whole wool section, form, buttons, saved row and stats are absent. | **FAIL** — panel and controls leave, but exact panel/form/empty words are not named (`WoolHarvestPanel.tsx`; `AnimalProfileCare.tsx:117-128`). |
| 5 | `wool` | Pedigree → `Export .HTM / Print PDF` style panel and preview | 1280 × 900 (style panel) and 390 × 844 (preview frame) | Style panel lists `IAGARB German Angora` under `Layout:` and in quick styles (`Classic Full Tree`, `Grand Champion Cert`, `Family Photo Keepsake`, `IAGARB German Angora`, `Deep 8-Gen Ledger`, `Laser Ink Saver`); preview frame line `Wool / Fiber: 750g total (450g prime · 300g grade · 1 harvest) · 750g/90d`. | No `IAGARB`, `Wool`, `Angora` or `German` line in style panel or preview frame; `Layout:` keeps `Classic Full Tree`, `Show Certificate`, `Compact Ledger`, `Family Portrait (Photos)`. | **FAIL** — IAGARB layout and quick preset both leave; row names layout only and does not name the printed wool line (`PedigreeStylePanel.tsx:93-103`; `syncExportBuildersMarkup.ts:102-112`). |
| 6 | `wool` | Shows → `Entry Form` modal and preview | 1280 × 900 and 390 × 844 | Modal has `Enter Fur / Wool` checkbox; frame has `FUR/WOOL` column and `Fur / Wool Entries: 0`. | Modal has no `Enter Fur / Wool` checkbox; frame has no `FUR/WOOL` column and no `Fur / Wool Entries` line; `Total Entries: 2` stays. | **FAIL** — checkbox and totals line are not named (`ShowsScreenModals.tsx:131-144`; `showDocuments.ts:150-267`). |
| 7 | `wool` | Shows → `Remark Cards` preview | 1280 × 900 and 390 × 844 | Two cards each list `☐ Fur / Wool Quality` with the other checklist lines. | No `Fur / Wool Quality` line; other checklist lines stay. | **FAIL** — rubric line is not named (`showDocuments.ts:55-64`). |
| 8 | `wool` | Stored wool record while hidden and shown again | 1280 × 900 and 390 × 844 | Saved harvest shows on Copper Creek Blaze; hub sample line `Clear Non-Testing Data (1 wool harvest)`. | Hidden panel has no wool line; hub sample line still reads `Clear Non-Testing Data (1 wool harvest)`; re-showing `wool` restores the saved `750 g (1 clip)` row. | PASS — stored record stays; backup and restore were not opened. |

### Why the `wool` row fails

The row says wool is hidden by ruling and has no route, the animal-profile panel and its save/delete controls are stubbed, the IAGARB layout leaves the pedigree print panel, wool lines, sections and Fur/Wool document columns are omitted, and stored records, backups and restores stay. Those losses and stays hold. The row leaves out the Show Entry Form `Enter Fur / Wool` checkbox and `Fur / Wool Entries: 0` totals line, the Remark Cards `☐ Fur / Wool Quality` rubric line, the `IAGARB German Angora` quick style preset, the exact animal-profile panel heading, description, buttons and empty-state words, and the printed `Wool / Fiber` line. No app code change is needed: the row can name these omissions.
