SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Tag readiness — one honest page on what the tag rests on

**Last-Edited Timestamp:** 2026-12-17

### Last checked against `main` — 2026-12-16

Checked on fresh `origin/main`
`4ee4778410833003cce04e77c9efb14af67eb380` (`git fetch origin main`, then
`git rev-parse origin/main`): every commit and state page named below was rechecked on that tip by
ancestry and presence on `main`. Since the earlier `2f9c2766f` check, the live-proof lines on rows
1 and 3 landed (`a9a1337d0`, landed `8fac4f5f7`), the 2B lines test fix landed (`1909ebfbe`, test
files only), and the tag-gates fresh-check report and re-check, the independent review and the
Casey wire entry landed as docs only. The newest keeper
size reading in row 11 is at `6da6b5985` (entry `index-ymHARH9j.js`, 378,394 B, built 2026-12-16);
older readings at `d2f73f963` (`index-BuXpJ-qX.js`, 378,394 B) and `7ff1c8c49`
(`index-D5HdPG7y.js`, 378,366 B) remain in row 11. PART 2 records these readings; the last full
truth audit is [`state/tag-readiness-truth-2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/tag-readiness-truth-2026-12-15.md).

## PART 1 — FOR HUMANS

This page reports. It does not fix anything, it opens no work order, and it adds no decision row. It
puts four things side by side: what is proven and by what, what is still open, what is not proven,
and what only Kim can decide.

The bar is [`V3_TAG.md`](./V3_TAG.md): CSV import works, and records read back out of the month grid
on the Breeding page. The Evans and Everbreed importers are not in this tag, and nothing on this page
counts them.

How to read a proof: a **walk step** is a path a person pressed through in a built app at 390 px wide
and at 1280 px wide. A **merge sha** is a commit on `main`, checked here by ancestry, not by reading a
page that says it landed. A **measured number** carries the command that printed it.

### 1. What is proven, and by what

| # | The claim | The proof |
| --- | --- | --- |
| 1 | The CSV import lands the animals, the parent links, the weights and the pens. | Tag walk step 2, PASS at 390×844 and 1280×900 on `84e9bb3a6`: toast `…import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.`, hub `6 animals · 0 breedings`, herd `Active (6)`, `Bucks (2)`, `Does (4)`, `Viewing 1–6 of 6`. Release walk step 2 repeats it, PASS at both widths on `e09c6fa82`. V3 bar reproof 2026-12-15 on fresh main `3ec5f52e9` local build `assets/index-l11fCUVb.js` (live preview was older at `0aa97198`): mixed CSV with sample herd 4 read, 2 matched, 2 new, 1 skipped (receipt also `Removed 325 of the app's own starter Rabbit records`), empty workspace 4 read, 0 matched, 4 new, 1 skipped; exported 41-column, 4-row CSV re-imported 4 read, 0 matched, 4 new, 0 skipped, at 390×844 and 1280×900 ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/v3-bar-reproof-2026-12-15.md)). Newest proof: reproof commit `a494ca57a`, landed `e8427cc85` (ancestors of the tip). **Walked again at the current tip:** release walk step 2 on fresh main `4601742cf` (keeper build `assets/index-CbfIbzpW.js`, 379,522 B) at 390×844 and 1280×900, PASS — preview `Staged Files (1):`, `Merge 5 Animals Into This App`; toasts `Import worked: 5 animals and 5 weights added from Spreadsheet & JSON Pedigree Importer.` and `Spreadsheet & JSON Pedigree Importer import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.`; Herd `Active (6)`, `Bucks (2)`, `Does (4)`, `Viewing 1–6 of 6`; 0 console/page errors ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/release-walk-at-tip-2026-12-15.md)). **Walked again at the current tip:** release walk path 1 on fresh main `ddfc3b6f7` (keeper build `assets/index-BUTE0TMs.js`, 378,366 B) at 390×844 and 1280×900, PASS — preview `Staged Files (1):`, `Animals & Ancestors` 5 / `6 parent links`, `Weights & Care Logs` 5, `Isolated Species Detected: Rabbit`, `All 11 columns are mapped.`, `5 rows · 11 columns: 11 mapped`, `Merge 5 Animals Into This App`; toasts `Import worked: 5 animals and 5 weights added from Spreadsheet & JSON Pedigree Importer.` and `Spreadsheet & JSON Pedigree Importer import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.`; receipt `Came in: 5 animal rows from a 5-row file.` / `Already in your herd: 0 matched existing animals.` / `New animals added: 5.` / `Left out: 0 rows — every row had an animal name or ear tag.`; Herd `Active (5)`, `Archived (0)`, `Bucks (2)`, `Does (3)`, `Viewing 1–5 of 5`; Clover profile `CLO-3 · Rabbit · Active`, Weight `5 lb 2 oz`, Sire `Juniper (JUN-2)`, Dam `Maple (MAP-1)`; pens proved in the path 2 exported CSV `Cage_Location` values `Hutch B2` (Cedar), `Hutch B1` (Clover), `Hutch B3` (Hazel), `Hutch A2` (Juniper), `Hutch A1` (Maple) because the cages module is hidden on the profile; 0 console/page errors ([state page](./state/release-walk-at-tip-2026-12-16.md)). **Pointer (2026-12-16, CSV review wording):** Bea's 13:02 ruling applied in fix `daaadbb15` — one bottom `Merge N Animals Into This App` commit button, own-export sentence pointing to it, `No new animals will be added: all N animals in this file already match animals in this workspace.` warning, own-file heading `Herd Records Spreadsheet Review` / badge `This app's own CSV`, hidden other-programs summary and 2B lines; walked at 390×844 and 1280×900 on the built app (entry `assets/index-DYrCPT7D.js`, 378,394 B) for other-program 2 new, own-export 3 new, mixed 3+1, blank-fill 3, all-matched 3 and changed conflict 4, one commit button on each review, receipt unchanged, 0 page errors ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/csv-review-one-button-2026-12-16.md); findings (CSV_IMPORT_REVIEW_WORDING_2026-12-16.md) — retired 2026-12-18; carried by docs/agent/state/csv-review-one-button-2026-12-16.md). **Live proof (2026-12-16):** live build `2f9c2766` (`assets/index-CjwTzvIu.js`, 379,436 B) walked at 390×844 and 1280×900 on fresh empty Rabbit herds in all six states — other-program 2 new, own-export 3 new, blank-fill update 3, all-matched 3, mixed add+update 3 matched + 1 new, changed-value conflict 4 (1 animal · 2 fields); one commit button per review, new `No new animals will be added: all N animals in this file already match animals in this workspace.` warning, own-file heading `Herd Records Spreadsheet Review` / badge `This app's own CSV` ([live state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/csv-review-one-button-live-2026-12-16.md)). |
| 2 | A messy keeper spreadsheet no longer breaks the import. | Seventeen file shapes were put through both readers; IMP-621 (a quote inside a note swallowed the file) is fixed, and IMP-622–625 are fixed, each with its check (`CSV_IMPORT_EDGE_CASES.md` — retired 2026-12-18; see docs/agent/state/fix-csv-import-four-defects.md). The two refusal and success messages (IMP-619, IMP-620) are fixed with them. **Walked at the current tip:** fresh main `12be65e18` keeper build `assets/index-UH7OnEiy.js` (379,555 B), 2026-12-16, 390×844 and 1280×900: `walk24-messy-herd.csv` alone (602 B, BOM + CRLF, 9 columns, 7 data rows, mixed-case/spaced header, unknown column) PASS both widths — preview `Staged Files (1):`, `Animals & Ancestors 5`, `Weights & Care Logs 4`, `Not imported: favourite 🥕.`, `6 rows · 9 columns: 8 mapped, 1 not imported`; warnings named row 5 long-row refusal, `1 rows named no animal`, impossible date blanked + ambiguous date month-first, and 3 animals sharing tag `BR-1` kept; merge `Merge 5 Animals Into This App`; receipt `Came in: 5 animal rows from a 6-row file.` / `Already in your herd: 0 matched existing animals.` / `New animals added: 5.` / `Left out: 1 row — no animal name or ear tag, so it was skipped.`; toast `Import worked: 5 animals and 4 weights added from Spreadsheet & JSON Pedigree Importer.`; Herd `Active (5)`, `Archived (0)`, `Bucks (2)`, `Does (3)`, `Viewing 1–5 of 5`, with tag-only `BR-2` named correctly, inch-mark note `5" pipe`, quoted note kept, and `Long Row` / `BR-3` absent. Stray unclosed quote refused with plain sentence (`Could not read "walk24-stray-quote.csv" as a table...`), Merge 0 disabled, herd 0. IMP-619 stale restore refusal cleared on CSV pick at both widths. **IMP-622 UI staging defect fixed and proved on a screen:** dropping a good file with a zero-byte file stages the readable files, offers Merge, and shows on the review `Left out "imp622-empty.csv" because it is empty. The other file is ready to review.`; a drop where every file is empty is refused with `The file you picked ("imp622-empty.csv") is empty, so pick a file with data instead.` and stages nothing; a single good file alone is unchanged. Proved by new tests in `src/components/__tests__/externalImporterPanel.deep.render.test.tsx` ([fix state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/fix-imp-622-2026-12-15.md)) and walked on fresh main `945f1f4ae` keeper build `assets/index-C9eI0JJV.js` (379,555 B) at 390×844 and 1280×900: mixed review showed `Staged Files (1):`, `Animals & Ancestors 2`, `Weights & Care Logs 2`, `Merge 2 Animals Into This App`; merge receipt `Came in: 2 animal rows from a 2-row file.` / `New animals added: 2.`; herd `Active (2)`, `Bucks (1)`, `Does (1)`, `Viewing 1–2 of 2` with `Bramble` and `Clover`; all-empty refusal staged nothing, offered no Merge and left herd `Active (2)`; single good file alone showed `Merge 2 Animals Into This App` ([browser state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/prove-imp-622-2026-12-15.md), 14 screenshots). **Staged file names readable at 390 px:** on fresh main `79eaaa8bf` keeper build `assets/index-Ew9HW6mD.js` (378,259 B), 2026-12-16, two same-prefix files `imp622-good-herd-2026-12-15.csv` and `imp622-good-herd-2026-12-16.csv` staged at 390×844 and 1280×900 — the staged row now wraps the full name onto three lines at 390 (row 65 px high, name 107×48 px) instead of cutting it short with `imp622-good-h...`, and stays one line at 1280 (row 47 px, name 211×16 px); the row keeps the full name on `title`, Remove is 30×30 px, Merge is 44 px high and reachable, no horizontal overflow, 0 console/page errors; red-first test in `src/components/__tests__/externalImporterPanel.deep.render.test.tsx` failed with `expected null to be 'imp622-good-herd-2026-12-15.csv'` then passed 38/38 with the existing single-good-file and empty-file tests ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/import-file-name-cut-short-2026-12-15.md), 4 screenshots). **Live preview (2026-12-16):** on `https://askkim.github.io/A3-5/`, bundle `assets/index-C_QVaAx8.js`, build commit `982ac448`, built `2026-12-16T17:33:03Z`: MESSY-1 passed at 390×844 and 1280×900 — review `Animals & Ancestors 2`, `Merge 2 Animals Into This App`; receipt `Came in: 2 animal rows from a 2-row file.` / `Already in your herd: 0 matched existing animals.` / `New animals added: 2.` / `Left out: 0 rows — every row had an animal name or ear tag.`; herd two `Echo` rows with `Active (2)`, `Does (2)`, `Viewing 1–2 of 2`; 0 console/page errors ([live state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/messy-fixes-live-preview-2026-12-16.md)). MESSY-2 (`68b4e1574`) and the earlier CSV edge-case and staging fixes are also in `982ac448`, but this live walk did not import `duplicate-tags.csv` or test those CSV cases; only MESSY-1 was walked. |
| ↳ 2 | | **Pointer (2026-12-16):** newest named proof base for this row is `79eaaa8bf` ([staged-filename state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/import-file-name-cut-short-2026-12-15.md)); `09369cbbe` wrapped staged filenames. The messy-data walk on `b4c1ef55` (findings (MESSY_DATA_2026-12-16.md) — retired 2026-12-18; fixed in `93e65e2e6`; see docs/agent/state/findings-retirement-landed-2026-12-18.md) recorded MESSY-1 and MESSY-5; **MESSY-1 and MESSY-6 are fixed in `93e65e2e6` (landed `6cd288c4e`), MESSY-2 in `68b4e1574`, MESSY-3 in `091aee692`, and MESSY-4 in `7a9b9cde9`**. **MESSY-5 is the one still open**; it waits on Bea's choice of wording, with the options in `MESSY-5-WORDING-OPTIONS_2026-12-16.md` — retired 2026-12-18; see docs/agent/state/findings-retirement-landed-2026-12-18.md. **Follow-up (2026-12-16, fresh `origin/main` `7f36db353`):** MESSY-5 is fixed in `8d7e279a4` (landed `8adb18b61`) by Bea's Option A: the row is kept as `Unknown` and one warning sentence shows on review and in the toast, receipt unchanged (`In "number-as-word.csv", 1 sex value could not be read and was saved as Unknown.`); walked on the live site build `8adb18b6` (`assets/index-Bs57v6Jn.js`, 379,436 B, built `2026-12-16T17:55:11Z`) at 390×844 and 1280×900 with the exact wording and 0 page errors ([live state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/messy-5-live-preview-2026-12-16.md)). Verdict unchanged. |
| 3 | The receipt after an import tells the truth, and says nothing new on a second import. | F10-7 landed in merge `80caa568d` (`23705c4ce`; ancestors of the tip) — not at `e09c6fa82`, which is the later release walk's tip. The toast counts what the herd gained; the hub line reads `Import worked: 5 animals and 5 weights added…` (`src/components/hub/HubImportsPanel.tsx:85-103`). The counting sits in `src/domain/syncAndExports.ts` (`countPlatformImportGained`, `describePlatformImportComplete`); `src/domain/__tests__/platformImportGained.test.ts` held 7 tests at the move and now has 8 ([`state/entry-chunk-room-2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/entry-chunk-room-2026-12-14.md)). Later receipt fixes: `523620bc8` kept the merge receipt on screen and `d3edc0d9a` reworded the herd CSV receipt in keeper order (`Came in: 4 animal rows from a 5-row file.` etc.), walked at 390×844 and 1280×900 with 0 page errors ([`state/import-receipt-wording-2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/import-receipt-wording-2026-12-15.md)); that page's header records it landed at `d3edc0d9a` on main. **Walked again at the current tip:** release walk step 2 on fresh main `4601742cf` (keeper build `assets/index-CbfIbzpW.js`) repeated the receipt at both widths: `Import worked: 5 animals and 5 weights added from Spreadsheet & JSON Pedigree Importer.` and `Spreadsheet & JSON Pedigree Importer import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.` ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/release-walk-at-tip-2026-12-15.md)). **Pointer (2026-12-16, CSV review wording):** Bea's 13:02 ruling in fix `daaadbb15` changed no receipt wording or code; walked at 390×844 and 1280×900 (entry `assets/index-DYrCPT7D.js`, 378,394 B), receipts still read `Import receipt — Spreadsheet & JSON Pedigree Importer`, `Came in: 3 animal rows from a 3-row file.` / `4 animal rows from a 4-row file.`, `Already in your herd: 3 matched existing animals.`, `New animals added: 3.` / `New animal added: 1.` / `0.`, `Left out: 0 rows — every row had an animal name or ear tag.`; blank-fill merge still added 0 new animals ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/csv-review-one-button-2026-12-16.md); findings (CSV_IMPORT_REVIEW_WORDING_2026-12-16.md) — retired 2026-12-18; carried by docs/agent/state/csv-review-one-button-2026-12-16.md). **Live proof (2026-12-16):** live build `2f9c2766` (`assets/index-CjwTzvIu.js`, 379,436 B) walked at 390×844 and 1280×900 on fresh empty Rabbit herds in the same six states (other-program 2 new, own-export 3 new, blank-fill update 3, all-matched 3, mixed add+update 3 matched + 1 new, changed-value conflict 4); one commit button per review, new `No new animals will be added: all N animals in this file already match animals in this workspace.` warning, own-file heading `Herd Records Spreadsheet Review` / badge `This app's own CSV`; receipts recorded, 0 page/console errors ([live state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/csv-review-one-button-live-2026-12-16.md)). |
| ↳ 3 | | **Pointer (2026-12-16):** newest named proof base `4601742cf` is on `main`. Later landings touched this area: `4f6ff68a7` (landed `945f1f4ae`) changed import picker/staging and says receipt wording was not changed ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/fix-imp-622-2026-12-15.md)); `68b4e1574` changed the species fallback; `09369cbbe` wrapped staged filenames; `8bcd2b78a` (landed `b928d77e3`) corrected the import-receipt state-page header to landed; `b595d1e94` then corrected this row's sentence that said the header still says not landed. |
| 4 | CSV out writes a real file. | 2026-12-13 keeper walk: `Herd Records Spreadsheet (.CSV)` downloaded `willow-bend-rabbitry-export-2026-12-13.csv` ([`reports/WALK_FINDINGS.md`](./reports/WALK_FINDINGS.md)). The button is on the tip at `src/components/hub/HubBackupPanel.tsx:381`. 2026-12-15 V3 bar reproof pressed it at 390×844 and 1280×900: `pedigree-export-2026-12-15.csv`, 1,079 B, 41 columns, 4 data rows, re-imported into a clean workspace 4 read / 0 matched / 4 new / 0 skipped; proof commit `a494ca57a`, landed `e8427cc85` ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/v3-bar-reproof-2026-12-15.md)). No 2026-12-14 walk pressed it; the 2026-12-15 reproof did. **Walked at the current tip:** fresh main `12be65e18` keeper build `assets/index-UH7OnEiy.js` (379,555 B), 2026-12-16, 390×844 and 1280×900: 4-animal source workspace exported `walk-herd-export-2026-12-16.csv`, **1,127 B**, **41 columns**, **4 data rows** (UTF-8 BOM, CRLF); file existed and opened with Python's `csv.reader`; toast `Saved walk-herd-export-2026-12-16.csv to your browser's Downloads folder — 4 animal row(s) as a spreadsheet...`; re-imported into a clean workspace through `Import Herd Roster (.CSV)`: review `Staged Files (1):`, `Animals & Ancestors 4`, `Merge 4 Animals Into This App`; receipt `Came in: 4 animal rows from a 4-row file.` / `Already in your herd: 0 matched existing animals.` / `New animals added: 4.` / `Left out: 0 rows — every row had an animal name or ear tag.`; Herd `Active (4)`, `Archived (0)`, `Bucks (2)`, `Does (2)`, `Viewing 1–4 of 4`. Compared with 2026-12-15 `pedigree-export-2026-12-15.csv` (1,079 B, 41 columns, 4 rows): columns and rows match; +48 B because the fresh 4-animal fixture had different DOB, weight and note values and current `Updated_At_UTC` timestamps, and the filename prefix `walk-herd` comes from organization `Walk Herd`, not a format change; 0 console/page errors ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/walk-rows-2-and-4-at-tip-2026-12-15.md)). **Walked again at the current tip:** release walk path 2 on fresh main `ddfc3b6f7` (keeper build `assets/index-BUTE0TMs.js`, 378,366 B) at 390×844 and 1280×900, PASS — 5-animal workspace exported `walk-herd-export-2026-12-16.csv`, **1,408 B**, **41 columns**, **5 data rows**; file existed and opened with Python's `csv.reader`; `Cage_Location` values `Hutch B2`, `Hutch B1`, `Hutch B3`, `Hutch A2`, `Hutch A1` and weights `5 lb 6 oz`, `5 lb 2 oz`, `4 lb 15 oz`, `9 lb 1 oz`, `8 lb 4 oz`; toast `Saved walk-herd-export-2026-12-16.csv to your browser's Downloads folder — 5 animal row(s) as a spreadsheet. A CSV opens in any spreadsheet app but cannot restore the workspace; keep a .JSON or .ZIP backup for that.`; re-imported into a clean workspace `Re-import Walk` through `Import Herd Roster (.CSV)`: review `Staged Files (1):`, `Animals & Ancestors` 5 / `6 parent links`, `Weights & Care Logs` 5, `All 41 columns are accounted for: 38 mapped, 3 rebuilt by the app.`, `View 41 columns`, `Merge 5 Animals Into This App`; receipt `Came in: 5 animal rows from a 5-row file.` / `Already in your herd: 0 matched existing animals.` / `New animals added: 5.` / `Left out: 0 rows — every row had an animal name or ear tag.`; Herd `Active (5)`, `Archived (0)`, `Bucks (2)`, `Does (3)`, `Viewing 1–5 of 5`; 0 console/page errors ([state page](./state/release-walk-at-tip-2026-12-16.md)). |
| 5 | A breeding reads back out of the month grid. | Tag walk step 3, PASS at both widths: `Logged Juniper × Maple and cascaded 6 chores.`; December `Bred: 1` with the pill `Bred` on the 14th; **Next month** → January 2027, `Due: 1`, `aria-label` `Thu, 14 January 2027, 1 event`. Release walk step 3 repeats it, PASS at both widths. V3 bar reproof 2026-12-15 on fresh main `3ec5f52e9` local build `assets/index-l11fCUVb.js` (live preview was older at `0aa97198`): loaded `v3-readback.ics` (5 entries, `3 matched · 3 ready · 2 skipped`) → `Created 3 breeding records. 2 entries skipped.`; Breeding Calendar December 2026 `Bred: 3` and January 2027 `Due: 3`, identical counts and day cells before and after reload at 390×844 and 1280×900 ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/v3-bar-reproof-2026-12-15.md)). Newest proof: reproof commit `a494ca57a`, landed `e8427cc85` (ancestors of the tip). **Walked again at the current tip:** release walk step 3 on fresh main `4601742cf` (keeper build `assets/index-CbfIbzpW.js`) at 390×844 and 1280×900, PASS — `Logged Juniper × Maple and cascaded 6 chores.`; December `Month Events: 2`, `Bred: 1`, `Due: 0`; day 14 aria-label `Mon, 14 December 2026, 1 event`; selected-day aside `Bred: Maple × Juniper` / `Status: Bred` (at 390 the cell pill reads only `Bred`; at 1280 the cell reads `Bred: Maple × Juniper`); Next month January 2027 `Due: 1`, `Bred: 0`; day 14 aria-label `Thu, 14 January 2027, 1 event`; selected-day aside `Due (Kindling): Maple × Juniper` / `Gestation 31d · Kindling check and kit count` (at 390 the cell pill reads only `Due`; at 1280 `Due (Kindling): Maple × Juniper`); 0 console/page errors ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/release-walk-at-tip-2026-12-15.md)). **Walked again at the current tip:** release walk path 3 on fresh main `ddfc3b6f7` (keeper build `assets/index-BUTE0TMs.js`, 378,366 B) at 390×844 and 1280×900, PASS — `Logged Juniper × Maple and cascaded 6 chores.`; ledger `Maple × Juniper · Bred · COI 0.00%`, `Bred Dec 14, 2026 · Due Jan 14, 2027`; December 2026 `Month Events: 2`, `Due: 0`, `Bred: 1`; selected day 14 aside `Dec 14, 2026`, `Waxing Crescent`, `26% lit · Day 5.1`, `FARM SCHEDULE (1)`, `Bred: Maple × Juniper`, `Status: Bred`; Next month January 2027 `Month Events: 2`, `Due: 1`, `Bred: 0`; selected day 14 aside `Jan 14, 2027`, `First Quarter`, `41% lit · Day 6.5`, `FARM SCHEDULE (1)`, `Due (Kindling): Maple × Juniper`, `Gestation 31d · Kindling check and kit count`; 0 console/page errors ([state page](./state/release-walk-at-tip-2026-12-16.md)). **Live preview (2026-12-16):** on `https://askkim.github.io/A3-5/`, bundle `assets/index-C_QVaAx8.js`, build commit `982ac448`, built `2026-12-16T17:33:03Z`: MESSY-4 and MESSY-6 passed at 390×844 and 1280×900 — timed row `Bred - Firestorm x Ember Cross` saved `2026-12-22` with six chores and ledger `Bred Dec 22, 2026 · Due Jan 22, 2027`, Hub `293 animals · 6 breedings` / `1 species · 25 chores`, Tasks six Ember Cross chores; review read `The date window left out no entries. 1 entry has a date that could not be read. It was left out.`; 0 console/page errors ([live state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/messy-fixes-live-preview-2026-12-16.md)). |
| ↳ 5 | | **Pointer (2026-12-16):** newest named proof base for this row is `4601742cf` ([release-walk state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/release-walk-at-tip-2026-12-15.md)); later calendar landings `2947cb347`, `42b29e2ca` and `e0716be9c` touched the import flow, and `091aee692` fixed MESSY-3 ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/messy-3-calendar-entries-2026-12-16.md)). The messy-data walk on `b4c1ef55` (findings (MESSY_DATA_2026-12-16.md) — retired 2026-12-18; fixed in `93e65e2e6`; see docs/agent/state/findings-retirement-landed-2026-12-18.md) recorded MESSY-4 and MESSY-6; **MESSY-4 is fixed in `7a9b9cde9`, MESSY-6 in `93e65e2e6` (landed `6cd288c4e`), MESSY-1 in `93e65e2e6` (landed `6cd288c4e`), MESSY-2 in `68b4e1574` and MESSY-3 in `091aee692`**. **MESSY-5 is the one still open**; it waits on Bea's choice of wording, with the options in `MESSY-5-WORDING-OPTIONS_2026-12-16.md` — retired 2026-12-18; see docs/agent/state/findings-retirement-landed-2026-12-18.md. **Follow-up (2026-12-16, fresh `origin/main` `7f36db353`):** MESSY-5 is fixed in `8d7e279a4` (landed `8adb18b61`) by Bea's Option A: the row is kept as `Unknown` and one warning sentence shows on review and in the toast, receipt unchanged (`In "number-as-word.csv", 1 sex value could not be read and was saved as Unknown.`); walked on the live site build `8adb18b6` (`assets/index-Bs57v6Jn.js`, 379,436 B, built `2026-12-16T17:55:11Z`) at 390×844 and 1280×900 with the exact wording and 0 page errors ([live state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/messy-5-live-preview-2026-12-16.md)). Verdict unchanged. |
| 6 | A deleted animal comes back Active with its identity and links: name, ear tag, sex, breed, date of birth, registration number (if one was entered), breeding history, open chores, and kit and parent links. Weight, weight entries, care logs, notes, cage, owner and breeder stay cleared. | **Current proof — walked at 390×844 and 1280×900 on fresh `origin/main` `bf15e7007` (keeper build `assets/index-DA8IEPeh.js`, 378,394 B) in a three-animal Rabbit workspace** (findings (DELETE_RESTORE_WHOLE_2026-12-16.md) — retired 2026-12-18; see docs/agent/state/messy-5-live-preview-2026-12-16.md; [screenshots folder](../screenshots/delete-restore-whole-2026-12-16/); [fresh-eyes page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/delete-restore-fresh-eyes-2026-12-16.md)): Willow Whole (`WW-1`) was deleted and restored. Before delete Willow had `Willow Whole` / `WW-1` / `Doe` / `New Zealand Red` / `Mar 15, 2024`, owner `Whole Record Walk`, a `7.8 lbs` weight with one `Routine weigh-in` weight entry, two care log rows (`Weight Check` and `Wellness check`), notes `Friendly doe. Prefers willow leaves; check nest box each morning.`, one breeding record (`Willow Whole × Alder Sire`, `Bred`), six open chores and one recorded kit (`Birch Kit`, `BK-1`). The archived-profile banner read `This animal is archived. Restore to Active Herd moves it back to the Active herd. A deleted animal comes back without its cleared details.`; the profile was `WW-1 · Rabbit · Archived · Archived (Pedigree Retained)`, `Unweighed`, `Weights & Care Journal (0 entries)`. After `Restore to Active Herd` the toast read `Moved 1 animal back to Active herd. Details cleared by a delete stay cleared.` The restored profile read `WW-1 · Rabbit · Active`, `Willow Whole`, `Doe · New Zealand Red · DOB Mar 15, 2024` (registration number was empty before and after because none was entered), `Breeder: Not recorded · Owner: Not recorded`; it kept the breeding history `Willow Whole × Alder Sire` / `Bred` / `Whole-record pairing note.` in the ledger, the six open chores (`Tasks — Rabbit` · `6 open · 0 done.`), the kit link `Recorded Kits (1): Birch Kit (BK-1)`, and Birch's profile read `Sire (Buck) Alder Sire (AS-1)` / `Dam (Doe) Willow Whole (WW-1)`. Weight, weight entries, care logs, notes, owner and breeder stayed cleared: `Unweighed`, `Weights & Care Journal (0 entries)`, no `Notes:` line, `Owner: Not recorded`, `Breeder: Not recorded`; the cage was empty before the walk so its clearing was not exercised. (Fresh-eyes check dated 2026-12-16: the keeper build hides the `Cage / Pen Location` field, so cage clearing cannot be exercised in this build at all; stored `cage_location` was empty before and after.) Herd after restore read `Active (3)` · `Archived (0)` · `Bucks (1)` · `Does (2)` · `Viewing 1–3 of 3`. Screenshots: [390 restored profile](../screenshots/delete-restore-whole-2026-12-16/390-restored-profile.png), [1280 restored profile](../screenshots/delete-restore-whole-2026-12-16/1280-restored-profile.png), [390 restored herd](../screenshots/delete-restore-whole-2026-12-16/390-restored-herd.png), [1280 restored herd](../screenshots/delete-restore-whole-2026-12-16/1280-restored-herd.png), [390 restored tasks](../screenshots/delete-restore-whole-2026-12-16/390-restored-tasks.png), [1280 restored tasks](../screenshots/delete-restore-whole-2026-12-16/1280-restored-tasks.png), [390 restored breeding](../screenshots/delete-restore-whole-2026-12-16/390-restored-breeding.png), [1280 restored breeding](../screenshots/delete-restore-whole-2026-12-16/1280-restored-breeding.png), [390 Birch after restore](../screenshots/delete-restore-whole-2026-12-16/390-birch-after-restore.png), [1280 Birch after restore](../screenshots/delete-restore-whole-2026-12-16/1280-birch-after-restore.png), [390 archived profile](../screenshots/delete-restore-whole-2026-12-16/390-archived-profile.png), [1280 archived profile](../screenshots/delete-restore-whole-2026-12-16/1280-archived-profile.png). **Older release-walk proof, kept as history:** Release walk step 4 on `e09c6fa82`, PASS at both widths: `Cedar is gone for good…`, counts `Active (5)` / `Archived (1)`, then `Restored 1 animal back to Active herd.` and `Active (6)`. **Rerun at the current tip, PASS:** release walk step 4 on fresh main `4601742cf` (keeper build `assets/index-CbfIbzpW.js`, 379,522 B) at 390×844 and 1280×900 — toast `Cedar is gone for good. With it: none. Kits keep a marker. Backups: Hub → System Backup.`; counts `Active (5)`, `Archived (1)`; Archived list `Cedar` / `CED-4` / `· Archived`, `Archived (1)`, `Viewing 1–1 of 1`; `Restore to Active Herd` toast `Restored 1 animal back to Active herd.`; back in Herd with Active selected: `Active (6)`, `Archived (0)`, `Bucks (2)`, `Does (4)`, `Viewing 1–6 of 6`; 0 console/page errors ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/release-walk-at-tip-2026-12-15.md)). **Walked again at the current tip, PASS with changed wording:** release walk path 4 on fresh main `ddfc3b6f7` (keeper build `assets/index-BUTE0TMs.js`, 378,366 B) at 390×844 and 1280×900 — delete toast `Cedar moved to Archived. Restore to Active Herd brings it back without its cleared details. Cleared with it: 1 weight. Linked to it: none. Kits keep a marker. Backups: Hub → System Backup.`; modal notice `Cedar moved to Archived. Cleared with it: 1 weight. Still linked to its marker: none. Restore to Active Herd brings the row back, but cleared details stay cleared. Backups: Hub → System Backup.`; counts `Active (4)`, `Archived (1)`, `Bucks (1)`, `Does (3)`; Archived list `Cedar` / `CED-4` / `· Archived`, `Buck · New Zealand Red · Archived`, `Viewing 1–1 of 1`; `Restore to Active Herd` toast `Moved 1 animal back to Active herd. Details cleared by a delete stay cleared.`; profile `CED-4 · Rabbit · Active`, Weight `Unweighed`, `Weights & Care Journal (0 entries)`; back in Herd with Active selected: `Active (5)`, `Archived (0)`, `Bucks (2)`, `Does (3)`, `Viewing 1–5 of 5`; 0 console/page errors. **Differs from older walks:** the older `Cedar is gone for good. With it: none...` and `Restored 1 animal back to Active herd.` wording is no longer shown; the current build says the animal moved to Archived and returns with cleared details still cleared, so Cedar comes back Active but `Unweighed` (its 1 weight was cleared) ([state page](./state/release-walk-at-tip-2026-12-16.md)). |
| 7 | A backup goes out and comes back into an empty workspace. | Release walk step 5 on `e09c6fa82`, PASS at both widths: `Saved pedigree-archive-2026-12-14-221840.zip (6 animals · 0 photo files · 4.7 KB).`; a second, empty workspace read `Animals 6 (6 active / 0 arch)` and then `Restored archive "backup-export.zip".` Newer supplementary proof: the BCS schema proof on `3ec5f52e9` took a full JSON backup into a clean workspace and found `careLogs` and `animals` identical; state-page commit `92d40d360`, landed `3c367f33b` ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/bcs-schema-upgrade-2026-12-15.md)). **Rerun at the current tip, PASS:** release walk step 5 on fresh main `4601742cf` (keeper build `assets/index-CbfIbzpW.js`, 379,522 B) at 390×844 and 1280×900 — export 390 `pedigree-archive-2026-12-16-013510.zip`, 4,911 B; 1280 `pedigree-archive-2026-12-16-013543.zip`, 4,897 B; toast `Saved pedigree-archive-2026-12-16-013510.zip to your browser's Downloads folder (6 animals · 0 photo files · 4.8 KB).`; second empty workspace `Second Walk` landed on `/import-export/` from `Finish and open Import` with `Workspace ready. Choose a file or platform to import your records.`; inspector `Pre-Restore Inspector: release-archive-390.zip`, `Animals 6 (6 active / 0 arch)`, `Breedings / Chores 1 / 6`, `Replace Impact Summary: Current workspace (0 animals) → Incoming (6 animals, net +6)`; clicked `Confirm & Replace App Data`; screen showed `Restored archive "release-archive-390.zip".` and `Restored 6 animals & 0 photos from ZIP backup.`; hub `All Records 6 animals · 1 breeding`, `1 species · 6 chores`; Herd `Active (6)`, `Viewing 1–6 of 6`; 0 console/page errors in both contexts ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/release-walk-at-tip-2026-12-15.md)). **Walked again at the current tip:** release walk path 5 on fresh main `ddfc3b6f7` (keeper build `assets/index-BUTE0TMs.js`, 378,366 B) at 390×844 and 1280×900, PASS — export 390 `pedigree-archive-2026-12-16-160030.zip`, 4,807 B; 1280 `pedigree-archive-2026-12-16-160309.zip`, 4,795 B; toast `Saved pedigree-archive-2026-12-16-160030.zip to your browser's Downloads folder (5 animals · 0 photo files · 4.7 KB).` (1280 repeats with its filename); second empty workspace `Second Walk` landed on `/import-export/`; inspector `Pre-Restore Inspector: release-archive-390.zip`, `Animals` `5 (5 active / 0 arch)`, `Breedings / Chores` `1 / 6`, `Shows` `No shows`, `Integrity Checks` `0 dup · 0 sex · 0 health`, `Species Breakdown in Archive` `Rabbit: 5 animals, 0 photos (0 B)`, `Replace Impact Summary` `Current workspace (0 animals: 0 active, 0 archived) → Incoming (5 animals: 5 active, 0 archived, net +5).`; clicked `Confirm & Replace App Data`; screen showed `Restored archive "release-archive-390.zip".` (1280 `release-archive-1280.zip`) and `Restored 5 animals (5 active, 0 archived) & 0 photos from ZIP backup.`; hub `All Records` `5 animals · 1 breeding`, `1 species · 6 chores`; Herd `Active (5)`, `Archived (0)`, `Bucks (2)`, `Does (3)`, `Viewing 1–5 of 5`; 0 console/page errors in both contexts ([state page](./state/release-walk-at-tip-2026-12-16.md)). |
| 8 | A keeper is not silently overwritten when the main database is gone. | Browser run from base `7e8735e6a`: database deleted, marker and vault kept, the dialog read `(5 prior records)`, and `Restore Latest OPFS Backup (5 animals)` brought all five back with names and ear tags — `Restored 5 animals & 0 photos from OPFS Vault.` (`STORAGE_CLEARED_DIALOG.md` — retired 2026-12-18; carried by owner register row device-real-device-smoke). Later the count was fixed to read only a real backup (`1be8715ff`, landed `a9380b8df`; [state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/fix-restore-prompt-stale-count.md)): `WipedStorageRecoveryModal.tsx:118` computes `priorAnimalCount` from the latest/rolling backup and `:280` renders it. **Rerun at the current tip, PASS:** release walk row 8 on fresh main `4601742cf` (keeper build `assets/index-CbfIbzpW.js`, 379,522 B) at 390×844 and 1280×900 — fresh workspace `Walk Herd` imported 5 animals from `willow-lane-rabbits.csv`; `Save Snapshot Now` toast `Saved backup snapshot (5 animals, 0 photos · 2.2 KB).`; cleared IndexedDB and removed OPFS `/db` while keeping the marker and OPFS `/backups`; card heading `Browser Storage Cleared — Restore Your Herd?`, body `The primary local database appears empty, but evidence of prior use was detected for Walk Herd (5 prior records). Sample herds were paused so nothing is overwritten.`, box `Latest Local Backup Available` / `Manual Backup · ... · 5 animals · 0 photos · 2.2 KB`; button `Restore Latest Local Backup (5 animals)` (current wording; old proof said `Restore Latest OPFS Backup`) → dialog closed, toast `Restored from a local snapshot` and `Restored 5 animals & 0 photos from local backup.`, Herd `Active (5)`, `Archived (0)`, `Bucks (2)`, `Does (3)`, `Viewing 1–5 of 5`. **Post-count-fix look:** marker forced to `animalCount: 20000` with the real 5-animal vault kept still read `Walk Herd (5 prior records)` and never `20000`. **Marker-only stale-count look:** marker `20000` with `/backups`, `/cold`, `/db` and IndexedDB removed showed `Could Not Find Your Herd` / `No herd records or backup were found in this browser. Upload an exported backup file, or choose how to start below.` with no `Browser Storage Cleared`, no `prior use`, no workspace name, no `20000` and no prior-records count; buttons `Upload Backup File (.JSON / .ZIP / .SQLITE)`, `Start Over with an Empty App`, `Reload Sample Data` (marker-only fix `693e09841` already on main); 0 console/page errors ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/release-walk-at-tip-2026-12-15.md)). **Walked again at the current tip:** release walk path 6 on fresh main `ddfc3b6f7` (keeper build `assets/index-BUTE0TMs.js`, 378,366 B) at 390×844 and 1280×900, PASS — fresh workspace `Walk Herd` imported 5 animals from `willow-lane-rabbits.csv`; `Save Snapshot Now` toast `Saved backup snapshot (5 animals, 0 photos · 2.2 KB).`; OPFS before clear had `/db/pedigree_master.sqlite`, `/backups/vault-index.json`, monthly vault and manual vault; cleared IndexedDB via CDP and removed OPFS `/db` while keeping marker `{"workspaceName":"Walk Herd","animalCount":5,...}` and `/backups`; reloaded `/` and card read `Browser Storage Cleared — Restore Your Herd?`, body `The primary local database appears empty, but evidence of prior use was detected for Walk Herd (5 prior records). Sample herds were paused so nothing is overwritten.`, box `Latest Local Backup Available` / `Manual Backup · 12/16/2026, 4:04:04 PM · 5 animals · 0 photos · 2.2 KB` (1280 `4:04:55 PM`), button `Restore Latest Local Backup (5 animals)`; clicked it: toast `Restored from a local snapshot` and `Restored 5 animals (5 active, 0 archived) & 0 photos from local backup.`, Herd `Active (5)`, `Archived (0)`, `Bucks (2)`, `Does (3)`, `Viewing 1–5 of 5`; 0 console/page errors ([state page](./state/release-walk-at-tip-2026-12-16.md)). |
| 9 | Two tabs no longer lose the same animal in silence. | A second save on a field typed in both tabs writes nothing and says so; the whole-record one-click save is compared too (`993e02db6`, ancestor of the tip, +146 B in the entry chunk). Also walked in two real browser tabs at 390 × 844 on keeper build `2d06dfbb1` (2026-12-15): the weight conflict kept the typed `6.50` and said `This animal changed in another tab.` / `Changed here too: Weight.`, and the care-log notes and photo paths kept their values with `Another tab changed the data.` (the photo guard `62380b558` is on the tip; [state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/two-tab-real-windows-2026-12-15.md)). The Node checks are in `twoTabsSameAnimal.test.ts`, `twoTabsPhotos.test.tsx` and `twoTabsLeftovers.test.tsx`; [`findings/TWO_TABS.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/TWO_TABS.md) records that `ac21514e9` guarded the care-log, Bench, archive and cage writes, with four checks in `src/hooks/__tests__/twoTabsLeftovers.test.tsx`. |
| 10 | The whole release walk passes. | Seven keeper paths, PASS at 390×844 and 1280×900 on `e09c6fa82` ([`audits/RELEASE_WALK_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/RELEASE_WALK_2026-12-14.md)). No full seven-path walk exists on `b8559e5a2`; on 2026-12-15 the V3 bar reproof re-proved CSV in/out and Breeding Calendar read-back on `3ec5f52e9` (proof commit `a494ca57a`, landed `e8427cc85`; [state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/v3-bar-reproof-2026-12-15.md)). An earlier full walk passed at both widths on `4601742cf` (keeper build `assets/index-CbfIbzpW.js`, 379,522 B), 0 console/page errors, with fresh delete/restore row 6, OPFS restore row 8 and C11 measurements ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/release-walk-at-tip-2026-12-15.md)). **Newest full walk:** all seven keeper paths, PASS at 390×844 and 1280×900 on fresh main `ddfc3b6f7` (keeper build `assets/index-BUTE0TMs.js`, 378,366 B, 2,562 B left under the 372 KiB ceiling), 0 console/page errors — CSV import (5 animals, 6 parent links, 5 weights, pens in exported CSV), CSV export (1,408 B, 41 columns, 5 rows) and clean re-import, breeding logged and read back in December 2026 and January 2027 month grid, delete/restore (current wording `Cedar moved to Archived...`; restored Active with weight cleared `Unweighed`), ZIP backup out and back into empty `Second Walk`, storage-cleared restore card (`5 prior records`, `Restore Latest Local Backup (5 animals)`), and two-tab weight conflict (`This animal changed in another tab.` / `Changed here too: Weight.`, typed `6.50` kept, reload gives `5.25` / `5 lb 4 oz`) ([state page](./state/release-walk-at-tip-2026-12-16.md)). |
| 11 | The keeper build is inside every size ceiling at the measured tip. | Newest reading (2026-12-16): fresh `origin/main` `6da6b5985` (keeper direction, base `/`, built `2026-12-16T19:33:24.675Z`) measured entry `index-ymHARH9j.js` **378,394 B** = 369.53 KiB against 372 KiB (380,928 B) — **2,534 bytes left** (about 2.5 KiB) ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/messy-1-4-6-fresh-eyes-2026-12-16.md)); that page did not record new chunk counts. Older reading: `npm run build` at fresh `origin/main` `d2f73f963` (base `/`, keeper direction, 2026-12-16) measured entry `index-BuXpJ-qX.js` **378,394 B** = 369.53 KiB against 372 KiB (380,928 B) — **2,534 bytes left** (about 2.5 KiB) ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/messy-1-6-followup-2026-12-16.md)); that page did not record new chunk counts. Older reading: `npm run build`, `npm run verify:chunks` at fresh `origin/main` `7ff1c8c49`: entry chunk `index-D5HdPG7y.js` **378,366 B** = 369.50 KiB — **2,562 bytes left**; boot 25 chunks / 1,212 KiB against 29 / 1,213; precache 128 entries / 4,395 KiB against 132 / 4,488; 108 chunks against 112; 630 static edges against 641; `verify:chunks` PASS, warning names 28 hidden modules; `verify:bundle-budget` also PASS both directions. Old reading at `4601742cf` was `index-CbfIbzpW.js` 379,522 B, 1,406 B left, 25 / 1,212, 128 entries / 4,381 KiB, 107 chunks and 629 edges; older reading at `b8559e5a2` was `index-C87Itivv.js` 379,522 B, 1,406 B left, 25 / 1,212, 129 entries / 4,389 KiB, 108 chunks and 629 edges; older reading on `d1533fa3a` was 376,545 B, 4,383 B left, 25 / 1,202, 127 / 4,359, 107 chunks and 616 edges. |
| ↳ 11 | | **Pointer (2026-12-16):** newest named proof base `4601742cf` is on `main`. Later source landings changed build and chunk inputs: `2947cb347`, `42b29e2ca`, `e0716be9c`, `091aee692`, `4f6ff68a7`, `68b4e1574`, `09369cbbe`, `c0243aa70`, `aa16f449d`, `0fb77bcf3`, `d2107dbe9`, `dc5d8197e`, `7bda9070d`, `cc882c356`; the calendar-window state page measured keeper 107 chunks, 629 edges, 128 precache entries / 4,390 KiB, boot 25 / 1,212 KiB, and the slow-save proof records entry 379,017 B after the lazy split. No fresh build was run in this audit. **Pointer (2026-12-16, tip refresh):** newest measured readings are in row 11: at `6da6b5985` (built `2026-12-16T19:33:24.675Z`) entry `index-ymHARH9j.js` is **378,394 B** with **2,534 bytes left**; `d2f73f963` (`index-BuXpJ-qX.js`, 378,394 B) and `7ff1c8c49` (`index-D5HdPG7y.js`, 378,366 B, **2,562 bytes left**) remain as history; budget ceilings are unchanged. |

