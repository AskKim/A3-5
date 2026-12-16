SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# CSV import review wording: two commit buttons and "Nothing new" (2026-12-16)

**Last-Edited Timestamp:** 2026-12-16
**Branch:** `docs/csv-import-wording-2026-12-16`
**Base:** fresh `origin/main` at `cf41fdc38`

## PART 1 — FOR HUMANS

**Short answer:** on a fresh build of `origin/main` `cf41fdc38`, an own-export CSV review still
shows both `Import N Animals From This Export` and `Merge N Animals Into This App`, even when the
same screen says `Nothing new will be added` or when the file has already matched every animal.
The two buttons call the same merge action; they are two labels for one press, not two different
outcomes. When a file changes values and opens the conflict box, the top Import shortcut is hidden
and only the bottom Merge button remains, still above `Nothing new will be added`. The app's own
file is called a Herd Records Spreadsheet on the hub and an External Platform Importer / own herd
roster export in the review panel.

### How this was measured

- **Build:** production keeper build from `npm run build` on fresh `origin/main` **`cf41fdc38`**
  (`dist/build.json`: entry `assets/index-CijaCS8O.js`, built
  `2026-12-16T16:51:17.205Z`, `dev: false`), served with `vite preview` on port 3022. Walked in
  headless Chromium in the chat preview at **390 × 844** and **1280 × 900**. Both widths showed
  the same words and counts.
