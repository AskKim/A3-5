SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fresh-eyes read — findings-keep-homes state page, 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/findings-keep-homes-2026-12-18.md`](../state/findings-keep-homes-2026-12-18.md)
(all 339 lines) on fresh `origin/main` `c6f81b037`
(`c6f81b037570564c6f16af452930c34200106f88`), fetched 2026-12-18. I checked the counts (16 plan
rows added, 28 KEEP files, 17 left for Kim or Bea, 5 PLAN ROW + LEFT, 12 LEFT only, 11 PLAN ROW
only), every one of the 28 KEEP file paths, the 16 plan row ids, titles, wording and the 13-to-29
row count change in `docs/plans/workorder-after-tag-tidy.yaml`, the
`src/app/adminPlanRunSummary.ts` change and every other file the page names, the suggested wording
under **Left for Kim or Bea (owner register)** against the second-pass pages and cited findings
files, every line ref, the two README rows, the wire entry, and the commit and merge hashes. No
state page, findings file, plan, README, code or register was edited in this read.

**Result: 3 breaks.**

**Fix status (2026-12-18, fix round on fresh `origin/main` `0ceac9e4a`, commit `054b1b376`).** All 3 breaks are fixed in [`docs/agent/state/findings-keep-homes-2026-12-18.md`](../state/findings-keep-homes-2026-12-18.md): lines 20–22 and 196–198 now say no findings file, batch page or `src/domain/humanAttentionRegister.ts` was edited and name `src/app/adminPlanRunSummary.ts:98` (`openSteps` 13 to 29), and **Files touched** (lines 335–342) lists that file; the 22 second-pass page line refs are corrected to the ranges in the PART 2 table (line 247 now separates findings lines 141–188 from second-pass lines 502–508); and the exporter labels ref at lines 69 and 217 is now `:75-81`. Both README state rows (`docs/README.md:37`, `docs/agent/README.md:45`) now say the same true facts. The old wire entry (`chats.md:82-87`) is left as written history; a new wire entry notes this fix. The read below is kept as written and the break count stays 3.

| # | Lines | What it says | What is true | Proof |
| --- | --- | --- | --- | --- |
| 1 | 20–21, 195–196, 333–339 | No findings file, batch page, code file or `src/domain/humanAttentionRegister.ts` was edited; the **Files touched** list names seven files. | Commit `cd9e6e019` also changed `src/app/adminPlanRunSummary.ts:98` from `openSteps: 13` to `openSteps: 29`, because the after-tag plan rose from 13 to 29 `[TODO]` rows. That is a code file, and **Files touched** omits it. The 10-to-13 `openSteps` change was the earlier NEEDS commit `f6c20beb4`, not this job. Both README rows (`docs/README.md:31`, `docs/agent/README.md:44`) and the wire entry (`docs/agent/team/wire/chats.md:82-87`) repeat the false \"no code changed\" sentence. | `git show --stat cd9e6e019` (8 files, `src/app/adminPlanRunSummary.ts | 2 +-`); its diff `- openSteps: 13` / `+ openSteps: 29`; `grep -n openSteps src/app/adminPlanRunSummary.ts` (line 98 is 29); `grep -c '[TODO]'` on the plan before (`cd9e6e019^`) is 13 and now 29. |
| 2 | 206, 218, 228, 233, 240, 245, 248, 251–252, 265, 268, 272, 277, 293, 298, 301, 304, 307, 311, 318, 321, 327, 330 | The **Source suggestion at page lines ...** refs into the three second-pass pages. | 22 refs are wrong or partial: several point at a different file's section (for example `finding-second-pass-2` lines 133–134 point at WINDOWS_SHELL, not TAP_TARGETS), some omit the quote lines they cite, and line 245 mixes findings-file lines 141–188 with second-pass lines 502–505. The full table is in PART 2. | Second-pass pages 1, 2 and 3 line-numbered; see the table below. |
| 3 | 68, 215 | The Formal Pedigree print-to-PDF hint is at `docs/agent/state/exporter-labels-match-files.md:75-84`. | That file has 81 lines, so `:84` is past the end. The section **Left for Kim (wording, not correctness)** is lines 75–81 (content lines 77–81). The ref was copied from the second-pass page and is out of range. | `wc -l docs/agent/state/exporter-labels-match-files.md` (81); `nl -ba` lines 74–81. |

**What matched.** The 28 KEEP files are exactly the 11 + 7 + 10 KEEP files of the three
second-pass pages, and all 28 exist. The table verdicts are right: 12 LEFT, 5 PLAN ROW + LEFT,
11 PLAN ROW; all 17 LEFT items are listed under **Left for Kim or Bea**. The plan added 16 rows
(13 to 29 `[TODO]` rows), and all 16 titles and ids exist once, before `constraints:`, each
with its findings file path; `EMPTY_STATES_2026-12-15.md` combines both suggestions in one row.
The quoted wording under **Left for Kim or Bea** matches the second-pass suggestions, including
the CSV_IMPORT plan-row parenthetical; `CSV_IMPORT_CLICKS` findings lines 88–91 and 384–387
support the owner question, the 17 and 23 pair counts match the two ONE_THING files, and the
ICS ids and the `guard.js`, `useSnapshotReload.ts`, `CalendarSection.tsx`, `DeviceCapabilityCard.tsx`,
`deviceCapability.ts` and `browserRuntimeSurfaces.ts` refs point at the named content. The
`openSteps` count is now 29 and matches the 29 plan rows. Both README rows exist (state-page
rows in `docs/README.md:31` and `docs/agent/README.md:44`), and the wire entry is at
`docs/agent/team/wire/chats.md:82-87`. The page names no commit or merge hash for its own landing;
its basis `cda1781f5` is in main's history, and the landing commit `cd9e6e019` was merged by
`ba4b06630`.

**Citation notes (not counted as separate breaks).** Ranges that include the whole suggestion
but also a heading, blank line or neighbouring line are at lines 236 (425–447 includes 427–446),
261 (69–71 includes 70–71), 286 (371–373 includes 372–373), 296 (132–135 includes quote
133–135) and 314 (342–345 includes quote 345); lines 282 (252–253) and 257 are exact. Inside the
quoted wording, `SLOW_SAVE_LOADED_STORE_2026-12-16.md:79-89` contains the 1.5 s and 1.4 s numbers
but the 3.2–3.4 s clause continues at lines 90–91; `STANDING_CHECK_COSTS_2026-12-16.md:171-205`
stops mid-sentence in the third proposal, which ends at lines 206–210. Both refs were copied
from the second-pass page.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `c6f81b037570564c6f16af452930c34200106f88` on 2026-12-18, after
`git fetch origin main`. The page is 339 lines and unchanged since `cd9e6e019`
(`docs: add homes for 28 KEEP findings files`, 2026-12-18T20:41:52Z), parent `a3affb5da`
(2026-12-18T20:29:52Z), merged by `ba4b06630` (2026-12-18T20:43:09Z, parents `df9088489` and
`cd9e6e019`). The page names no other commit or merge hash; its stated basis `cda1781f5`
(2026-12-18T20:23:00Z) is an ancestor of `origin/main`. Checked with `git show --stat`,
`git show`, `git diff`, `git merge-base --is-ancestor`, `git log`, file line counts and scripts
over the three second-pass pages, the 28 findings files, the plan, both READMEs, the wire, and
the named code and state files. No source, plan, findings, README, wire or state page was
edited in this read; only this findings page, both READMEs' findings rows and the wire entry
were added.

### Break 1 — false "no code file edited" and missing file in **Files touched** (page lines 20–21, 195–196, 333–339)

`git show --stat cd9e6e019` lists eight files:

```
 docs/README.md                                     |   1 +
 docs/agent/README.md                               |   1 +
 docs/agent/state/REMAINING_WORK.md                 |   4 +-
 docs/agent/state/findings-keep-homes-2026-12-18.md | 339 ++++++++++++++++++++++
 docs/agent/team/wire/INDEX.md                      |   2 +-
 docs/agent/team/wire/chats.md                      |   7 +
 docs/plans/workorder-after-tag-tidy.yaml           |  32 ++
 src/app/adminPlanRunSummary.ts                     |   2 +-
