SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fresh-eyes read — findings-second-pass-3 state page, 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/findings-second-pass-3-2026-12-18.md`](../state/findings-second-pass-3-2026-12-18.md)
(all 400 lines, 303 non-blank, 28,650 bytes) on fresh `origin/main` `9de75d811`
(`9de75d81195472d473ab0968c9e294798b27d8f5`), fetched 2026-12-18. The page was first read at
`b5ffe8133` and re-fetched at `9de75d811`; its blob stayed `02c919ef8c8c` (unchanged since
`36ea40a9a`). I checked each of the 13 walk rows and its KEEP / CARRIED / RETIRE verdict against
the named findings file and the header and summary counts, each findings file path at the tip,
each line or section ref in the page against the real file at the tip, the landing commits and
merge it names, the README rows and the wire entry. No state page, findings file, plan, README,
code or register was edited in this read.

**Result: 21 breaks.** All counts (13 files = last 13 of the 41 CHECK files, KEEP 10, CARRIED 1,
RETIRE 2) are right, and the landing commits, merge, both README rows and the wire entry match.
The breaks are stale/missing findings paths and wrong or out-of-range line refs.

**Fix status (2026-12-19, fix round on fresh `origin/main` `55a99a1a9`, commit `605a5bf38`).**
All 21 breaks are fixed in
[`docs/agent/state/findings-second-pass-3-2026-12-18.md`](../state/findings-second-pass-3-2026-12-18.md):
the opening now records that the batch made no edit or deletion and that the later retirement
landing `ea885b4aa` (merge `397263987`) deleted the two RETIRE files; rows 7 and 9 and sections 7
and 9 mark those files as read at `ea885b4aa^`, and the deleted
`ADD_ANIMAL_TAB_ORDER_2026-12-15.md` citation is marked historical. Findings line refs are
corrected to `OFFLINE-2` 85–98, `ONE_THING` 77–109, `SR-4` 75–81 and 174, `SR-1`–`SR-7` 36–52
and 56–96, `SLOW_SAVE` 85–91, `TWO_TABS` 133–135, `CALENDAR` 70–75 and 74–75, `DATABASE` 10–12,
50, 51–52, 72 and 73, `EVERY_SCREEN` 16–31 and 37–60, and `NEW_KEEPER` 39–127 and 69–73; source,
wire and tag refs are corrected to `HerdScreen.tsx:1354-1358`, `SettingsOverviewPanel.tsx:396`,
`AnimalEditorModal.tsx:1433,1441`, `bo.md:511-515` and `:608-612`, `V3_TAG.md:110` and
`TAG_READINESS_2026-12-14.md:51`; `CalendarImportModal.tsx` spelling fixed. Both README state rows
(`docs/README.md:64`, `docs/agent/README.md:64`) now record the later deletion. The old wire entry
is left as written history; a new wire entry notes this fix. The read below is kept as written
and the break count stays 21.

| # | Page lines | What it says | What is true at the tip | Proof |
| --- | --- | --- | --- | --- |
| 1 | 18–19 | "The 13 findings files stay where they are until the owner decides on each verdict." | Only 11 of the 13 batch files exist at the tip. `AT_REAL_SIZE_5000_ANIMALS_5000_PHOTOS_2026-12-17.md` and `DATABASE_MIGRATION_KILL_2026-12-17.md` were deleted in `ea885b4aa` (merged by `397263987`). | `git ls-tree -r --name-only origin/main docs/agent/findings`; `git show --name-status --format='' ea885b4aa`. |
| 2 | 39, 238 | Row 7 and section 7 name `AT_REAL_SIZE_5000_ANIMALS_5000_PHOTOS_2026-12-17.md`. | That findings path does not exist at the tip; it was deleted in `ea885b4aa` (it was 50 lines at `ea885b4aa^`). | `git show --name-status --format='' ea885b4aa`; `git cat-file -e ea885b4aa^:<path>` / `git show ea885b4aa^:<path> | wc -l`. |
| 3 | 41, 271 | Row 9 and section 9 name `DATABASE_MIGRATION_KILL_2026-12-17.md`. | That findings path does not exist at the tip; it was deleted in `ea885b4aa` (it was 74 lines at `ea885b4aa^`). | Same as break 2; `git show ea885b4aa^:<path> | wc -l` = 74. |
| 4 | 145 | `ADD_ANIMAL_TAB_ORDER_2026-12-15.md:203-204` records the same Breed split. | That findings path does not exist at the tip; it was deleted in `ea885b4aa`. Before deletion, line 203 was the R3-2 dialog name and line 204 was R3-3 Breed split, so the ref also started one line early. | `git show --name-status --format='' ea885b4aa`; `git show ea885b4aa^:docs/agent/findings/ADD_ANIMAL_TAB_ORDER_2026-12-15.md | nl -ba | sed -n '203,204p'`. |
| 5 | 275, 280, 282 | DATABASE lines 12 and 74–75: done condition met; lines 76–78 observations; lines 79–85 method limits. | That 74-line file had no lines 75–85. The done condition and result are lines 10–12; 20/20 checks are line 72 (and proved at 50); finish/not-written are lines 51–52; limits are line 73; line 74 is Cleanup. | `git show ea885b4aa^:docs/agent/findings/DATABASE_MIGRATION_KILL_2026-12-17.md | nl -ba` lines 10–12, 50–56, 72–74. |
| 6 | 78 | `OFFLINE-2`, lines 91–103: quotes `Cached offline bundles…` and `Next step…` with `Reload Clean App`. | `OFFLINE-2` is lines 85–98. The `Cached offline bundles…` quote is line 90, outside the cited range; lines 99–103 belong to `OFFLINE-3`. The second ref 122–125 is exact. | `nl -ba docs/agent/findings/OFFLINE_INVENTORY_2026-12-16.md` lines 85–103. |
| 7 | 114 | All 23 pairs (`A1`–`A6`, `B1`–`B7`, `C1`–`C10`) at lines 78–110. | The pair table is lines 77–109. `A1` is line 77, so the cited range starts at `A2` and does not include all 23 pairs. | `nl -ba docs/agent/findings/ONE_THING_TWO_NAMES_2026-12-16.md` lines 75–110. |
| 8 | 141 | `SR-4` remainder, lines 174 and 236–259. | 174 is the Breed field table row, but 236–259 are the end of PART 1 and PART 2 tail, not `SR-4`. The `SR-4` Breed split prose is lines 75–81. | `nl -ba docs/agent/findings/SCREEN_READER_FLOW_2026-12-16.md` lines 75–81, 174, 236–259. |
| 9 | 151 | `SR-1`–`SR-7`, lines 165–201. | The defect records are lines 56–96 (fixed controls table lines 36–52). Lines 165–201 are a controls table that does not mention `SR-7`. | `nl -ba docs/agent/findings/SCREEN_READER_FLOW_2026-12-16.md`; `grep -n 'SR-7'` gives lines 34, 49, 94, 258 only. |
| 10 | 152 | Wire entry `docs/agent/team/wire/bo.md:484` for the SR fixes. | Line 484 is blank. The SR fix wire entry is lines 511–515: heading 511, Did 513, Ref 514. | `nl -ba docs/agent/team/wire/bo.md` lines 511–515 and 484. |
| 11 | 167, 185 | `SLOW_SAVE_LOADED_STORE_2026-12-16.md:79-89` for `What remains` and the 3.2 s decision. | `What remains` is lines 85–91 (heading 85; body 87–91). Lines 79–84 are the previous subsection, and the 3.2 s / Kim decision sentence is lines 90–91, outside the cited range. | `nl -ba docs/agent/findings/SLOW_SAVE_LOADED_STORE_2026-12-16.md` lines 85–91. |
| 12 | 210 | `TWO_TABS.md` Section 4, lines 119–133: asleep tab calls `syncFromPersistedStorageIfStale` and has no check of its own. | Section 4 is lines 116–135; the asleep-tab bullet is lines 133–135. Lines 134–135 hold the function name and the missing-check sentence, outside the cited range. | `nl -ba docs/agent/findings/TWO_TABS.md` lines 116–135. |
| 13 | 229 | `docs/agent/V3_TAG.md:109` still calls the one-click save unguarded. | Line 109 is the code/checks link sentence; the unguarded sentence is line 110. | `nl -ba docs/agent/V3_TAG.md` lines 109–110. |
| 14 | 121 | `src/components/HerdScreen.tsx:1292-1296` (`Herd status`). | Lines 1292–1296 are modal setter props, not the label. `Herd status` is at lines 1354 and 1358. | `nl -ba src/components/HerdScreen.tsx` lines 1292–1296 and 1354–1358. |
| 15 | 123 | `src/components/settings-sync/SettingsOverviewPanel.tsx:389` (`Open Backup Hub`). | Line 389 opens `{onOpenImportExportHub && (`; the `Open Backup Hub` label is line 396. | `nl -ba src/components/settings-sync/SettingsOverviewPanel.tsx` lines 389–398. |
| 16 | 127, 353 | `src/components/AnimalEditorModal.tsx:1464-1470` shows the weight label and placeholder. | The weight label is line 1433 (`Weight ({weightMeta.unitLabel})`) and the placeholder is line 1441 (`{weightMeta.placeholder}`); lines 1464–1470 are the select close and weight error. | `nl -ba src/components/AnimalEditorModal.tsx` lines 1430–1442 and 1464–1470; `src/domain/models/weightInput.ts` lines 35–38. |
| 17 | 176 | `docs/agent/team/wire/bo.md:581-583` for the `d2107dbe9` fix. | Lines 581–583 belong to the earlier Reports roster entry. The slow-save wire entry is lines 608–612: heading 608, Did 610, Ref 611 (code commit `d2107dbe9`). | `nl -ba docs/agent/team/wire/bo.md` lines 608–612 and 581–583. |
| 18 | 221 | `docs/agent/TAG_READINESS_2026-12-14.md:51,74` carries proof 9. | Proof 9 is the row at line 51 only. Line 74 is the C3 herd age-chip closure (`0f209f9a5` / `adc939376`). | `nl -ba docs/agent/TAG_READINESS_2026-12-14.md` lines 51 and 71–78. |
| 19 | 290 | `EVERY_SCREEN_390_1280_2026-12-17.md` table at lines 44–68. | The table is lines 37–60 (header 37, rows 39–60). Line 44 is the Edit animal row; lines 62–68 are the after-table note. The narrative is lines 16–31 (lines 16–28 also starts short). | `nl -ba docs/agent/findings/EVERY_SCREEN_390_1280_2026-12-17.md` lines 16–31 and 37–62. |
| 20 | 351, 378 | `NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md` Items 1–18 at lines 39–120; line 378 repeats `:35-120`. | Items 1–18 run from line 39 to line 127; item 18 starts at line 124 and is omitted by both refs. | `nl -ba docs/agent/findings/NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md` lines 119–127. |
| 21 | 353 | `NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md` Item 7, lines 57–61. | Item 7 is lines 69–73. Lines 57–61 are the end of item 4's truth and the item 5 heading/start. | `nl -ba docs/agent/findings/NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md` lines 54–74. |

**What matched.** The sweep report (`AskKim/staging`
`staging/findings-retirement-sweep-2026-12-18/REPORT.md`) lists 41 CHECK files; the page's 13
files are exactly the last 13 in order. The table verdicts are KEEP 10 (rows 1–6, 10–13),
CARRIED 1 (row 8) and RETIRE 2 (rows 7, 9); this matches the header, the summary paragraph, both
README rows (`docs/agent/README.md:64`, `docs/README.md:62`, which also say KEEP 10, CARRIED 1,
RETIRE 2 and the last 13 CHECK files) and the wire entry (`docs/agent/team/wire/chats.md:315-321`,
Ref line 318). The 11 remaining batch findings paths exist under `docs/agent/findings/`. Verdicts
match the files at the batch commit: row 8's `CAL-BRED-DUE-1` fixes are in ancestor merge
`7e4106c74`, the full-file check is carried by owner-register row `device-calendar-final-check`
at `src/domain/humanAttentionRegister.ts:1130-1150`, the timed-title parser test is
`calendarImportMatching.test.ts:408-426`, and the state page
`docs/agent/state/calendar-import-bred-due-2026-12-17.md:64-82` records `+16` breedings, `+22`
animals and `+96` chores; row 13's `30` and `55` clipped controls match
`ZOOM_REFLOW_200_400_2026-12-17.md` lines 30–53; the ICS rows 43–55 match `ICS-RT-01` to `13`;
`NEW_KEEPER` item 17 (119–122) and the receipt/banner fix (129–132) match; the two-tab proof-9
row and state pages `two-tabs-at-tip-2026-12-15.md:155-159` and
`two-tab-real-windows-2026-12-15.md:47-48` match; and the cited code for the open items
(`PwaInstallBanner.tsx:100-102,141-143`, `AnimalProfileView.tsx:584-586`,
`AnimalEditorSections.tsx:380,851-852`, `BenchScreen.tsx:608-610`, `weightInput.ts:35-38,54-62`,
`PedigreeCanvas.tsx:284,476-511`, `CalendarImportModal.tsx:303-304,806,965`,
`calendarImportApply.ts:180-186,233-246`, `calendarImportMatching.ts:796-798`,
`SpeciesEditorModal.tsx:922-947`, `TasksScreen.tsx:360-401`, `taskMaster.ts:255-273`,
`backupArchive.ts:553,978`, `pedigreeAppWiring.ts:483`, `HomeSpeciesScreen.tsx:799,1258`,
`DialogShell.tsx:194`, `useExternalImporterBindings.tsx:728`,
`UnifiedBackupVaultPanel.tsx:211` in `src/components/`, and `settingsSyncTypes.tsx:100-125`)
points at the named wording. `FRIEND_READY_FLOOR.md:83`, `decisions.json:880,1422`, the
standing-check state page and the `review`/`calendar` state pages named in the page also match.

**Landing hashes.** The page is unchanged since `36ea40a9a` (`docs(findings): record batch 3
retire-or-keep verdicts`, 2026-12-18T20:04:58Z), parent `93a687a73` (2026-12-18T19:19:31Z), and
landed by merge `560e97358` (2026-12-18T20:06:37Z, parents `f9883a4359` and `36ea40a9a`). The
page's stated basis `5fac10d06` is an ancestor of main. Batch 2 landed while the job ran:
`6c6c6a479` (18:59:06Z) is an ancestor of merge `a65e86f77` (19:07:34Z). All other commits it
names exist and are ancestors of main (checked `7e4106c74`, `a88db34c4`, `d2107dbe9`, `993e02db6`,
`62380b558`, `8f652c051`, `4810bbe73`, `23a89fa5e`, `eb1a365d1`, `19ade18e3`, `ac21514e9`,
`7a9b9cde9`). The page names no commit or merge hash for its own landing.

**Citation notes (not counted as separate breaks).** Ranges that include the claimed content
plus neighbouring lines: `OFFLINE_INVENTORY_2026-12-16.md:74-88` includes all of `OFFLINE-1`
(76–84) plus the heading and opening of `OFFLINE-2` (85–88); `STANDING_CHECK_COSTS_2026-12-16.md:171-205`
reaches the third proposal but stops mid-sentence at line 205 (the sentence and risk text continue
to 210); `CALENDAR_BRED_DUE_2026-12-17.md:50-72` includes tests, walk and `Open` (the tests start
at line 49); `calendarImportMatching.test.ts:408-426` starts at the test body (`it` is line 407);
`useSnapshotReload.ts:281-305` starts at blank line 281 and ends one line before the effect close
(306); `humanAttentionRegister.ts:1132-1151` starts at the row title (row id at 1131);
`docs/agent/state/update-check-offline-words-2026-12-16.md:15-33` has the defect copy and the
`Red-first test` heading but not the red/green details at 35–41; batch-1 suggestions at page
lines 351 and 354 (`findings-second-pass-1-2026-12-18.md:556-620` and `:597-620`) include
neighbouring fixed/open text around the suggestions (603–620); line 317 writes
`src/components/CalendarImportModal` without `.tsx` (the file is `CalendarImportModal.tsx`); line
319's `+16` breedings and `+96` chores are recorded on the state page (70–76) before the task
clear, and `6 each` is arithmetic, not words on that page; line 266's "seven listed defects"
follows the findings page's own "seven defects" heading even though its numbered list runs to 8
(item 8 is the separate tasks CSV feature).

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `9de75d81195472d473ab0968c9e294798b27d8f5` on 2026-12-18,
after `git fetch -q origin '+refs/heads/main:refs/remotes/origin/main'`. The target page was
first read at `b5ffe81333dd8072237ac7377e165d9ae98adb04`; its blob stayed
`02c919ef8c8c64dd9b8aff0abef1aa0d6a525433` (400 lines, 303 non-blank, 28,650 bytes) and it was
last changed at `36ea40a9a` (`docs(findings): record batch 3 retire-or-keep verdicts`,
2026-12-18T20:04:58Z), parent `93a687a73`, merged by `560e97358` (2026-12-18T20:06:37Z, parents
`f9883a4359b491ed01c7ccd6a515ce5d3dfa187d` and `36ea40a9afa189ebcd341dc529ae0f28a25bd0d6`).
Checked with `git show`, `git show --name-status`, `git ls-tree`, `git log`, `git merge-base
--is-ancestor`, `wc -l`, `grep -n` and line-numbered reads of every cited file at the tip and of
deleted files at `ea885b4aa^`. The only changes made by this read are this findings page, one
findings row in each README and one wire entry under `chats`; the target page and all findings
files were left untouched.

### Breaks 1–4 — findings files deleted at the tip (page lines 18–19, 39, 41, 145, 238, 271)

`ea885b4aa` (`docs(findings): retire 151 confirmed findings files`, 2026-12-18T21:21:57Z, merged
by `397263987` at 21:45:01Z) deleted:

```
D docs/agent/findings/ADD_ANIMAL_TAB_ORDER_2026-12-15.md
D docs/agent/findings/AT_REAL_SIZE_5000_ANIMALS_5000_PHOTOS_2026-12-17.md
D docs/agent/findings/DATABASE_MIGRATION_KILL_2026-12-17.md
```

`git ls-tree -r --name-only origin/main docs/agent/findings` at the tip lists none of these three
files; both RETIRE findings files are gone, while the CARRIED file
`CALENDAR_BRED_DUE_2026-12-17.md` is present. Thus row 7 (line 39 and section heading line 238),
row 9 (line 41 and section heading line 271) and the extra citation at line 145 name missing
paths. The present-tense sentence at lines 18–19 ("The 13 findings files stay where they are")
is stale at the tip, though the job's own commit `36ea40a9a` did touch only five files and
deleted nothing. At `ea885b4aa^`,
`AT_REAL...` had 50 lines and `DATABASE...` had 74 lines; `ADD_ANIMAL_TAB_ORDER_2026-12-15.md`
line 203 was R3-2 and line 204 R3-3.

### Breaks 5–12 — findings-file line refs wrong, incomplete or past the end

| # | Page lines | Cited ref | What is actually there at the tip |
| --- | --- | --- | --- |
| 5 | 275, 280, 282 | `DATABASE_MIGRATION_KILL_2026-12-17.md` 12, 74–75, 76–78, 79–85 | At `ea885b4aa^` the file is 74 lines. Line 12: short answer/done condition; line 50: proved; line 51: finish is not announced; line 52: migrated database not written on open; lines 53–56: method limits/scope; line 72: `Checks (20/20 true)`; line 73: `Limits`; line 74: `Cleanup`. There is no line 75+; the two observations are 51–52 and the limits line is 73. |
| 6 | 78 | `OFFLINE_INVENTORY_2026-12-16.md` 91–103 and 122–125 | Item 2 is lines 85–98. Line 90 is the `Cached offline bundles were purged...` quote; 91 is `Next step...`; 92 is the button; 93–98 are the analysis and defect label. Lines 99–103 are `OFFLINE-3`. Lines 122–125 are exact. |
| 7 | 114 | `ONE_THING_TWO_NAMES_2026-12-16.md` 78–110 for all 23 pairs | Pair table lines 77–109: A1 is line 77, A2 line 78. The range misses A1. |
| 8 | 141 | `SCREEN_READER_FLOW_2026-12-16.md` 174 and 236–259 for `SR-4` remainder | Line 174 is the Breed combobox/toggle/listbox/57-options row. `SR-4` Breed split prose is lines 75–81 and the open split is carried by state page `breed-list-tab-order-2026-12-17.md:39-41`. Lines 236–259 are tail notes/PART 2, not `SR-4`. |
| 9 | 151 | `SCREEN_READER_FLOW_2026-12-16.md` 165–201 for `SR-1`–`SR-7` | Controls table lines 165–201 has SR-1 to SR-6 entries and no `SR-7`. Defect records are lines 56–96; fixed names are lines 36–52; `SR-7` appears at lines 34, 49, 94 and 258. |
| 10 | 152 | `docs/agent/team/wire/bo.md:484` | Blank line. The SR fix entry is heading 511, Did 513 (`Fixed screen-reader defects SR-1 to SR-7...`), Ref 514 (`commit a88db34c4...`), Do not repeat 515. |
| 11 | 167, 185 | `SLOW_SAVE_LOADED_STORE_2026-12-16.md:79-89` | Lines 79–84 are the end of the previous `What changed` item. `### What remains (and what would need Kim)` is line 85; body starts 87. Lines 90–91 hold the 3.2 s / Kim decision sentence, outside the range. Use 85–91. |
| 12 | 210 | `TWO_TABS.md` Section 4, lines 119–133 | Section 4 is lines 116–135. Lines 119–131 are the earlier effect/check/delivery bullets; the asleep-tab bullet starts at line 133, and lines 134–135 hold `syncFromPersistedStorageIfStale` and `has no check of its own`. Use 133–135. |

### Breaks 13–18 — wrong source, wire and tag line refs

- **Break 13 (page line 229) — `V3_TAG.md:109`.** Line 109 ends with the code/checks link to
  `TWO_TABS.md`; line 110 says `A one-click animal save from a stale tab is still unguarded...`.
  Use `:110`.
- **Break 14 (page line 121) — `HerdScreen.tsx:1292-1296`.** These lines are modal setter props.
  `Herd status` is at lines 1354 and 1358; the tag-control block with `herd-status-select` is
  around 1340–1358 (`TAG_READINESS_2026-12-14.md:73-76`). Use 1354–1358.
- **Break 15 (page line 123) — `SettingsOverviewPanel.tsx:389`.** Line 389 is
  `{onOpenImportExportHub && (`; `Open Backup Hub` is rendered at line 396 inside the block
  389–398. Use `:396`.
- **Break 16 (page lines 127 and 353) — `AnimalEditorModal.tsx:1464-1470`.** The editable weight
  label is line 1433 (`Weight ({weightMeta.unitLabel})`, with `weightMeta` from
  `weightInput.ts:35-38`) and the placeholder is line 1441 (`{weightMeta.placeholder}`). Lines
  1464–1470 are the closing select and the error/admin block. Use `:1433,1441` (or 1430–1442).
- **Break 17 (page line 176) — `bo.md:581-583`.** Lines 581–583 sit in the Reports roster wire
  entry. The slow-save entry is lines 608–612: heading `### 2026-12-16 03:00 CST — bo` at 608,
  Did at 610 (`Cut the two loaded-store saves...`), Ref at 611 (`commit 5c9221a2c ... (code commit
  d2107dbe9, merged origin/main ac7290b7c)...`). Use 608–612 (Did/Ref 610–611).
- **Break 18 (page line 221) — `TAG_READINESS_2026-12-14.md:51,74`.** Line 51 is row 9
  (`Two tabs no longer lose the same animal in silence`) and names commit `993e02db6`. Line 74
  is `- **C3, the herd age-chip row**` fixed by `0f209f9a5`/`adc939376`; there is no proof-9
  content at line 74. Use `:51`.

### Breaks 19–21 — wrong item/table ranges in findings files

- **Break 19 (page line 290) — `EVERY_SCREEN_390_1280_2026-12-17.md` table lines 44–68.**
  The table header is line 37, separator 38, rows 39–60 (`Edit animal` is row line 44; `Keyboard
  Shortcuts` is the last row line 60). Lines 61–62 are blank/paragraph start (`The Home text
  above...`), and the after-table notes continue through 68. The narrative before the table runs
  lines 16–31, so `16–28` also stops short of 29–31. A plan row/suggestion is at line 89.
- **Break 20 (page lines 351 and 378) — `NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md` Items
  1–18 at 39–120 / 35–120.** Item start lines are 39, 44, 49, 54, 59, 64, 69, 74, 79, 84, 89,
  94, 99, 104, 109, 114, 119, 124. Item 17 is 119–122; item 18 starts at 124 and runs to 127.
  The full 18 items are 39–127.
- **Break 21 (page line 353) — `NEW_KEEPER...` Item 7 at lines 57–61.** Lines 57–58 finish
  item 4, line 59 is item 5, and item 7 is lines 69–73. Item 17 (line 352, lines 119–122) and
  the post-export receipt/banner note (lines 367 and finding lines 129–132) are correct.

### Counts, verdicts, README rows and wire

- **Sweep list.** `AskKim/staging` report `staging/findings-retirement-sweep-2026-12-18/REPORT.md`
  has 41 CHECK files; the last 13, in order, match the page table rows 1–13 and section headings
  1–13. Verdict tally: KEEP rows 1–6 and 10–13 = 10; CARRIED row 8 = 1; RETIRE rows 7 and 9 = 2;
  total 13. Header, summary, README rows and wire entry all state the same counts.
- **Findings files still present.** `OFFLINE_INVENTORY_2026-12-16.md`, `ONE_THING_TWO_NAMES_2026-12-16.md`,
  `SCREEN_READER_FLOW_2026-12-16.md`, `SLOW_SAVE_LOADED_STORE_2026-12-16.md`,
  `STANDING_CHECK_COSTS_2026-12-16.md`, `TWO_TABS.md`, `CALENDAR_BRED_DUE_2026-12-17.md`,
  `EVERY_SCREEN_390_1280_2026-12-17.md`, `ICS_AUTO_ADD_CSV_ROUNDTRIP_2026-12-17.md`,
  `NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md`, `ZOOM_REFLOW_200_400_2026-12-17.md` exist at the
  tip. `AT_REAL...`, `DATABASE...` and `ADD_ANIMAL...` do not (breaks 1–4).
- **Key facts in files checked.** `ICS_AUTO_ADD_CSV_ROUNDTRIP` rows lines 43–55 map to
  `ICS-RT-01` to `ICS-RT-13`; `ZOOM_REFLOW` table has 30 clipped controls at 200% and 55 at 400%
  (lines 30–53); `NEW_KEEPER` has items 1–18 at lines 39–127, item 17 at 119–122, item 17
  receipt/banner at 129–132; `EVERY_SCREEN` table is 37–60 with the Pedigree row showing 14
  clipped lines/30 off-viewport at 390 and 14/0 at 1280; `SCREEN_READER_FLOW` defects are 56–96
  and fixed names 36–52; `TWO_TABS` Section 4 is 116–135; `OFFLINE_INVENTORY` item 2 is 85–98,
  item 1 is 76–84; `ONE_THING` table is 77–109; `SLOW_SAVE` What remains is 85–91;
  `STANDING_CHECK_COSTS` proposal is 171–210; `DATABASE...` was 74 lines at `ea885b4aa^`.
- **Commits and merge.** `git merge-base --is-ancestor` confirms `36ea40a9a`, `93a687a73`,
  `5fac10d06`, `560e97358`, `6c6c6a479`, `a65e86f77`, `7e4106c74`, `a88db34c4`, `d2107dbe9`,
  `993e02db6`, `62380b558`, `8f652c051`, `ea885b4aa`, `397263987` are ancestors of the tip.
  `git show --stat 36ea40a9a` has the state page, both READMEs, `chats.md` and `INDEX.md` only.
- **README rows and wire.** `docs/agent/README.md:64` and `docs/README.md:62` carry the
  state-page rows with the right counts and list the same 13 files; the wire entry is at
  `docs/agent/team/wire/chats.md:315-321` (Ref line 318). No README row or wire entry repeats any
  of the wrong line refs or the claim that the deleted files still exist at the tip. The README
  rows' "no deletion" describes the batch job (`36ea40a9a`), not the later retirement landing.

### Not re-checked

- The statement that four checks were run before landing in the wire entry and the README row is
  process history from the batch job; this read ran the current checks only on its own changes.
- The batch verdict on each file's content was checked from the files and cited carriers where
  they still exist; the deleted `AT_REAL...` and `DATABASE...` verdicts reproduce what their
  files said at `ea885b4aa^` (no open item / 20 of 20 checks, no open defect) and are not recast
  here as new verdicts.