### 2. What is open

The sweep at [`audits/AUDIT_SWEEP_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/AUDIT_SWEEP_2026-12-14.md) judged every open row on
`1762f1b55`. Rows open when this page was written have closed since and are listed once here with
their proof and left out of the table; the Four fields row closed on `3c78e346c` and its remaining
owner questions are split below. Two stale rows are closed in the floor register: C2 and C7.
Follow-ups added since are in the table. An earlier pass closed C20, C8 and C9 and added the
Offline bar words owner row. On 2026-12-15 the night pass closed C1, C4, C5, C10 and the two-tab
leftovers, the morning pass closed C15 and C19, and a later pass closed C17, C18 and C21; every
close names its commit and date. **8 open rows** remain in the table: four owner rows (Import show
fields, For-sale control, Six generations, Offline bar words), three stated limits or proposals
(Memory reductions, Durability limit, Store limit), and V4 barrel gaps (V4 architecture work).
None of the eight is an open code defect; they wait on a word from Kim, are stated limits or
proposals, or are V4 architecture work.

**Closed since this page was written, checked on `23380296f`:**

- **C3, the herd age-chip row** — fixed by `0f209f9a5` (ancestor) as labelled chips, then
  superseded by `adc939376` (ancestor): the chip row is now three compact selects —
  `herd-status-select`, `herd-sex-select` (`All`, `Bucks (N)`, `Does (N)`) and `herd-age-select`
  (`Kits (N)`, `Juniors (N)`, `Adults (N)`) at `src/components/HerdScreen.tsx:1340,1355,1368`;
  measured at 390 and 1280 px on `dab4ad789` ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/audit-tail-2026-12-15.md); earlier
  chip record [herd-age-filter-exclusive](https://github.com/AskKim/buffy/blob/main/agent/archive/state/herd-age-filter-exclusive-2026-12-15.md)).
- **C13, the backup banner's directions** — fixed by `25880e461` (ancestor): it now names
  `Complete Archive (.ZIP)` and, away from the hub, `Import / Export Hub → Complete Archive (.ZIP)`
  (`src/domain/backupStatus.ts:404-405`), checked by `src/domain/__tests__/backupStatus.test.ts`
  ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/fix-backup-directions-2026-12-14.md)).
- **C14, `Developer` under Quick Launchers** — proved in a browser at 390 and 1280 px in
  [`audits/RELEASE_WALK_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/RELEASE_WALK_2026-12-14.md) step 7 (tip `e09c6fa82`, landed
  `1beac618c`): Settings → Developer → Open All Sections → Enable Manual Offline Mode. Newest
  measurement on keeper build `dab4ad789`: the `Developer` button
  (`SettingsOverviewPanel.tsx:225-235`, `onClick` `onOpenDevelopment` at `:228`; module active at
  `moduleHiderIds.ts:172`) opens the Development console and leaves the URL at `/settings/` at both
  widths; no code changed ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/audit-tail-2026-12-15.md)).