```

The diff for `src/app/adminPlanRunSummary.ts` is at line 98:

```diff
-    openSteps: 13,
+    openSteps: 29,
```

That is a code file under `src/` changed by the same commit, so "No findings file, batch page,
code file or `src/domain/humanAttentionRegister.ts` was edited" (line 20–21), "No findings file,
batch page, code or `src/domain/humanAttentionRegister.ts` was edited" (line 195–196) and the
**Files touched** list (lines 333–339) are wrong or incomplete. The plan had 13 `[TODO]` rows
before `cd9e6e019` and 29 after (+16), so the `openSteps` update is genuine. The 10-to-13
`openSteps` change named in this chat's brief belongs to the earlier NEEDS job `f6c20beb4` and
is not part of this page or commit. The false "no code ... changed" claim is repeated in
`docs/README.md:31`, `docs/agent/README.md:44` and the wire entry at
`docs/agent/team/wire/chats.md:82-87` ("no findings, batch page, code or register changed"), and
in the commit subject body.

### Break 2 — wrong second-pass page line refs (page lines 206–330)

The second-pass pages' suggested-row blocks are fixed on fresh main. The page's PART 2 cites
these line ranges for them:

| Page lines | Cited second-pass range | What sits there on fresh main | Correct suggestion block |
| --- | --- | --- | --- |
| 206 | `findings-second-pass-1` 97–100 | blank 97, heading 98, blank 99, only first quote line 100 | 98–102 (quote 100–102) |
| 218 | `findings-second-pass-1` 228–234 | tail of first quote 228–230, bullet 232, first line of second quote 234 | 222–236 |
| 228 | `findings-second-pass-1` 339–343 | block 339–344; misses final quote line 344 | 339–344 |
| 233 | `findings-second-pass-1` 391–398 | mid-first quote through third bullet label | 386–401 |
| 240 | `findings-second-pass-1` 490–493 | blank 490, end of prior bullet 490–491, heading 492, blank 493; quote at 494–496 omitted | 492–496 |
| 245 | `findings-second-pass-1` 519–522 | prior finding text 519–521, heading 522; quote at 524–525 omitted | 522–525 |
| 245 | `page lines 141–188 and 502–505` | 141–188 are lines in `docs/agent/findings/KEYBOARD_AND_CONTROL_NAMES_2026-12-15.md` (196 lines), not the second-pass page; the SP1 bullet is 502–508 | SP1 502–508; findings 141–188 |
| 248 | `findings-second-pass-1` 546–552 | heading 547, quote 549–553; misses line 553 (`deviceCapability.ts:299-300`) | 547–553 |
| 251–252 | `findings-second-pass-1` 613–620 | starts on quote line 2; misses line 612 (`First-import copy: ...`) | plan quote 612–620 (heading 610) |
| 265 | `findings-second-pass-2` 96–97 | blank 96, heading of next file (TAP_TARGETS) 97 | 94–95 |
| 268 | `findings-second-pass-2` 133–134 | WINDOWS_SHELL text ("...retire the findings file.") | 113–114 |
| 272 | `findings-second-pass-2` 169–170 | COUNTS_AFTER_STRESS text ("...retire the findings file.") | 151–152 |
| 277 | `findings-second-pass-2` 234–235 | DOC_IMAGE_REFS text (proof-screenshots audit) | 195–196 |
| 293 | `findings-second-pass-3` 107–110 | tail of OFFLINE quote 107–108, blank 109, next file heading 110 | 103–108 |
| 298 | `findings-second-pass-3` 160–161 | last two quote lines; misses quote line 159 (`Fold the Open / Close ...`) and heading 157 | 157–161 (quote 159–161) |
| 301 | `findings-second-pass-3` 201–204 | STANDING_CHECK suggestion, not SLOW_SAVE | 181–185 |
| 304 | `findings-second-pass-3` 219–227 | TWO_TABS safeguards/fixed text, not STANDING_CHECK | 199–204 |
| 307 | `findings-second-pass-3` 281–283 | DATABASE_MIGRATION text, not TWO_TABS | 232–236 |
| 311 | `findings-second-pass-3` 308–311 | middle/end of EVERY_SCREEN quote; misses heading and lines 306–307 | 304–311 (quote 306–311) |
| 318 | `findings-second-pass-3` 338–340 | owner-register bullet is 339 and its quote is 341; cited range ends at blank 340 | bullet 339, quote 341 |
| 321 | `findings-second-pass-3` 375–376 | blank 375 and plan-row bullet 376; quote is line 378 | bullet 376, quote 378 |
| 327 | `findings-second-pass-3` 371–373 | blank 371, owner-register bullet 372, blank 373; quote is line 374 | bullet 372, quote 374 |
| 330 | `findings-second-pass-3` 396–398 | blank 396, first two quote lines 397–398; misses 399–400 | 395–400 (quote 397–400) |

Ranges at lines 236 (425–447 for SP1 427–446), 261 (69–71 for SP2 70–71), 282 (252–253, exact),
286 (371–373 for SP2 372–373), 296 (132–135 for SP3 quote 133–135) and 314 (342–345 for SP3
heading 343 and quote 345) include the whole suggestion and are not counted.

### Break 3 — out-of-range state-page ref (page lines 68, 215)

`docs/agent/state/exporter-labels-match-files.md` has 81 lines. Lines 75–81 are:

- 75: `### Left for Kim (wording, not correctness)`
- 77–78: the walk's own suggestion was `Formal Pedigree (.HTM — print to PDF)` and was not added
- 79–81: the animal page's own button and print-photo toggles still read `.HTM / PDF`

