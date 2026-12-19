SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Empty states and errors state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/empty-states-and-errors-2026-12-18.md`](../state/empty-states-and-errors-2026-12-18.md)
on fresh `origin/main` `338cea853` (`338cea853e8d94101282b625bf563db1a311c5e5`), fetched on
2026-12-18. All 141 lines (105 non-blank, 21,886 bytes) were read. The page was added in
`c7ce0bf78` (merged by `bc185988c`) and last changed in `ed6f66e2b` (merged by `4aadca831`).
`ed6f66e2b` landed during this read and recorded the batch 4 and 5 merge shas, so the earlier
two merge-sha breaks are closed at this tip. The source page was not edited; no findings file,
README content, code, plan or decision was changed.

**Fix status (2026-12-18, fix round on fresh `origin/main` `79530bf22`, commit `744a593e1`).** All 9 breaks are fixed in [`docs/agent/state/empty-states-and-errors-2026-12-18.md`](../state/empty-states-and-errors-2026-12-18.md): the Calendar empty state is now marked fixed by `2af6b88de` with the new sentence and state page, the counts and next job are updated, the seven source-anchor entries are corrected to the lines in PART 2, and fix-log row 13 now quotes the full restore-failure sentence including `Try that file again, or pick another backup.` Both README state rows now say the empty state was fixed by `2af6b88de` and the 26 error rows were fixed by batches 1–5; both README findings rows note this fix round. Old wire entries are left as written history; a new wire entry notes this fix. The read below is kept as written and the break count stays 9.

**Result: 9 breaks.**

| # | Target line(s) | What the page says | What is true at the tip | Proof |
| ---: | --- | --- | --- | --- |
| 1 | 14–18, 59, 62; `docs/README.md:34`; `docs/agent/README.md:36` | "Empty states that fail" lists Settings → Calendar Integration with `0 open dated tasks available`; the counts line says 1 failing empty state and 26 failing error rows; "Next job" says fix the Calendar empty state. Both README rows repeat "1 failing empty state". | The Calendar empty state is fixed at the tip by `2af6b88de` (2026-12-18 23:39 UTC): `CalendarSection.tsx:827-829` now says `No open chore has a date yet, so add a date to a chore in Tasks, then come back to export the calendar.` The state page `calendar-empty-state-1-2026-12-18.md` records the fix. All 26 error rows are fixed per the fix log. The wire entry headed `2026-12-18 17:03 CST` is past tense for the walk and is left as history. | `nl -ba src/components/settings-sync/CalendarSection.tsx \| sed -n '827,829p'`; `git log -1 --oneline 2af6b88de`; `nl -ba docs/agent/state/calendar-empty-state-1-2026-12-18.md \| sed -n '20,25p'`; `nl -ba docs/README.md \| sed -n '34p'`; `nl -ba docs/agent/README.md \| sed -n '36p'`; `rg -n 'Walked the keeper screens' docs/agent/team/wire/chats.md`. |
| 2 | 60 | Source anchor `src/components/AnimalPhotoGallery.tsx:265-267,425,437,457`. | 265–267 is the load string. 425 is blank, 437 is `try {`, and 457 is `return (`; the caption, primary and delete strings are at 422, 432 and 450. | `nl -ba src/components/AnimalPhotoGallery.tsx \| sed -n '265,267p;422p;432p;450p;425p;437p;457p'`. |
| 3 | 60 | Source anchor `src/hooks/workspaceStore/useAnimalsCrud.ts:180,530`. | 180 is `deps.notify(` and 530 is `} catch (err) {`; the two store-change strings are at 181 and 533. | `nl -ba src/hooks/workspaceStore/useAnimalsCrud.ts \| sed -n '180,181p;530,533p'`. |
| 4 | 60 | Source anchor `src/components/hub/useHubBackupActions.ts:199,235,261,388-390,469,479,685,770`. | 199, 235 and 261 match; 388 is the complete-archive string but 389–390 are closing lines. 469 is `void recordBackupExport('sqlite', filename);`, 479 is a section comment, 685 is `if (!file) return;`, and 770 is a file-handler comment. The quoted strings are at 199, 235, 261, 297, 328, 387–388, 448–449, 463, 473 and 764. | `nl -ba src/components/hub/useHubBackupActions.ts \| sed -n '199p;235p;261p;297p;328p;387,390p;448,449p;463p;469p;473p;479p;685p;764p;770p'`. |
| 5 | 60 | Source anchor `src/components/hub/backupSentences.ts:110-112`. | 110–112 is a doc comment; `describeFailedRestore` is lines 114–121, with the photos-only sentence at 119 and the generic sentence at 121. | `nl -ba src/components/hub/backupSentences.ts \| sed -n '110,121p'`. |
| 6 | 60 | Source anchor `src/domain/backupArchive.ts:1075-1077`. | 1075–1077 is the `parsedManifest` photos expression; the missing-photo warning is lines 1153–1155, and the missing count increments at 1089. | `nl -ba src/domain/backupArchive.ts \| sed -n '1075,1077p;1089p;1153,1155p'`. |
| 7 | 60 | Source anchor `src/components/hub/useHubImportActions.ts:396`. | 396 is `}`; the exporter error string is line 395. | `nl -ba src/components/hub/useHubImportActions.ts \| sed -n '393,397p'`. |
| 8 | 60 | Source anchor `src/components/external-importer/useExternalImporterBindings.tsx:90-115`. | 90–114 is the regex list and function start; line 115 is `if (/is empty...`; the advice returns are lines 116–121. | `nl -ba src/components/external-importer/useExternalImporterBindings.tsx \| sed -n '90,121p'`. |
| 9 | 104 | Fix log row 13 says other restore failures keep `"<file>" could not be restored. Nothing in your records were changed.` | `backupSentences.ts:121` returns `"${fileName}" could not be restored. ${NOTHING_CHANGED}`, and `NOTHING_CHANGED` at line 17 includes `Try that file again, or pick another backup.` The full sentence is `"<file>" could not be restored. Nothing in your records were changed. Try that file again, or pick another backup.` The quote omits the final sentence. | `nl -ba src/components/hub/backupSentences.ts \| sed -n '17p;121p'`. |

### What matched

- **Counts and tables.** The original table has 1 empty-state row and 26 error rows; the fix log has 26 rows across batches 1–5; the page has 53 numbered table rows in total (1 + 26 + 26). The 26 error rows are fixed, and every new string in the fix log matches the source (except the partial quote in break 11).
- **Base tip and walker tree.** `0ae4f481d` and `629ddbf38` exist and are ancestors of `origin/main`. `git diff --stat 629ddbf38..0ae4f481d -- src/` is empty, and the 12 files changed between them are all under `docs/`, so "same `src/`; later commits are docs and wire only" holds.
- **Commits.** `0166eedbc`, `7e9daef1d`, `986a01fa1`, `9e2884d3c`, `39cf425b6`, `bdd627891`, `1e49733b8`, `cd4cbd498` and `9de75d811` are ancestors of `origin/main`. Batch 1–2 landed as `bdd627891`, batch 3 as `1e49733b8`, batch 4 as `cd4cbd498` and batch 5 as `9de75d811`, matching the page and README rows at this tip.
- **Source anchors that match.** `CalendarSection.tsx:823-843`; `useWorkspaceStore.ts:388-395`; `crashLogger.ts:384-402`; `useStartupHydration.ts:488`; `webSqliteAdapter.ts:688`; `upgradeGate.ts:161`; `useIdleMaintenance.ts:138`; `AnimalEditorModal.tsx:535,949-963`; `BenchScreen.tsx:462`; `TasksScreen.tsx:223,259`; `PairingLoggerSection.tsx:173-174`; `SpeciesMigrationModal.tsx:187`; `UnifiedBackupVaultPanel.tsx:102,116,130`; `sanitization.ts:81,87,93`; `archiveAndCsvUtils.ts:443`; `CalendarImportModal.tsx:524`; `ColdStoreModal.tsx:111`; `FactoryResetPanel.tsx:73-105`; `PrintPreviewModal.tsx:63-90`; `webFileActions.ts:340,616`. `useTaskCalendarActions.ts:166` is the offline branch and line 167 holds the other Google failure; `useSettingsSyncBindings.tsx:687` is the internal throw and 694 is the keeper sentence. `AnimalPhotoGallery.tsx:265-267`, `useHubBackupActions.ts:199,235,261,388`, `useHubImportActions.ts:395`, `useExternalImporterBindings.tsx:115-121`, `backupSentences.ts:114-121` and `backupArchive.ts:1153-1155` hold the quoted strings.
- **README rows and wire entry.** `docs/README.md:34` and `docs/agent/README.md:36` exist and repeat the stale "1 failing empty state" claim (break 1); their 26-row fix, batch coverage and all four batch merge claims match at this tip. The wire entry headed `2026-12-18 17:03 CST` matches the walk-time page; its "1 failing empty state" is past tense and its next-job line is now done, so it is left as written history.
- **Scope.** The walk commit `c7ce0bf78` changed only `docs/README.md`, `docs/agent/README.md`, the state page, wire `INDEX.md` and wire `chats.md`; the fix-log docs commits changed only the state page, both READMEs and wire. The old `2026-12-15` findings pages and `empty-fails-2026-12-15.md` were not edited by those commits. The `No sample herd for this species` string exists at `GettingStartedScreen.tsx:506`; the hidden module ids exist in `adminModuleReference.ts`.

### What could not be checked from the tree

- The walk itself: all keeper-facing screens walked at 1280 × 900 and 390 × 844, the empty and sample workspaces, the reached/source-read labels, the 26 reached empty states that passed, the hidden-module and Admin-screen keeper doors, sample-herd reachability, and "browser errors: none". These were not re-run.
- Test counts and red-first claims (7, 19, 19, 9 and 12 focused tests; 394, 209 and 246 focused tests; `tsc --noEmit` passes). These were not re-run.
- Boot measurements and ceilings (1,241,987 B; 1,241,995 B; 117 B under; 390 B over; 1214 against 1213 KiB; ceilings unchanged). These were not re-measured. The arithmetic holds: 1213 KiB = 1,242,112 B and 1,242,112 − 1,241,995 = 117 B.
- "No layout or behaviour change" and "diagnostics keep raw detail for logs only" were not checked in full. Batch 1–2 also changed `src/app/adminPlanRunSummary.ts`; the page does not list that file.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `338cea853e8d94101282b625bf563db1a311c5e5`, fetched 2026-12-18.
Target page blob at the tip is the 141-line page last changed in `ed6f66e2b`; the page was added
in `c7ce0bf78` and merged by `bc185988c`, and `ed6f66e2b` was merged by `4aadca831`. The tip
moved during the read from `38be51165` to `338cea853`; `ed6f66e2b` fixed the two merge-sha
placeholders before the read landed.

**Method.** Read all 141 lines of the target page. Checked every named path and line ref with
`nl -ba` at the tip. Checked every named commit with `git merge-base --is-ancestor <sha> origin/main`.
Checked the base tip and walker tree with `git diff --stat 629ddbf38..0ae4f481d -- src/` and
`git diff --name-only 629ddbf38..0ae4f481d`. Checked the fix-log strings with `rg -n` and `nl -ba`.
Checked the README rows and wire entry against the page and the tip. Rechecked the moved tip
`338cea853` after `ed6f66e2b`; did not re-run walks, tests or boot measurements.

**Counts.** 9 breaks. Original table: 1 empty-state row + 26 error rows. Fix log: 26 rows in
batches 1–5. Total numbered table rows: 53.

**Anchor corrections (breaks 2–8).**

| File | Cited | Actual |
| --- | --- | --- |
| `src/components/AnimalPhotoGallery.tsx` | `265-267,425,437,457` | `265-267,422,432,450` |
| `src/hooks/workspaceStore/useAnimalsCrud.ts` | `180,530` | `181,533` |
| `src/components/hub/useHubBackupActions.ts` | `199,235,261,388-390,469,479,685,770` | `199,235,261,297,328,387-388,448-449,463,473,764` |
| `src/components/hub/backupSentences.ts` | `110-112` | `114-121` (photos-only 119, generic 121) |
| `src/domain/backupArchive.ts` | `1075-1077` | `1153-1155` (missing count 1089) |
| `src/components/hub/useHubImportActions.ts` | `396` | `395` |
| `src/components/external-importer/useExternalImporterBindings.tsx` | `90-115` | `115-121` |

**Checks on this docs commit.** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:gates`, `git diff --check`.