- **Three screens, the owner register row** — `decision-three-open-screens-without-a-page` is deleted
  from `src/domain/humanAttentionRegister.ts`; the work landed in `05e4a3b15` and `cc1c9ad12` (both
  ancestors).
- **Restore refusal** — fixed by `25880e461` (ancestor): `describeUnreadableBackup` now names a newer
  version, an older version, a wrong file, a damaged archive and a vault envelope
  (`src/components/hub/backupSentences.ts:87-108`), proved by
  `src/components/__tests__/importRestorePlainSentences.test.tsx`.
- **Breed spelling** — ruled on 2026-12-14 in `docs/decisions/decisions.json`
  (`2026-12-14-breed-alias-warns-on-the-form-first`, landed `e427e6403`): Option C, the Add form
  warns when a typed breed is a variety of a breed already in the herd; an alias table comes later.
  The warning itself landed later at `f7751df3f` (see **Breed warning** below).
- **Floor register hygiene** — C2 records `c79eb9eda` and `0f209f9a5` as its earlier proof (the UI
  is now compact selects, `adc939376`, recorded below); C7 was a misread and is closed without a
  fix, since the `+21d` / `+42d` / `+56d` / `Custom` controls are the labelled
  `Litter Weight-Gain Milestones` card
  (`src/components/breeding/LitterOutcomeModal.tsx:543-578`), not under the date field (`:229-330`).