The cited `:75-84` (lines 68 and 215 of the page, copied from second-pass-1 line 154) runs past
the end of the file. The hint is discussed at 75–81.

### Counts, plan rows and files checked

- **KEEP set and verdicts.** Second-pass-1 table lines 32–45 give 11 KEEP files;
  second-pass-2 line 24 lists 7; second-pass-3 table lines 32–45 gives 10 — 28 total. The
  state page table (lines 25–52) has the same 28 file names, all existing under
  `docs/agent/findings/`. Verdict counts in the table are 12 LEFT, 5 PLAN ROW + LEFT, 11 PLAN
  ROW; these match the PART 2 batch entries and the 17 bullets under **Left for Kim or Bea**.
- **Plan rows.** `git show cd9e6e019^:docs/plans/workorder-after-tag-tidy.yaml` has 13
  `[TODO]` rows; current main has 29 (+16). All 16 ids in the page exist once in the plan, all
  16 titles match, every added row ends with its `docs/agent/findings/<file>.md` source path,
  and the rows sit inside the `status` list before `constraints:`. `EMPTY-STATES-1` combines
  the two SP1 suggestions (lines 222–236) into one row. Paths named in the page for each row
  match the row text (`HubImportsPanel.tsx`, `ExportersSection.tsx`, `HubHeader.tsx`,
  `collectionBackupImportActions.ts`, `importedAnimalCompleteness.ts`, `LedgerTab.tsx`,
  `MileageTaxPanel.tsx`, `CalendarSection.tsx`, `PairingLoggerSection.tsx`,
  `ShowsScreen.tsx`, `useExternalImporterBindings.tsx`, `GettingStartedScreen.tsx`,
  `ImportPreviewSection.tsx`, `ImportReviewSection.tsx`, `PedigreeControlsPanel.tsx`,
  `PreviewToolbar.tsx`, `PrintPreviewModal.tsx`, `src/index.css`, `scripts/verify-a11y-targets.ts`,
  `PedigreeScreen.tsx`, `PedigreeCanvas.tsx`, `ImportCommitSection.tsx`, `REMAINING_WORK.md`,
  `docs/README.md`, the five `v4-engine-prep-set-*-of-5-*.md` plans, `public/boot/guard.js`,
  `BreedPicker.tsx`, `useSnapshotReload.ts`, `CalendarImportModal.tsx`,
  `SpeciesEditorModal.tsx`, `TasksScreen.tsx`, `calendarImportApply.ts`,
  `conflictResolver.ts`, `backupArchive.ts`, `pedigreeAppWiring.ts`, `HomeSpeciesScreen.tsx`,
  `UnifiedBackupVaultPanel.tsx`, `DialogShell.tsx`, and the Settings/editor/herd/hub/development/
  print-preview/Pedigree paths quoted in the page).