- **Files:** four invented 41-column Herd Records Spreadsheet CSVs (the app's own export header
  shape): `silverbrook-herd.csv` (3 rabbits: Silverbrook Juniper SB-101, Silverbrook Clover SB-102,
  Silverbrook Rowan SB-103; `Cage_Location` blank); `silverbrook-herd-update.csv` (the same 3 with
  `Cage_Location` set to `Barn A`, plus Silverbrook Willow SB-104); `silverbrook-herd-fill.csv`
  (the same 3 only, with `Barn A`); and `silverbrook-herd-changed.csv` (the 4 animals, with
  Juniper's weight `8 lb 4 oz` → `8 lb 10 oz` and cage `Barn A` → `Barn B`).
- **Path:** fresh workspace (Getting Started → `Use My Workspace` → `Use Rabbit` → `Import my
  records` → `Finish and open Import`), then `Import Herd Roster (.CSV)` in 2A for every file.
  No code, copy, test, verdict or decision row was changed.

### What the keeper reads on the review, in order

**Shared top, every own-export review:** above the panel sits the 2A card (`Import Herd Roster
(.CSV)` and its `reads the Herd Records Spreadsheet this app writes in 01 · System Backup`
paragraph). Then the file opens in the same panel used for other platforms, under the 2B heading.
In reading order the panel shows:

1. `2B · OTHER PLATFORM SPREADSHEETS & JSON` and `Other programs’ spreadsheets and JSON pedigrees.
   The app’s own Herd Records Spreadsheet (.CSV) is imported in 2A above.` Then the panel heading
   `External Platform Importer`, badge `Other platforms · CSV · JSON`, and summary beginning
   `Imports other programs’ spreadsheets — ... For the app’s own Herd Records Spreadsheet (.CSV),
   use Import Herd Roster (.CSV) in 2A above.`
2. `Source Platform` set to `Spreadsheet & JSON Pedigree Importer`; `Default Species` set to
   `Rabbit`; the `Drop another program’s CSV/TSV spreadsheets ...` paragraph and
   `Smart Merge & Image Compression: ...` sentence.
3. `Add Another File (#2)`, `Download Starter CSV Template`, `Clear Staged Files`, then
   `Staged Files (1): File #1: <file name>` and the summary cards (`Animals & Ancestors`,
   `Breedings / Litters`, `Weights & Care Logs`, `Matched Photos`, `Isolated Species Detected:
   Rabbit`).
4. `All 41 columns are accounted for: 38 mapped, 3 rebuilt by the app.`, the column-change
   sentence, and `Rebuilt by the app: Lineage_Potential_Carriers, Photo_Count,
   Primary_Photo_File.`
5. The green own-export block: `This file is the app's own herd roster export. You can import it in
   one press; the column list is still here if you want to check it.` with `View 41 columns` and,
   when there are no conflicts, `Import N Animals From This Export`.
6. `Herd Lifecycle Classification: N animals · N active · 0 archived`, the archived sentence, and
   `Review Active / Archived (N animals)`.
7. The state line(s) in the table below.
8. `Inspect CSV file & detected columns (1 table)` and the bottom commit button
   `Merge N Animals [ (N Conflict Choices Applied)] Into This App`.

The state differences, in the order they appear (all counts below are from the 390 and 1280
screens; each was seen at both widths):

| File state | Summary card | State line(s) on the review, in order | Buttons |
| --- | --- | --- | --- |
| **Adds new animals** — empty workspace, 3 new | `3` / `0 parent links`; `3` weights and care logs | No matched line and no warning | `Import 3 Animals From This Export`; bottom `Merge 3 Animals Into This App` |
| **Adds new + updates existing** — 3 matched + 1 new, no contradictions | `4` / `0 parent links · 3 matched existing animals` | `Matched 3 existing animals already in this workspace with zero data contradictions — importing will add 1 new animal and fill any blank fields, pedigree links, logs, and photos on the matched animals.` | `Import 4 Animals From This Export`; bottom `Merge 4 Animals Into This App` |
| **Only updates existing — blank fields filled** — 3 matched, 0 new, no contradictions | `3` / `0 parent links · 3 matched existing animals` | `Nothing new will be added: all 3 animals in this file are already in this workspace.` (no matched line) | `Import 3 Animals From This Export`; bottom `Merge 3 Animals Into This App` |
| **Every row matches, no change** — 4 matched | `4` / `0 parent links · 4 matched existing animals` | `Nothing new will be added: all 4 animals in this file are already in this workspace.` (no matched line) | `Import 4 Animals From This Export`; bottom `Merge 4 Animals Into This App` |
| **Only updates existing — changed values** — 4 matched, 0 new, 1 animal with 2 conflicts | `4` / `0 parent links · 4 matched existing animals` | `Preexisting Animal Contradictions Detected (1 animal · 2 fields)`; `These animals already exist in this app with different values. Click the value you want to keep for each contradicting field below (or apply a bulk rule).`; `Keep All Current` and `Use All Incoming`; the Silverbrook Juniper row with `Matched by ID · 2 conflicts`, `All Current`, `All Incoming`, Weight and Cage/Group Location choices; then `Nothing new will be added: all 4 animals in this file are already in this workspace.` | No Import shortcut (hidden by the conflict); only bottom `Merge 4 Animals (1 Conflict Choices Applied) Into This App` |

Notes from the walk:

- The blank-fill update merged cleanly, but its review was word-for-word the same as the all-matched
  no-change review. After Merge its toast read `Spreadsheet & JSON Pedigree Importer import
  complete: 3 rows matched to animals already in your herd; no new animals added. Nothing new will
  be added: all 3 animals in this file are already in this workspace.` and its receipt said
  `New animals added: 0.` — the warning repeats `Nothing new will be added` even though the file
  filled blank fields.
- On the changed-value conflict review, the top own-export sentence still said `You can import it
  in one press;` while only the bottom Merge button was present, and that button still had the
  `Nothing new will be added` warning directly above it.

### Where the two button labels come from, and whether both can be true

| Label and screen place | Source |
| --- | --- |
| `Import N Animals From This Export` — green own-export block near the top | `src/components/external-importer/ImportMappingSection.tsx:160-199`; label template at lines 192-194. It is shown only when the file headers match the app's own export, there is at least one animal, there are no conflicts and no unresolved parent links (`isSelfExport` at line 93; conditions at lines 177-180). Its onClick calls `handleCommit()` at lines 184-185. |
| `Merge N Animals [ (N Conflict Choices Applied)] Into This App` — full-width bottom button | `src/components/external-importer/ImportCommitSection.tsx:132-153`; label template at lines 144-152, including the conflict suffix at lines 145-147. Its onClick calls `handleCommit()` at lines 135-136; it is enabled when `hasImportableRecords` is true. |

Both buttons call the same handler, `handleCommit` in
`src/components/external-importer/useExternalImporterBindings.tsx:701`. So both can appear on the
same screen — and both can be true in the narrow sense that either press starts the same merge —
only on the own-export reviews with no conflicts (the Add new, Matched + new, blank-fill update and
all-matched states above). They are not two different operations.

They are still easy to misread. `N` in **both** labels is `preview.animals.length`, every animal
row read from the file, including rows already in the workspace — not the number of new animals.
The matched line condition suppresses the green matched sentence when every animal is already
matched (`ImportReviewSection.tsx:338-340`), while the engine adds `Nothing new will be added`
(`pedigreeImportEngine.ts:923-938`). That leaves two enabled commit buttons promising an
import/merge of 4 animals beside a warning that nothing new will be added, and on the 4-row
blank-fill file the same text appears even though fields can change. On the conflict review the
Import shortcut is correctly absent because `preview.conflicts.length === 0` is false, but the
bottom Merge button still shows the `Nothing new` warning above it. A keeper cannot tell from the
words whether to press the top or bottom button, or whether the press will add animals or only
update existing ones.

### What the hub calls the app's own CSV, and what the importer calls it

- **Export hub:** the System Backup download button is `Herd Records Spreadsheet (.CSV)`
  (`HubBackupPanel.tsx:381`); the exporter registry name is `Herd Roster Spreadsheet`
  (`src/domain/exporters/registry.ts:104`).
- **Import hub 2A:** heading `2A · Native Restore, Merge & Herd Roster CSV`
  (`HubImportsPanel.tsx:242`), description `Import the app’s own Herd Records Spreadsheet (.CSV)
  here; other programs’ spreadsheets go in 2B below.` (lines 245-252), button `Import Herd Roster
  (.CSV)` (line 401), and paragraph `Import Herd Roster (.CSV) reads the Herd Records Spreadsheet
  this app writes in 01 · System Backup. It opens in the review panel below before anything is
  written. Kintracs, ZooEasy, Hutch, Everbreed, CattleMax and other programs’ spreadsheets stay in
  2B below.` (lines 409-412).
- **Import hub 2B:** heading `2B · Other Platform Spreadsheets & JSON` (lines 716-717) and
  `Other programs’ spreadsheets and JSON pedigrees. The app’s own Herd Records Spreadsheet (.CSV)
  is imported in 2A above.` (lines 720-722).
- **Importer panel, for the same staged own file:** heading `External Platform Importer`
  (`ExternalImporterHeader.tsx:28`), badge `Other platforms · CSV · JSON`
  (`csvPedigreeImporter.ts:780`), source dropdown `Spreadsheet & JSON Pedigree Importer` (line
  641), summary saying it `Imports other programs’ spreadsheets ...` and pointing own files back
  to 2A (line 784) — while the own-file block says `This file is the app's own herd roster
  export.` (`ImportMappingSection.tsx:163`).

So the same app-written file is a `Herd Records Spreadsheet (.CSV)` on the hub, a `Herd Roster
Spreadsheet` in the exporter registry, an `Import Herd Roster (.CSV)` at the import door, and an
`own herd roster export` inside an `External Platform Importer` panel badged `Other platforms ·
CSV · JSON`.

### Is this a real wording defect, and the plain-words options

**Yes — a keeper can trip on it.** On an all-matched or blank-fill re-import both enabled buttons
promise an import/merge of N animals beside `Nothing new will be added`; on a changed-value
re-import that warning sits above a merge that can save a weight or cage; and the app's own file
is reviewed under `External Platform Importer` / `Other platforms`. Plain-words options for Bea
to choose, not picked here: **(1) one commit button** — remove `Import N Animals From This Export`
and keep the bottom `Merge N Animals Into This App` as the only commit button, change the
own-export sentence to point to that button instead of `one press`, change the warning to `No new
animals will be added: all N animals in this file already match animals in this workspace.`, and
call the own-file review `Herd Roster CSV Review` instead of `External Platform Importer` /
`Other platforms`; or **(2) keep both buttons, fix the words** — make the own-export notice say
both buttons do the same merge, change the warning to `No new animals will be added`, and hide the
`Other platforms` heading, summary and other-programs lines when the staged file is the app's own
export. No option is picked here.

### Screenshots

All 14 PNGs are in
[`docs/screenshots/csv-import-wording-2026-12-16/`](../../screenshots/csv-import-wording-2026-12-16/).

| Screen state | 390 × 844 | 1280 × 900 |
| --- | --- | --- |
| Import hub top (2A/2B cards) | [`390-hub.png`](../../screenshots/csv-import-wording-2026-12-16/390-hub.png) | [`1280-hub.png`](../../screenshots/csv-import-wording-2026-12-16/1280-hub.png) |
| Import hub 2A paragraph and 2B card | [`390-hub-2b.png`](../../screenshots/csv-import-wording-2026-12-16/390-hub-2b.png) | [`1280-hub-2b.png`](../../screenshots/csv-import-wording-2026-12-16/1280-hub-2b.png) |
| Review: adds new (3 new) | [`390-review-add.png`](../../screenshots/csv-import-wording-2026-12-16/390-review-add.png) | [`1280-review-add.png`](../../screenshots/csv-import-wording-2026-12-16/1280-review-add.png) |
| Review: 3 matched + 1 new | [`390-review-mixed-update.png`](../../screenshots/csv-import-wording-2026-12-16/390-review-mixed-update.png) | [`1280-review-mixed-update.png`](../../screenshots/csv-import-wording-2026-12-16/1280-review-mixed-update.png) |
| Review: only updates existing, blank fields filled | [`390-review-fill-update.png`](../../screenshots/csv-import-wording-2026-12-16/390-review-fill-update.png) | [`1280-review-fill-update.png`](../../screenshots/csv-import-wording-2026-12-16/1280-review-fill-update.png) |
| Review: every row matches, no change | [`390-review-all-matched.png`](../../screenshots/csv-import-wording-2026-12-16/390-review-all-matched.png) | [`1280-review-all-matched.png`](../../screenshots/csv-import-wording-2026-12-16/1280-review-all-matched.png) |
| Review: only updates existing, changed values (conflicts) | [`390-review-conflict-update.png`](../../screenshots/csv-import-wording-2026-12-16/390-review-conflict-update.png) | [`1280-review-conflict-update.png`](../../screenshots/csv-import-wording-2026-12-16/1280-review-conflict-update.png) |

## PART 2 — FOR AI / DEVELOPERS

- **Build and walk:** built with `npm run build` on fresh `origin/main` `cf41fdc38`; `dist/build.json`
  names `assets/index-CijaCS8O.js`, built `2026-12-16T16:51:17.205Z`, `dev: false`, and
  `ImportExportHubScreen-27HfWpX3.js` is in `dist/assets/`. Served with `vite preview --host
  0.0.0.0 --port 3022`; driven at both viewports through the chat preview browser. Walk used the
  2A `Import Herd Roster (.CSV)` door for every file, so the own-export review is reached through
  the same `ExternalImporterPanel` as 2B.
- **State order summary:** the state table above is the observed rendered `innerText` at both
  widths; the dialog/card order matches the code order: 2B panel header and mapper
  (`ExternalImporterPanel.tsx`), staged summary, `ImportMappingSection` own-export block,
  `ImportReviewSection`, `ImportCommitSection`, then 2C calendar.
- **Condition for two buttons:** `ImportMappingSection.tsx:93` computes `isSelfExport` from the
  header set; lines 160-199 render the block for a self export; lines 177-180 require
  `hasImportableRecords && preview.animals.length > 0 && preview.conflicts.length === 0 &&
  (preview.unresolvedParentLinks?.length ?? 0) === 0`. The bottom button (`ImportCommitSection.tsx:
  132-153`) disables only on `!hasImportableRecords || isImporting`, so it stays enabled on
  all-matched and blank-fill previews where `preview.animals.length > 0`.
- **Shared action:** both buttons call `handleCommit` (`ImportMappingSection.tsx:184-185`;
  `ImportCommitSection.tsx:135-136`), defined at
  `useExternalImporterBindings.tsx:701`; `preview.animals.length` is the total parsed animals, not
  `matchedExistingAnimalsCount`. The green matched sentence is gated by
  `ImportReviewSection.tsx:338-340` (`matchedExistingAnimalsCount > 0` and `< animals.length`, no
  conflicts), and the all-matched warning is appended in `pedigreeImportEngine.ts:923-938` whenever
  every animal matched and none is unedited sample data. Warnings render at
  `ImportReviewSection.tsx:728-740` and are joined into the completion toast at
  `useBackupFileTransfers.ts:334-345`.
- **Naming anchors:** `HubBackupPanel.tsx:381` (`Herd Records Spreadsheet (.CSV)`);
  `src/domain/exporters/registry.ts:104` (`Herd Roster Spreadsheet`);
  `HubImportsPanel.tsx:242` (2A heading), `:401` (`Import Herd Roster (.CSV)`), `:409-412` (2A
  CSV paragraph), `:716-722` (2B heading and own-file pointer);
  `ExternalImporterHeader.tsx:28` (`External Platform Importer`);
  `csvPedigreeImporter.ts:641` (source name), `:780` (badge), `:784` (summary);
  `ImportMappingSection.tsx:163-165` (own-export sentence).
- **Proposed option anchors, not applied:** option 1 touches `ImportMappingSection.tsx:160-199`
  (remove shortcut, change own-export sentence), `ImportCommitSection.tsx:132-153` (keep one
  button), `pedigreeImportEngine.ts:923-938` (warning wording),
  `ExternalImporterHeader.tsx:20-32` / `csvPedigreeImporter.ts:641-784` (own-review naming) and
  `HubImportsPanel.tsx:80-98` (all-matched hub line if kept). Option 2 touches
  `ImportMappingSection.tsx:160-199` (notice wording), `pedigreeImportEngine.ts:923-938`,
  and owns the same own-review header suppression. Neither option is applied here.
- **Not proved:** a real phone or touch keyboard, iOS/Android native file pickers, other
  platforms' CSV shapes, a post-merge page reload, or the live Pages site. The screenshots are
  viewport captures scrolled to the review/button region, not full-page captures.
- **No changes:** docs and screenshots only; no `src/`, test, gate, budget, ceiling, decision
  row, prompt, deploy or workflow file changed; no wire entry signed. Checked:
  `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run check:doc-claims`,
  `npm run verify:gates` and `git diff --check` PASS.