**Closed since that check, checked on `origin/main` `8db4012eb`:**

- **C11, the pedigree tree at phone width** — fixed by `c1f361c95` (below 1024 px the tree opens at
  `100%` instead of fitting; tablet follow-up `533a4e076`; landed `79b4fff7c`) and `f425e7e26` (at
  phone width the tree is the first block and the controls follow it; 640 px line `40cda0e88`): at
  390 × 844 the chart card starts at 184 px and the tree viewport at 422 px, and the opening zoom is
  `100%` instead of `35%` ([fit state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/fix-pedigree-phone-fit-2026-12-14.md),
  [order state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/fix-pedigree-order-2026-12-14.md)). **Measured again at tip `4601742cf`**
  (keeper build `assets/index-CbfIbzpW.js`, 379,522 B; Rabbit sample; subject `Cinnamon Hollow
  Ember (NZR-104) — Doe`; zoom `100%`; toast dismissed): `29fc6d91c` put the controls before the
  chart on phone and added 3–8 generation chips, so the old phone reading is stale. At 390 × 844
  the Species bar is 76–116, controls 136–492, chart card 508–1361 (toolbar 509–700, zoom hint
  746–809, tree viewport 887–1360; no offspring strip rendered for this subject); old reading was
  Species bar 76–164, chart card 184–896, toolbar 185–376, hint 376–422, viewport 422–895, controls
  912–1219, offspring strip 1235–1295. At 1280 × 900 the Species bar is 76–136, controls 156–348,
  chart card 364–1097, toolbar 365–416, hint 445–475, viewport 502–1096; old reading was controls
  156–304, chart card 320–997, viewport 401–995. Opening zoom stays `100%` at both widths
  ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/release-walk-at-tip-2026-12-15.md)).