- **`openSteps` and derived pages.** `src/app/adminPlanRunSummary.ts:98` is `openSteps: 29`; the
  commit changed 13 to 29. `docs/agent/state/REMAINING_WORK.md` shows the after-tag plan at 29
  open rows and 89 open rows overall. The 10-to-13 change was `f6c20beb4` (the NEEDS job).
- **Suggested wording.** Each blockquote under **Left for Kim or Bea** matches the corresponding
  second-pass suggestion (normalized for line wrapping), including `CSV_IMPORT_CLICKS`'s plan-row
  parenthetical. Supporting findings facts checked: `ONE_THING_TWO_NAMES_2026-12-15.md` has the
  17 pairs, `ONE_THING_TWO_NAMES_2026-12-16.md` has the 23 pairs, `CSV_IMPORT_CLICKS` findings
  lines 88–91 and 384–387 state the current-vs-incoming owner question, and `ICS` findings lines
  43–54 have `ICS-RT-01` to `04`, `06`, `11`, `12`. Code/state line refs in the Left section
  point at the named content: `CalendarSection.tsx:199-221` (mode labels, border/tint only, no
  focus ring), `browserRuntimeSurfaces.ts:440` (`Open the app in Chrome or Edge.`),
  `DeviceCapabilityCard.tsx:594` (`3-Gen default` badge), `deviceCapability.ts:299-300`
  (`defaultGenerations = 5`), `guard.js:250-265` (recovery guard card), `useSnapshotReload.ts:281-305`
  (visibility catch-up hook). `SLOW_SAVE...:79-89` and `STANDING...:171-205` are near-complete
  refs as noted above.
- **README rows and wire.** `docs/README.md:31` and `docs/agent/README.md:44` carry the
  state-page row (the state tables, not the findings table); their text repeats the false "no
  code ... changed" claim. The wire entry is `docs/agent/team/wire/chats.md:82-87` with its
  `INDEX.md` update.

### Not re-checked

- The brief's process claims ("Casey's follow-up job", "one-row-per-file instruction", "each KEEP
  file's PART 2 entry was read for its suggested row(s)") are not repo facts; they were taken
  from the state page's own description and not independently re-run.
- The state page's statement that no findings file or batch page was edited is confirmed by
  `git show --stat cd9e6e019`; the finding files themselves were checked for existence, cited
  facts and counts, not re-read end to end.