- **Breed warning** — fixed by `f7751df3f` (a direct commit, not a merge): the Add form shows
  `Did you mean New Zealand? Saving keeps New Zealand Red as typed.` under the Breed box
  (`src/components/animalEditor/AnimalEditorSpeciesFields.tsx:99`; `suggestHerdBreedForTypedVariety`
  in `src/domain/breedSpelling.ts:51`), checked by
  `src/components/__tests__/animalEditorBreedDefault.render.test.tsx` and
  `src/domain/__tests__/breedSpelling.test.ts`; Save still stores the typed breed.
- **Herd-chips decision** — the amended row in `docs/decisions/decisions.json`, landed at
  `e0ef595a8` (ancestor of the tip), records that `0f209f9a5` grouped chips under `Sex`, `Age` and
  `Flags` and that they still narrow. That UI description is now stale: `adc939376` replaced the
  chip row with compact selects (`HerdScreen.tsx:1340,1355,1368`; measured in
  [audit-tail](https://github.com/AskKim/buffy/blob/main/agent/archive/state/audit-tail-2026-12-15.md)). The old row
  `2026-12-14-herd-chips-are-filters-not-a-breakdown` is superseded by
  `2026-12-15-herd-compact-selects-replace-chips`, which records that the compact selects replaced
  the herd chips and that screen is gone.

**Closed since that check; proofs updated to the 2026-12-15 landings:**

- **C20, the Bench body-condition control — closed 2026-12-15** — superseded the old `5976bf302`
  1–5 quick-buttons fix: `a625acb27` put Bench and the animal record on one 1–9 scale
  (`1–9 scale: 1 = thin, 5 = ideal, 9 = obese`; presets `1`–`9`; `Custom (1–9):` at
  `BenchScreen.tsx:1039,1042,1071` and `BENCH_BCS_PRESETS` at `src/domain/bench.ts:45`), and
  `09ee0df91` labels old untagged 1–5 scores on their own `/5` scale. Newest measured proof: keeper
  build `dab4ad789`, both widths, nine presets and old `/5` rows
  ([audit-tail state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/audit-tail-2026-12-15.md)). Freshest old-scores/schema proof: a
  real schema-v17 workspace upgraded in place to v18 on `3ec5f52e9`, every old row kept its value
  and now reads on `/5`, and a new `7/9` survived backup → clean workspace; state-page commit
  `92d40d360`, landed `3c367f33b` ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/bcs-schema-upgrade-2026-12-15.md)).
- **C8, weight and inbreeding cut by the bottom bar — closed 2026-12-15** — the earlier
  "not reproduced on `5976bf302`" note is superseded: fixed by `af8029573` and `2ef67af49`
  (ancestors of the tip). On the merged tree at 390 × 844 the identity sits at 345–437 and all core
  facts run 445–625 — Weight and Wright COI start at 445, the inbreeding line ends at 625 — 163 px
  above the phone bottom bar at 788; all four facts stay in one row on desktop
  ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/first-screen-crowding-2026-12-15.md)).
- **C9, the wool panel on a New Zealand Red — not reachable on the keeper build** — the
  2026-12-12 decision `2026-12-12-wool-panel-stays-global-until-its-own-module` is superseded by
  `2026-12-15-wool-panel-moves-into-wool-module`; its premise that no wool module exists is stale,
  since `wool` is now a hidden module (`src/app/moduleHiderIds.ts:206`), and the panel is wrapped
  in `ModuleOwned moduleId="wool"` at `src/components/herd/AnimalProfileView.tsx:1375`. Measured
  on the keeper build at 390 and 1280 px: no wool panel on the New Zealand Red page
  ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/audit-tail-2026-12-15.md)). If wool is ever unhidden, the missing
  breed/species gate still needs fixing.

**Closed on 2026-12-15, checked on `origin/main` `bafa7ada0`:**

- **C1, the first herd row under the phone bottom bar — closed 2026-12-15** — fixed by
  `a081c803f`, then tightened by `ae70a828d` and `2ef67af49` (all ancestors of the tip). Newest
  measured on the merged tree at 390 × 844: the first animal row runs 398–507 against the bottom
  bar at 788, **281 px of clear space**; the list now sits above the sort and herd-view row on
  phones ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/first-screen-crowding-2026-12-15.md)). Earlier 2026-12-14
  measurements (`a081c803f`: row 660–772, 16 px gap) are superseded.
- **C4, `Add Rabbit` beside `Register First Rabbit` on an empty herd — closed 2026-12-15** — fixed by
  `689b7bbd1`, landed in merge `020c15f5e` (ancestors of the tip): the empty herd has one add door,
  the card's `Register First Rabbit`, and no duplicate toolbar `Add Rabbit`; the empty `Archived`
  view keeps its toolbar button. Freshest walk at 390 × 844 and 1280 × 900 on fresh `af221978c`
  confirmed one reachable door and no `Add Rabbit`
  ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/first-animal-doors-2026-12-15.md); earlier
  [row-fix-d](https://github.com/AskKim/buffy/blob/main/agent/archive/state/row-fix-d-2026-12-14.md)).
- **C5, the dashboard `Register First Rabbit` opened an empty herd with no form — closed 2026-12-15** — fixed by
  `d1378667a`, landed in merge `5058efa40` (ancestors of the tip): the dashboard button writes the
  one-shot first-animal ask before it opens the herd, so the add form opens on arrival. Freshest
  walk at both widths pressed the dashboard door and opened `Add Rabbit Record`
  ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/first-animal-doors-2026-12-15.md); earlier
  [row-fix-e](https://github.com/AskKim/buffy/blob/main/agent/archive/state/row-fix-e-2026-12-14.md)).
- **C10, the show-leg control wording — closed 2026-12-15** — the old checkbox fixed by
  `f34b8d58e` was replaced by a 44 px button `Earned Official Show Leg (+1 leg)` at `14598d3bf`
  (ancestor), now with the note `Saves the leg now as its own entry. Save Entry saves the form;
  leaving this alone adds no leg.` added at `a0dc65e73` (ancestor). Current code
  `src/components/herd/HerdCareJournal.tsx:307-337`. `d8a029a28` hides the control when Shows is
  off; `shows` is hidden on main, so the button is not rendered in the keeper build until Shows is
  on (walked on the audit build with module overrides;
  [state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/unexplained-controls-2026-12-15.md)).
- **Two-tab leftovers — closed 2026-12-15** — fixed by `ac21514e9` (ancestor of the tip) for the four paths it
  covers: a stale care-log, Bench, archive or cage save no longer builds its row from the old tab
  copy and reverts a field another tab saved, and the open tab says `Another tab changed the data.`
  ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/two-tab-2026-12-14.md); four tests in
  `src/hooks/__tests__/twoTabsLeftovers.test.tsx`). The separate `AnimalPhoto` rows are covered
  too: the two-tab photo guard landed on 2026-12-15 in `62380b558` (ancestor of the tip; three
  tests in `src/hooks/__tests__/twoTabsPhotos.test.tsx`,
  [state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/two-tab-photos-2026-12-14.md)), and two real tabs walked on `2d06dfbb1`
  show the caption, primary-cover and delete paths keep the other tab's change or say
  `Another tab changed the data.` ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/two-tab-real-windows-2026-12-15.md)). `findings/TWO_TABS.md`
  records that `ac21514e9` guarded the care-log, Bench, archive and cage writes; the four checks
  in `twoTabsLeftovers.test.tsx` are the current proof.
- **C15, `Select Livestock Herd` over Getting Started — closed 2026-12-15** — fixed by
  `293b5d681`, landed in merge `a7a5843b1` (ancestors of the tip): `ShellModals.tsx:109-112`
  computes the Getting Started state and closes the picker; pressing `Herd` or `r` during setup at
  390 and 1280 px gives 0 dialogs, and the picker opens after setup
  (`shellModals.render.test.tsx` › `keeps the species picker off the Getting Started screen
  (C15)`, 1/1). Newest proof
  [home-first-screen](https://github.com/AskKim/buffy/blob/main/agent/archive/state/home-first-screen-2026-12-15.md); earlier
  [row-fix-f](https://github.com/AskKim/buffy/blob/main/agent/archive/state/row-fix-f-2026-12-14.md).
- **C19, the Growth quick-selection presets and sex filter — closed 2026-12-15** — fixed first by
  `6d5207a49` (preset explanations) and latest by `a0dc65e73` (ancestor): the paragraph adds
  `All Sexes shows every animal; choose Buck or Doe to narrow the list.` and each preset and the
  sex select point at it (`src/components/GrowthAndSurvivalLab.tsx:651-681`). `growth` is hidden on
  main (`moduleHiderIds.ts:182`), so the screen is not in the keeper build; the walk used the
  audit build with module overrides
  ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/unexplained-controls-2026-12-15.md)).

**Closed on 2026-12-15, checked on `origin/main` `d1533fa3a`:**

- **C17, species cards before the marketing — closed 2026-12-15** — the earlier phone-only fix
  `ce1fa8fcc` is superseded by `0aaa0863d` (ancestor): `Your Livestock` now sits before the
  marketing hero/pre-alpha/stats/agenda at **both** widths. Measured on fresh main at 390 × 844:
  `Your Livestock` stays at y 449; at 1280 × 900 it moved y 1172 → 843, ahead of the hero; red-first
  render tests at both widths ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/home-first-screen-2026-12-15.md)).
- **C18, the backups paragraph on the Memo screen — closed 2026-12-15** — fixed by `b7f2de2c8`
  and `f81d5d8aa` (the long paragraph moved to the backup screen), then finished by `451587a24`
  (ancestor of the tip, checked by `git merge-base --is-ancestor 451587a24 origin/main`, exit 0):
  on fresh main the screen had the short aside `Notes are saved on this device. Keep your own
  backup copy: Open Backup Hub.`; it now sits below the memo editor with the door unchanged
  ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/device-words-and-memo-2026-12-15.md); earlier record
  [row-fix-i](https://github.com/AskKim/buffy/blob/main/agent/archive/state/row-fix-i-2026-12-15.md)).
- **C21, Bench, Growth and Memo in the desktop top bar — closed 2026-12-15** — fixed by `c29e01f9a`
  and tightened by `552e2bc1d` (ancestors): `Bench`, `Growth` and `Memo` only fit from 1280
  (`hidden xl:inline-block`, `PrimaryNav.tsx:48-49`); at 1280 the bar shows `All Species`,
  `Dashboard`, `Herd`, `Bench`, `Breeding`, `Pedigree`, `Memo` — `Growth` is absent because
  `moduleHiderIds.ts:182` hides it, `Reports` is hidden, and `Import / Export` was deliberately left
  with its Settings quick launcher and All Species door. Measured at 390 and 1280 on keeper build
  `dab4ad789`; `Bench` x628 and `Memo` x855 at 1280; mobile nav unchanged
  ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/audit-tail-2026-12-15.md); earlier
  [row-fix-h](https://github.com/AskKim/buffy/blob/main/agent/archive/state/row-fix-h-2026-12-14.md)).

**Closed since the sweep, checked on the tip:**

- **F10-6, the four print doors** — fixed by `27a21fc59` (ancestor). The doors now read
  `Share Web Page`, `Save Web Page`, `Save PDF` and `Print`
  (`src/components/print-preview/PreviewToolbar.tsx:169,193,213,292`),
  ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/fix-f10-6-doors-2026-12-14.md)).
- **C2, the herd filter row** — fixed by `c79eb9eda`, relabelled chip facets by `0f209f9a5`, then
  superseded by `adc939376`: compact selects for status, sex and age at
  `src/components/HerdScreen.tsx:1335-1379` (options carry the same counts; no count changed);
  measured at 390 and 1280 on keeper build `dab4ad789`
  ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/audit-tail-2026-12-15.md)).
- **The two-tab whole-record save** — closed at the store's save path (`993e02db6`).
- **The restore prompt's stale count** — the owner row was deleted from
  `src/domain/humanAttentionRegister.ts`, and the count now comes only from a real backup:
  `priorAnimalCount` at `src/components/WipedStorageRecoveryModal.tsx:118`, rendered at `:280`;
  fixed by `1be8715ff`, landed `a9380b8df`
  ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/fix-restore-prompt-stale-count.md)). The post-fix cleared-site card look is
  now verified in the release walk at tip `4601742cf`
  ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/release-walk-at-tip-2026-12-15.md)).
- **The Archived list that spoke as an empty herd** — fixed by `8fff1ebda` (ancestor) in
  `src/components/herd/HerdListCard.tsx:92,100-104`, which reads the chosen status and says
  `No rabbit has been archived yet...`; record
  [state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/fix-archived-empty-2026-12-14.md).
- **Four fields, the field audit row** — closed by `3c78e346c` (ancestor): the old
  `defect-animal-fields-with-no-screen` is deleted from the register; `ownerName` and `breederName`
  now show in the profile header (`src/components/herd/AnimalProfileView.tsx:600-602`) and
  `cullKind`/`forSale` were already shown via their helpers (`:585,604`); `purchaseCostCents` stays
  hidden with economics and is settled. The remaining owner questions are the two replacement rows
  below (findings page (ANIMAL_FIELDS_WITH_NO_SCREEN_2026-12-15.md) — retired 2026-12-18; carried by owner register row decision-import-show-fields).

**Still open, one line each.** "Cost" is what a keeper loses or must guess. "Blocks?" is this page's
judgement of the two must-works in `V3_TAG.md`, with the reason.

| Row | What it is | The cost to a keeper | Blocks the tag? |
| --- | --- | --- | --- |
| Import show fields | `importShowName` and `importShowAward` are stored by the schema, importer merge and backup restore, shown by no screen and written by no CSV/PDF export; a restored backup keeps both values invisible (`decision-import-show-fields`). | Two restored strings stay invisible; removing them would make an old backup drop them. | No — Kim's yes/no on remove or show; no stored data deleted. |
| For-sale control | `forSale` saves and reads back (`Listed For Sale` on the profile, chip/list helpers), but the only control to set it, `Mark Available For Sale`, is inside the hidden `pedigree-cards` module; a keeper cannot create that state (`decision-herd-for-sale-control-owner`). | A keeper sees a for-sale state they cannot set in the keeper build. | No — owner decision on where sale marking belongs; readback works. |
| Six generations | A blank write-in sheet prints at 49% portrait and 37% landscape at six generations. | Small, faint writing on paper. | No — the sheet prints. |
| Memory reductions | The reductions in [`state/MEMORY_MAP.md`](./state/MEMORY_MAP.md) are recommendations, not orders. | Nothing today; the heap readings are desktop readings. | No — they are proposals. |
| Durability limit | One path stops and says so when an image cannot be read (stated limit, not a defect). | A photo is refused, with a sentence. | No — it is a stated limit. |
| Store limit | The 23,501-row / 9.0 s / 392 MB reading is desktop only. | Nothing on a phone is promised by it. | No — a limit on a claim, not a defect. |
| V4 barrel gaps | Seven barrel gaps in the engine shape survey. | Nothing a keeper sees. | No — V4 architecture work. |
| Offline bar words | Owner row for wording: the desktop bar reads `Manual Offline — work saved here` while the phone bar reads `Manual Offline — network held, work saved here.`, because the phone sentence is `lg:hidden` at 1280. A keeper who uses both a phone and a desktop sees two different promises about the same state ([`audits/REGRESSION_WALK_DESKTOP_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/REGRESSION_WALK_DESKTOP_2026-12-14.md) step 5). | Two promises about one state. | No — the saved work is the same. |

**What is left, plainly.**

Eight rows remain open, and none is an open code defect. Four wait on Kim: Import show fields,
For-sale control, Six generations and Offline bar words. Three are stated limits or proposals:
Memory reductions, Durability limit and Store limit. One is V4 architecture work: V4 barrel gaps.
No open row blocks the tag.

**Money is settled.** Kim answered on 2026-12-15 14:08 CST: `Stud / Service Fee` is "a component of
the breeding itself, nothing to do with the litter". It sits on the Breeding screen and is hidden
with the economics module (`e72752fe8`), like the other money fields.

### 3. What is not proven

- **The Galaxy A16 short chain is done; the rest of the iPhone 15 checks are not in the repo.** On 2026-12-15
  Kim ran the short chain on the Galaxy A16 and reported it fully done: open the app, add a sire and a
  dam, log a breeding, read Bred and Due on the calendar, add kits with both parents, check a kit's
  pedigree, close and reopen the app, and confirm it all survived. *Kim's word.* Separately, a
  different set of checks ran on the iPhone 15 on 2026-12-15 after the overnight patch made it stable.
  Kim gave one detail at 12:44 CST on 2026-12-15: the most recent iPhone 15 crash was a failed
  automatic backup, and that is now fixed. The rest of those checks were handed to Bea, so their
  detail is Bea's record and is not in the repo yet. One fixed crash alone was not a proven data-loss
  pass on the iPhone 15; the data survival report below is the proof the page said was missing. The
  four Storage Stress pass boxes in `AskKim/buffy` `agent/PHONE_TEST_LIST.md` stay unticked, because
  the short chain did not run that list; build, state and time were not recorded. **The device bar in
  `V3_TAG.md` is therefore partly met at most: the A16 short chain shows the chain's records survived
  close and reopen on that phone, and Kim's word records that data written on the installed iPhone
  copy survives time, an update and a tab close, while the database failures and the rest of the
  iPhone 15 detail (Bea's record) are not in the repo. A desktop browser is not a phone.** Both
  2026-12-14 walks are desktop Chromium 159 on Linux.
- **iPhone 15 data survival, Kim's word (relayed by Bea in the desk box, 2026-12-16 17:06 CST).** Her
  test rabbits from the iPhone 15 walkthrough of 2026-12-15 were all still present and accounted for
  on 2026-12-16, after time passed, after an app update and after closing the tab. This is the iPhone
  data survival proof the page said was missing: data written on the installed iPhone copy survives
  time, an update and a tab close. It does not tick the four Storage Stress boxes and does not close
  the database failures.
- **On the phones, only the herd CSV has been through a full export → re-upload → read-back
  loop.** On 2026-12-15 12:44 CST Kim said the full round trip — export a file, re-upload it, read
  it back — has only been done with the herd CSV; no other export or backup file has been through
  that loop by her. She said plainly that she is not saying she will do it this cycle; it is a note,
  not a job or a commitment. The repo does hold desktop browser loops: herd CSV export → clean
  re-import on `3ec5f52e9` (`a494ca57a`, landed `e8427cc85`;
  [state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/v3-bar-reproof-2026-12-15.md)), the `.zip` archive in release walk step 5 on
  `e09c6fa82`, and a full JSON backup → clean workspace on `3ec5f52e9` with `animals` and `careLogs`
  identical (`92d40d360`, landed `3c367f33b`;
  [state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/bcs-schema-upgrade-2026-12-15.md)); no phone loop other than the herd CSV is
  proven. *Kim's word* for the phone note. No keeper-facing defect falls out; no open row is added.
- **The sample-data counts moved between the two walks; the gap is recorded and closed.** The
  release walk saw Rabbit 326 / Goat 325; the tag walk, one landing later, saw Rabbit 327 / Goat
  326 / Alpaca 358. Both walks' arithmetic is right (`653 = 327 + 326`; `1,011 = 327 + 326 + 358`),
  and [`state/fix-sample-count-gap.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/fix-sample-count-gap.md) records that the old
  `Explore more` door dropped Goat's sample photo (326 offered, 325 arrived; Alpaca 358 offered,
  356 arrived) and that the fix writes every sample row. Also from the walk: the old **`Explore more` press that loaded every empty species in one
  press with no chooser is fixed (2026-12-15)**. Both sample doors now ask first through one chooser
  (`Choose a species to load sample data`) and load only the picked species: `Load a sample herd` on
  an empty workspace, and `Explore more` on a card beside an already-loaded species (the fresh-main
  `Add Goat sample data` label from the interim one-species press was replaced by this fix). See
  [`state/explore-more-chooser-2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/explore-more-chooser-2026-12-15.md). The
  release walk captured no toast for a sample removal.
- **A full browser clear loses every browser-held copy; no recovery dialog appears.** Seen in the
  browser at base `7e8735e6a`: with every store cleared together, the marker goes too. Since
  2026-12-15 (`f7fe64a24`, ancestor) the app instead lands on Home/Getting Started on every screen
  after a clear, with one honest sentence that the device's records are gone and an exported backup
  kept outside the browser is needed, plus a `Been here before?` door; a real Chrome-on-Android
  clear was still not reproduced (seen on a Cricket Icon 5 screenshot)
  (`STORAGE_CLEARED_DIALOG.md` — retired 2026-12-18; carried by owner register row device-real-device-smoke).
- **The automatic vault backup is stale by design.** In the same run the monthly OPFS copy held
  **1 animal while the herd had 5**, because it ran right after the first save and does not run again
  for 30 days (`useIdleMaintenance.ts:106-118`). The rolling copy kept up, but it lives in the same
  browser storage as the database.
- **Two tabs were walked in two real windows on 2026-12-15, at 390 × 844, on keeper build
  `2d06dfbb1`** (`origin/main` `2d06dfbb19aa1978e083a46a27ad07e4e238cf73`, entry
  `index-BEpy-hFc.js`, 376,545 B). On one workspace, one animal and three photos: the weight edited
  in both tabs kept `6.50` and said `This animal changed in another tab.` / `Changed here too:
  Weight.`; two care-log journal notes (`Care Note A`, `Care Note B`) and two care-log weight
  entries both survived; a photo caption saved in one tab appeared in the other with `Another tab
  changed the data.` and the later save said the same to the first tab; the photo cover choice did
  the same; a delete in one tab while the other typed `Caption B edit` removed the photo in both,
  told the other tab `Another tab changed the data.`, and left `Animal Photos (2)`. No case silently
  overwrote or lost a value. **The photo caption, primary-cover and delete paths are covered on
  the landed tree:** the guard landed on 2026-12-15 in `62380b558` (ancestor of the tip; tests in
  `src/hooks/__tests__/twoTabsPhotos.test.tsx`). The care-log, Bench, archive and cage writes are
  fixed by `ac21514e9` and covered by `src/hooks/__tests__/twoTabsLeftovers.test.tsx`
  ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/two-tab-2026-12-14.md)). Proof:
  [state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/two-tab-real-windows-2026-12-15.md) and 12 screenshots under
  `docs/screenshots/two-tab-real-windows-2026-12-15/`. These are desktop cloud-browser tabs with a
  Windows user agent, not a real phone.
- **The phone, Safari and Firefox are not covered by either walk.** Every figure on this page is
  Chromium at two widths. Desktop Firefox 159.0 and WebKit 27.2 evidence is on
  [the desktop browsers state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/browser-engines-firefox-webkit-2026-12-16.md); those are
  desktop engines and do not close any phone row.
- **The size margin is 1,406 bytes (about 1.4 KiB).** `npm run build` and
  `npm run verify:chunks` at `origin/main` `b8559e5a267116b0a6e7e6e636eaca75c607f61d` measured entry
  `index-C87Itivv.js` at **379,522 bytes** against the 372 KiB ceiling (**380,928 bytes**), leaving
  **1,406 bytes** of room; `stat -c%s dist/assets/index-C87Itivv.js` printed `379522`. The room is
  not under 1 KiB, but it is small: the next keeper change must find its own room before it can
  land. The ceilings are 372 KiB (keeper) and 373 KiB (dev preview). Old reading on `d1533fa3a`
  was 376,545 bytes / 4,383 bytes of room.
  **Pointer (2026-12-16):** row 11's newer base `4601742cf` is on `main`, but later landings `2947cb347`, `42b29e2ca`, `e0716be9c`, `4f6ff68a7`, `68b4e1574`, `09369cbbe`, `d2107dbe9`, `dc5d8197e`, `7bda9070d` and `cc882c356` touched build inputs; no fresh build was run in this audit.
  **Pointer (2026-12-16, consistency check):** newer measured readings are in row 11 and PART 2:
  at `d2f73f963` entry `index-BuXpJ-qX.js` is **378,394 B** with **2,534 bytes left**; at
  `7ff1c8c49` entry `index-D5HdPG7y.js` is **378,366 B** with **2,562 bytes left**. The 1,406 B
  margin above is the older `b8559e5a2` / `4601742cf` reading.
  **Pointer (2026-12-16, tip refresh):** the newest measured reading in row 11 and PART 2 is at
  `6da6b5985` (built `2026-12-16T19:33:24.675Z`): entry `index-ymHARH9j.js` is **378,394 B** =
  369.53 KiB against the 372 KiB (380,928 B) keeper ceiling, with **2,534 bytes left**; the
  `d2f73f963` / `index-BuXpJ-qX.js` reading is also 378,394 B / 2,534 bytes left, and the
  `7ff1c8c49` / `index-D5HdPG7y.js` reading is 378,366 B / 2,562 bytes left.
- **Whether the month grid behind one tap meets "on the Breeding page" is a product call**, not a
  proven fact; the release walk records it as a note, not a break. `V3_TAG.md` records Kim's
  2026-12-14 line that the calendar bar is the month grid on the Breeding page; it does not mark
  that reading unconfirmed.
- **Not in the files:** whether a keeper expects a dated weight list; what a real Everbreed or Evans
  export carries in its weight column; whether the tax wording on the hidden economics screens is
  settled.
- **Not proven and not walked, on purpose:** the Evans and Everbreed importers, the hidden Calendar
  screen (module keep-off; the Breeding month grid in proof rows 5 and 10 is a different screen),
  and the eleven keep-off modules. They are outside the tag.
  **Pointer (2026-12-16):** the fresh count is eleven keep-off modules: `2782073b4` removed `evans-importer`; `docs/agent/state/MODULE_KEEP_OFF.md` has 11 rows and `V3_TAG.md` was corrected at `b928d77e3`. The line read "twelve" when written; corrected to eleven on 2026-12-16.

### 4. What only the owner can decide

- **The tag itself.** No agent creates or pushes a release tag, and no run may call the tag made.
- **The live deploy.** `AskKim/Pedigree` is the live repo; its `release` branch serves the site and
  agents have no write rights there. Nothing on this page touches it.
- **The device bar.** Whether to tag now, with the Galaxy A16 short chain done on 2026-12-15, Kim's iPhone 15 data survival report in the repo as her word, and the rest of the iPhone 15 checks detailed only in Bea's record (not in the repo yet), is Kim's call, not an agent's.
- **Money (settled).** Kim answered on 2026-12-15 14:08 CST: `Stud / Service Fee` is "a component
  of the breeding itself, nothing to do with the litter". It sits on the Breeding screen and is
  hidden with the economics module (`e72752fe8`); the open money row is closed.
- **Import-only show fields.** Whether `importShowName` and `importShowAward` are removed from the
  schema/importer/backup reader or shown on a screen, and whether an old backup may drop them
  (`decision-import-show-fields`). Owner/breeder/cull kind now show; cost is settled with economics.
- **For-sale control.** Whether marking an animal for sale belongs to a staying module or screen
  while `pedigree-cards` is hidden, and what the Herd should show while the only control lives
  there (`decision-herd-for-sale-control-owner`).
- **The six-generation blank sheet.** Whether six generations stays a choice
  (`decision-blank-print-six-generations`).
- **The memory reductions.** The safe ones and the ones needing a word are recommendations
  ([`state/MEMORY_MAP.md`](./state/MEMORY_MAP.md)).

## PART 2 — FOR AI / DEVELOPERS

### The tip, and the ancestry of every named commit

```
git fetch origin +refs/heads/main:refs/remotes/origin/main
git rev-parse origin/main        # 4ee4778410833003cce04e77c9efb14af67eb380
git merge-base --is-ancestor <sha> origin/main   # exit 0 = on main
```

Every sha in this table returned exit 0 on 2026-12-16 at `4ee477841`. All 137 backticked commit
shas cited on this page, all 44 linked state pages and all 9 linked findings pages were also
rechecked on that tip; every relative link resolves. Older rows
are kept so the history of each proof stays readable; the newest proof for each row is named in
PART 1.

| Sha | On `main`? | What it is |
| --- | --- | --- |
| `2f9c2766f` | yes | 2026-12-16 fresh tip checked by this refresh (includes the CSV review one-button fix, row 6 wording and proof, fresh-eyes walks and reconciliations) |
| `6da6b5985` | yes | fresh tip built by the MESSY-1/4/6 fresh-eyes walk; keeper entry `index-ymHARH9j.js`, 378,394 B, built `2026-12-16T19:33:24.675Z` |
| `a89c85ef7` | yes | 2026-12-16 fresh tip checked by this refresh (includes the MESSY-5 pointer update) |
| `d2f73f963` | yes | fresh tip built and measured by the MESSY-1/6 follow-up; keeper entry `index-BuXpJ-qX.js`, 378,394 B |
| `8adb18b61` | yes | landing merge of the MESSY-5 fix (`8d7e279a4`) and live-preview proof |
| `8d7e279a4` | yes | MESSY-5 fix: unreadable Sex becomes `Unknown` with one warning |
| `982ac448d` | yes | live-preview proof build for MESSY-1, MESSY-4 and MESSY-6 (`index-C_QVaAx8.js`) |
| `a62094174` | yes | live-preview build commit named in the header (`index-DpDAR39x.js`) |
| `75aa2570c` | yes | 2026-12-16 fresh tip checked by the earlier refresh (includes the 2026-12-16 release-walk landing) |
| `eb497beb6` | yes | landing merge of the 2026-12-16 release walk |
| `7ff1c8c49` | yes | fresh tip measured by an earlier row 11 size reading; keeper entry `index-D5HdPG7y.js` |
| `ddfc3b6f7` | yes | fresh tip built and walked by the 2026-12-16 release walk; keeper entry `index-BUTE0TMs.js` |
| `4601742cf` | yes | fresh tip built and walked by the release walk; keeper entry `index-CbfIbzpW.js` |
| `693e09841` | yes | marker-only recovery card plain heading, no stale cleared/prior-use claim |
| `29fc6d91c` | yes | C11 controls before chart on phone and 3–8 generation depth chips |
| `b8559e5a2` | yes | the tip checked, built and measured by the truth pass |
| `e8427cc85` | yes | landing merge of the V3 bar reproof and readiness proof update (`a494ca57a`) |
| `a494ca57a` | yes | V3 bar reproof commit and readiness proof update |
| `3c367f33b` | yes | landing merge of the BCS schema proof (`92d40d360`) |
| `92d40d360` | yes | commit adding the BCS schema upgrade proof state page |
| `3ec5f52e9` | yes | fresh-main build walked by the V3 bar reproof and BCS schema proof |
| `3c78e346c` | yes | Four fields audit fix: owner/breeder on profile, register row closed |
| `74e757e7b` | yes | 2026-12-15 Herd keeper walk and its open owner rows |
| `adc939376` | yes | C2/C3 compact status, sex and age selects |
| `a625acb27` | yes | C20 single 1–9 body-condition scale |
| `09ee0df91` | yes | BCS old untagged `/5` labels and SQLite schema v18 |
| `af8029573` | yes | C8 animal record facts into the phone top third |
| `ae70a828d`, `2ef67af49` | yes | C1 herd list above sort controls and phone spacing |
| `0aaa0863d` | yes | C17 Your Livestock before the marketing hero at both widths |
| `14598d3bf`, `d8a029a28` | yes | C10 show-leg button and hidden-Shows gate |
| `a0dc65e73` | yes | C10 save note and C19 All Sexes sentence |
| `293b5d681` | yes | C15 Getting Started picker guard |
| `552e2bc1d` | yes | C21 Bench/Growth/Memo links only from 1280 |
| `d3edc0d9a`, `523620bc8` | yes | herd CSV receipt wording and receipt kept on screen |
| `1be8715ff` | yes | restore-prompt count reads only a real backup |
| `a9380b8df` | yes | landing merge of `1be8715ff` |
| `f7fe64a24` | yes | first-run holds every screen after a clear |
| `8fff1ebda` | yes | empty Archived list sentence and controls |
| `f81d5d8aa` | yes | C18 Memo paragraph move |
| `451587a24` | yes | C18 aside below the memo editor |
| `e72752fe8` | yes | Stud / Service Fee hidden with economics |
| `80caa568d` | yes | F10-7 landing merge (`23705c4ce`) |
| `2d06dfbb1` | yes | the tip read and built for the two-tab real-window walk |
| `62380b558` | yes | the two-tab photo caption and primary guard |
| `d1533fa3a` | yes | the tip read by the earlier closing pass |
| `7a003bec9` | yes | the earlier tip read by this pass |
| `ce1fa8fcc` | yes | earlier phone-only C17 fix (superseded by `0aaa0863d`) |
| `b7f2de2c8` | yes | C18, Memo backup note shortened and instruction moved |
| `c29e01f9a` | yes | C21, Bench, Growth and Memo added to the desktop top bar |
| `84e9bb3a6` | yes | the tag walk's tip |
| `e09c6fa82` | yes | the release walk's tip |
| `1762f1b55` | yes | the audit sweep's tip |
| `1aa753f32` | yes | F10-2, `Share .HTM` timeout |
| `dfc0e6aed` | yes | F10-3, the Settings section name |
| `ae455c3b2` | yes | F10-4, the breed default |
| `ce6dfd4fc` | yes | F10-5, the pedigree readiness heading |
| `27a21fc59` | yes | F10-6, the four print doors |
| `993e02db6` | yes | the one-click two-tab guard |
| `05e4a3b15`, `cc1c9ad12` | yes | the three-screens row's work |
| `0f209f9a5` | yes | C3/C2 earlier herd age chips as labelled facets (superseded by `adc939376`) |
| `25880e461` | yes | C13 and the restore refusal reasons |
| `c79eb9eda` | yes | C2's first label fix |
| `18e46672d` | yes | M3, the acquisition-cost field hidden with economics |
| `e427e6403` | yes | the breed-spelling ruling row |
| `f7751df3f` | yes | the Add-form breed warning (direct commit) |
| `c1f361c95`, `533a4e076`, `79b4fff7c` | yes | C11, the tree opens at the drawn size on phone and tablet |
| `f425e7e26`, `40cda0e88` | yes | C11, the tree is the first block at phone width |
| `a659ae946` | yes | the first tip read by this pass |
| `e0ef595a8` | yes | the amended herd-chips decision row |
| `8db4012eb` | yes | the prior tip read by this pass |
| `5976bf302` | yes | the tip read by the earlier pass, and older C20 fix (superseded) |
| `a081c803f` | yes | C1, the first herd row clears the phone bottom bar |
| `f34b8d58e` | yes | C10 earlier show-leg checkbox wording (superseded by `14598d3bf`) |
| `ac21514e9` | yes | the two-tab leftovers fix (four queued writes) |
| `e2ad10555` | yes | the earlier tip read by this pass |
| `020c15f5e` | yes | C4 landing merge (`689b7bbd1`), one add door on an empty herd |
| `689b7bbd1` | yes | C4 commit, one add door on an empty herd |
| `5058efa40` | yes | C5 landing merge (`d1378667a`), dashboard Register First door opens the form |
| `d1378667a` | yes | C5 commit, dashboard Register First door opens the form |
| `a7a5843b1` | yes | C15 landing merge (`293b5d681`); the earlier tip read |
| `6d5207a49` | yes | C19 earlier quick-selection preset explanations (extended by `a0dc65e73`) |
| `bafa7ada0` | yes | the earlier tip read by this pass |
| `0391d7301`, `31b974315` | yes | the first-screen doors (C5, C17 cost changes) |
| `b97cc27e5`, `23705c4ce` | yes | the two 2026-12-14 entry-ceiling raises / F10-7 branch tip |
| `7e8735e6a` | yes | the base of the storage-cleared browser run |

### The size measurement, newest reading in row 11 (2026-12-16)

The newest measured keeper build in row 11 is at fresh `origin/main` `6da6b5985` (keeper direction,
base `/`, 2026-12-16, built `2026-12-16T19:33:24.675Z`): `npm run build` measured entry
`index-ymHARH9j.js` **378,394 B** = 369.53 KiB against 372 KiB (380,928 B) — **2,534 bytes left**
(about 2.5 KiB) ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/messy-1-4-6-fresh-eyes-2026-12-16.md)); that page did not
record new chunk counts. The earlier measured reading at fresh `origin/main` `d2f73f963` also
measured entry `index-BuXpJ-qX.js` **378,394 B** = 369.53 KiB, **2,534 bytes left**, and the
earlier reading at fresh `origin/main` `7ff1c8c49` was entry `index-D5HdPG7y.js`
**378,366 B** = 369.50 KiB, **2,562 bytes left**, with boot 25 chunks / 1,212 KiB against 29 / 1,213;
precache 128 entries / 4,395 KiB against 132 / 4,488; 108 chunks against 112; 630 static edges
against 641; `npm run verify:chunks` PASS, warning names 28 hidden modules; `npm run
verify:bundle-budget` PASS both directions
([state page](./state/tag-readiness-size-reading-2026-12-16.md)).

The full seven-path release walk built fresh `origin/main` `ddfc3b6f7` as keeper entry
`index-BUTE0TMs.js`, also **378,366 B** (369.50 KiB, **2,562 B** left under 372 KiB), with
`verify:chunks` PASS: 108 chunks, 630 static edges, largest code chunk 370 KiB
(`index-BUTE0TMs.js`), precache 128 entries / 4,395 KiB, boot 25 chunks / 1,212 KiB; warning
names 28 hidden modules ([state page](./state/release-walk-at-tip-2026-12-16.md)).

Older reading on `b8559e5a2` was entry `index-C87Itivv.js`, 379,522 B (370.63 KiB), 1,406 B left,
108 chunks / 629 static edges, precache 129 entries / 4,389 KiB, boot 25 / 1,212; on `4601742cf`
it was `index-CbfIbzpW.js`, 379,522 B, 1,406 B left, 107 chunks / 629 edges, precache 128 entries
/ 4,381 KiB. Earlier readings remain in row 11 and in
[`state/entry-chunk-room-2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/entry-chunk-room-2026-12-14.md) and
[`state/keeper-build-2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/keeper-build-2026-12-14.md).

`scripts/chunk-budget.json` still reads `largestChunkKiB: 372` and
`devPreview.largestChunkKiB: 373`; its other ceilings are 112 chunks / 641 static edges / 132
precache entries / 4,488 KiB precache / 29 boot chunks / 1,213 KiB boot. This refresh pass is docs
only and changed no budget, ceiling, gate or deploy file.

### What the 2026-12-16 tip refresh did

- Rechecked all 115 commit shas and all 36 linked state pages named on this page on fresh
  `origin/main` `75aa2570c`; every sha is an ancestor of `main` and every linked page is present
  on `main`.
- Updated the header, the PART 2 tip block, the ancestry table (new dated `75aa2570c` row plus
  `eb497beb6` and `7ff1c8c49`), the size section (newest row 11 reading) and row 10 (folded the `4601742cf` walk
  into one earlier-walk sentence).
- Left every verdict and every OPEN item unchanged; docs only, no build run and no source, test,
  budget, ceiling, gate or deploy file changed.

### What the 2026-12-16 MESSY-5 tip refresh did

- Rechecked all 129 backticked commit shas and all 40 linked state pages named on this page on
  fresh `origin/main` `a89c85ef7`; every sha is an ancestor of `main` and every linked page is
  present on `main`.
- Updated the header, the PART 2 tip block, the ancestry table (new `a89c85ef7` row plus the new
  measured build and MESSY-5/live-preview commits), the size section and row 11 (newest measured
  keeper build `d2f73f963`, entry `index-BuXpJ-qX.js`, 378,394 B; older `7ff1c8c49` reading kept).
- Left every verdict and every OPEN item unchanged; did not touch row 6, the CSV-click evidence
  lines or the MESSY pointer notes; docs only, no build run and no source, test, budget, ceiling,
  gate or deploy file changed.

### What the 2026-12-16 truth pass did and did not do (historical)

- It read `origin/main` at `b8559e5a2` (2026-12-16) and rechecked every row, claim, cited sha,
  relative link and file/line reference against the tree and history. Every sha cited on this page
  exists and returns exit 0 for `git merge-base --is-ancestor <sha> origin/main`; the table above
  names them. **8 rows remain open**, all owner rows, stated limits/proposals or V4 architecture
  work; none is an open code defect.
- It measured the keeper entry chunk at `b8559e5a2` (`npm run build`, `npm run verify:chunks`,
  keeper direction, base `/`): `index-C87Itivv.js` is 379,522 B against 380,928 B, leaving 1,406 B.
- It corrected stale numbers and proofs: CSV/calendar reproof (`a494ca57a`, landed `e8427cc85`),
  BCS old-scores/schema proof (`09ee0df91`, `92d40d360`/`3c367f33b`), C1/C8 latest merged-tree
  measurements, C17 both-width fix, C3/C2 selects, C10 button/hidden Shows, C20 two-scale, C21
  top-bar hiding, Four fields closure and the two replacement owner rows, F10-7 landing merge,
  import receipt wording, restore-prompt line numbers, build size and module counts.
- It kept earlier historical proofs where no newer proof exists (rows 6 and 7 release-walk steps,
  row 8 OPFS restore, row 9 two-tab real windows on `2d06dfbb1`, row 10 whole release walk on
  `e09c6fa82`) and said so on the row.
- It pressed no screen and took no screenshot. The proofs are the landed commits, tests and state
  pages named; the full per-row audit is
  [`state/tag-readiness-truth-2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/tag-readiness-truth-2026-12-15.md).
- It fixed nothing, changed no wording in the app, opened no work order, added no decision row, and
  wrote nothing under `docs/agent/team/wire/` or `docs/agent/team/ask/`.
- Docs only: this page, the new state page, and the two docs index rows. No source, test, budget,
  ceiling, gate or deploy file was edited for this pass.
- Checks: `npm run audit:docs -- --check`, `npm run verify:gates`,
  `npm run verify:agent-doc-links` and `npm run check:doc-claims` on the branch tip; results are
  recorded in the state page.
- Historical note: on 2026-12-15 the two-tab walk ran on `2d06dfbb1` in two real browser tabs at
  390 × 844 and wrote 12 screenshots under
  `docs/screenshots/two-tab-real-windows-2026-12-15/`
  ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/two-tab-real-windows-2026-12-15.md)).
