SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fresh-eyes read — findings second pass, batch 1 state page, 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/findings-second-pass-1-2026-12-18.md`](../state/findings-second-pass-1-2026-12-18.md)
(all 620 lines) on fresh `origin/main` `047965419`
(`047965419b7d195293d45e2b4dde8f2faa8d8590`), fetched 2026-12-18. I checked the header counts
and all 14 verdict rows against the findings files and PART 2, every findings path at the tip,
every cited line and section ref against the real file, the 24 commit hashes and the merge it
names, the page's own landing commit and merge, both README rows and the wire entry. No
state page, findings file, plan, README or code file was edited by hand in this read; this findings
page, the two README findings rows and the wire entry were added. The commit hook also
regenerated `src/app/adminPlanRunSummary.ts:34` from `finishedToday: 4` to `finishedToday: 0` and
staged it in the landing commit; no plan file changed and `openSteps: 29` stayed at 29.

**Result: 7 breaks.**

**Fix status (2026-12-18, fix round on fresh `origin/main` `2c9f8c383`, commit `414c2788d`).** All 7 breaks are fixed in [`docs/agent/state/findings-second-pass-1-2026-12-18.md`](../state/findings-second-pass-1-2026-12-18.md): the page now records that `ea885b4aa` deleted `ABOUT_PANEL_PLAIN_WORDS_2026-12-15.md`, `IMPORT_RECEIPT_WORDS.md` and `HERD_WALK_FRESH_EYES_2026-12-17.md`, with 12 of the 14 table files remaining; verdicts now read KEEP 9, CARRIED 4, RETIRE 1, with `EMPTY_STATES_2026-12-15.md` and `ERROR_MESSAGES_2026-12-15.md` CARRIED by plan rows `EMPTY-STATES-1` (`docs/plans/workorder-after-tag-tidy.yaml:33`) and `ERROR-WORDS-1` (`:35`), and rows 2, 8 and 14 name the items carried by `IMPORT-EXPORT-HUB-WORDS-1` (`:31`) and `FIRST-IMPORT-COPY-1` (`:37`); the exporter labels ref is `:75-81`; the two hook paths now include `workspaceStore/`; the AnimalEditorModal path is `src/components/AnimalEditorModal.tsx` with current-tip lines 1429, 1476 and 1596 (the later `7e9daef1d` landing shifted the read-tip lines by four lines), and `weightInput.ts:32-38`; and the CAL, empty-fails, EMPTY_STATES, backup-destination and ImportMappingSection refs are corrected (`:39`, `41–55`, `72–82`, `:50-52`, line 100, `:88-91` is finding 4 wording not finding 3, and `:114`). Both README state rows (`docs/README.md`, `docs/agent/README.md`) now say the same true facts. The old wire entry is left as written history; a new wire entry notes this fix. The read below is kept as written and the break count stays 7.

| # | Page lines | What it says | What is true at `047965419` |
| --- | --- | --- | --- |
| 1 | 18–19, 34, 37, 463 | The 14 findings files stay where they are; rows 3 and 6 name their files; `HERD_WALK_FRESH_EYES_2026-12-17.md:55-57` confirms the seven Herd rows. | Three cited findings files are gone: `ABOUT_PANEL_PLAIN_WORDS_2026-12-15.md`, `IMPORT_RECEIPT_WORDS.md` and `HERD_WALK_FRESH_EYES_2026-12-17.md`. Only 12 of the 14 table files exist. Commit `ea885b4aa` (21:21:57Z, after this page landed) deleted all three. |
| 2 | 23, 35, 49–52, 184–236 | `EMPTY_STATES_2026-12-15.md` is KEEP; rows 21, 23, 24, 27, 32 and the two unreached notes have no carrier. | Plan row `EMPTY-STATES-1` at `docs/plans/workorder-after-tag-tidy.yaml:33`, added by `cd9e6e019` (20:41:52Z), covers every open item in the page's two suggestions. The verdict should now be CARRIED, not KEEP. |
| 3 | 23, 36, 49–52, 238–284 | `ERROR_MESSAGES_2026-12-15.md` is KEEP; the 28 remaining FAIL messages have no carrier. | Plan row `ERROR-WORDS-1` at `docs/plans/workorder-after-tag-tidy.yaml:35`, added by `cd9e6e019`, carries all 28. The verdict should now be CARRIED, not KEEP. |
| 4 | 33, 39, 45, 49–52, 104–170, 346–368, 556–590 | Rows 2, 8 and 14 say their open items have no carrier. | Plan rows at `docs/plans/workorder-after-tag-tidy.yaml:31,37` carry most of those items: the five Import / Export hub wording gaps (row 2), the finding 6/9 wording shared with file 2 (row 8), and the First-import copy items (row 14). Their KEEP verdicts still stand on the remaining owner questions (Formal Pedigree hint; findings 3 and 8; starter CSV and one-tap Merge), but the "no carrier" claims are stale. |
| 5 | 125, 154 | `docs/agent/state/exporter-labels-match-files.md:75-84`. | The file has 81 lines; the section is 75–81 (content 77–81). `:84` is past the end. |
| 6 | 255, 268, 274, 333 | Code refs in the ERROR table and section 7. | Two hook paths are wrong (`src/hooks/useStartupHydration.ts` and `src/hooks/useTaskCalendarActions.ts` are under `src/hooks/workspaceStore/`); `src/components/herd/AnimalEditorModal.tsx` does not exist (the file is `src/components/AnimalEditorModal.tsx`), and its cited lines 1472 and 1593 are `</div>`; Show Legs Won is at 1480 and Grand Champion # at 1600. Line 1433 is right in the real file (`Weight ({weightMeta.unitLabel})`), only the path is wrong. |
| 7 | 84–85, 203, 209–210, 353–354, 584 | Findings and state-page line refs. | `KEEPER_WALK_CALENDAR_AND_IMPORT` finding 12 is at line 82, outside the cited 72–81 (finding 6 ends at 55, outside 41–54); the hidden-module note is at `EMPTY_STATES` line 100, not 93 or 101; the dead-code cleanup sentence in `empty-fails` is at lines 50–52, not 57–59; `backup-destination-and-cold-store:88-91` is offload wording, not the finding 3 note; the mapping quote is at `ImportMappingSection.tsx:114`, not 111–113. |

**What matched.** The header table says KEEP 11, CARRIED 2, RETIRE 1, Total 14; the 14 rows match
those labels, and all 14 PART 2 headings match the table. The table files all existed on the
page's basis `36d610969`; the deleted row 3 and row 6 files had 111 and 194 lines there, the
row 6 line refs (`:33`, `:36`, `:39`, `:52`, `:65`, `:132-138`) and both decisions
(`decisions.json:1422`, `:1440`) are correct in that copy, and the row 3 `AboutModal.tsx`
headings still match. The seven Herd register rows and their evidence lines are right
(`humanAttentionRegister.ts:531/543`, `547/559`, `563/575`, `579/591`, `595/607`, `611/623`,
`627/639`), as is `decision-herd-search-copy` at `:611-626` (line 620 names the missing visible
label). The 24 other commit hashes the page names all exist and are ancestors of the tip;
`ed1650a88` is an ancestor of merge `4a6f1cc87`. The page's own landing `d2bc7b3ec` changed five
docs files and its merge `1b5afb6b0` has it as parent 2. Both README rows exist
(`docs/README.md:57`, `docs/agent/README.md:61`) and the wire entry is at
`docs/agent/team/wire/chats.md:306-311`. All other cited code and state line refs point at the
named content, including the compacted changed files `AnimalPhotoGallery.tsx` and
`useExternalImporterBindings.tsx`, and the ERROR table line numbers 244–328 all match their
S-numbers and rows.

**Citation notes (not counted separately).** Page line 84 says `Lines 39–40`, but the quoted
sentence is line 39 only (40 is blank). `weightInput.ts:33-38` uses the `POUNDS_OUNCES`
constant defined at line 32; the value is `pounds and ounces`. The plan row added at plan line
35 repeats the two wrong hook paths from the ERROR table.

**Not re-checked from the repo.** The browser walks and live-preview results recorded inside the
14 findings files were not re-run. The claim that four checks ran before the landing is a process
claim in the wire entry and was not re-run; the page's own claims about what it changed were
checked against `git show --stat d2bc7b3ec`. Carrier searches for the remaining KEEP rows
(`KEEPER_WALK_CALENDAR_AND_IMPORT`, `KEEPER_WALK_ANIMAL_RECORD`, `KEEPER_WALK_BREEDING_AND_KINDLING`,
`KEEPER_WALK_SETTINGS_AND_DEVICE_SETUP`, `KEYBOARD_AND_CONTROL_NAMES`, `LOW_END_ONBOARDING`) were
spot-checked against the plan, decisions, register and state pages, not exhaustively re-searched
across every tag-readiness/wire/ask file.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `047965419b7d195293d45e2b4dde8f2faa8d8590` on 2026-12-18, after
`git fetch origin main`. The target page is 620 lines, sha256
`ff1df00a842a2a8004fc10cdcf7eaa1973cd848ce13cdbe71b0e93debcbbba63`, unchanged since `d2bc7b3ec`
(`docs(state): add findings retirement second pass batch 1`, 2026-12-18T18:45:28Z), merged by
`1b5afb6b0` (18:47:28Z, parents `d2c05e4fd` and `d2bc7b3ec`). The stated basis `36d610969` is
an ancestor of the tip. Checks used `git show`, `git diff`, `git merge-base --is-ancestor`,
line-numbered files and path/line scripts over the page, the 14 table files, cited state pages,
plans, decisions, register, source and tests. No edits were made by hand to the target page, any
findings file, plan, source, test, README (except the new rows) or register. The pre-commit hook
regenerated `src/app/adminPlanRunSummary.ts:34` (`finishedToday` 4 to 0) and staged it with this
read; that generated file is the only source diff in the landing commit.

### Break 1 — three cited findings files do not exist at the tip (page lines 18–19, 34, 37, 463)

At `047965419`:

| Cited at page line | Path | State at tip |
| --- | --- | --- |
| 34 (row 3, RETIRE) | `docs/agent/findings/ABOUT_PANEL_PLAIN_WORDS_2026-12-15.md` | missing |
| 37 (row 6, CARRIED) | `docs/agent/findings/IMPORT_RECEIPT_WORDS.md` | missing |
| 463 | `docs/agent/findings/HERD_WALK_FRESH_EYES_2026-12-17.md` | missing |

`git show --name-status ea885b4aa` (`docs(findings): retire 151 confirmed findings files`,
2026-12-18T21:21:57Z) lists `D` for all three. Only 12 of the 14 verdict-table files remain in
`docs/agent/findings/`; `docs/agent/findings/` no longer holds row 3 or row 6. The page's line
19 "The 14 findings files stay where they are until the owner decides on each verdict" is false
at the tip. At the page's basis `36d610969` the files existed (111, 194 and 148 lines): row 6's
quoted lines 33, 36, 39, 52, 65 and 132–138 and both `decisions.json` rows were correct in that
copy, and the seven Herd rows' `HERD_WALK_FRESH_EYES` evidence path was valid there. The later
deletion, not the landing commit, removed them; `git show --stat d2bc7b3ec` touches only five
`docs/` files and deletes nothing, so the wire and README "no deletion" statements are true of
that pass.

### Break 2 — `EMPTY_STATES` KEEP verdict is stale after `EMPTY-STATES-1` plan row (page lines 23, 35, 49–52, 184–236)

Plan row

`docs/plans/workorder-after-tag-tidy.yaml:33` — `[TODO] PHASE B — Empty states and dead copy (EMPTY-STATES-1)`

was added by `cd9e6e019` at 20:41:52Z, after this page landed. It names the five empty-state
items (Economics/Mileage/Settings cards at `LedgerTab.tsx`, `MileageTaxPanel.tsx`,
`CalendarSection.tsx`), the dead sentence in `PairingLoggerSection.tsx:127` and the Shows picker
in `ShowsScreen.tsx:725`, and cites `docs/agent/findings/EMPTY_STATES_2026-12-15.md`. That covers
every open item in page lines 186–236. "no plan row ... holds them" (lines 49–50) and row 4's
KEEP verdict (lines 23, 35) are no longer true; the row should now read CARRIED (KEEP 10,
CARRIED 3 in the four-row view, or see Break 3).

### Break 3 — `ERROR_MESSAGES` KEEP verdict is stale after `ERROR-WORDS-1` plan row (page lines 23, 36, 49–52, 238–284)

`docs/plans/workorder-after-tag-tidy.yaml:35` is the `[TODO] PHASE B — Error message words
(ERROR-WORDS-1)` row, also added by `cd9e6e019`. Its text is the page's suggested row (lines
278–284): the 28 remaining FAIL messages on `ERROR_MESSAGES_2026-12-15.md`, with the same
plain-words conditions and the `src/App.tsx` boot lock for S15, and its code list repeats the
page's message files. All 28 open FAIL messages therefore have a plan carrier, so row 5's KEEP
verdict and "28 open FAIL messages have no carrier" (lines 36, 256) are stale; it should now be
CARRIED. With Breaks 2 and 3, the header counts at lines 23–25 (11 KEEP / 2 CARRIED / 1 RETIRE)
no longer describe the tip; the table still matches its own 14 row labels.

### Break 4 — rows 2, 8 and 14 still say "no carrier" where later plan rows carry the items (page lines 31–45, 104–170, 346–368, 556–590)

| Plan row at `docs/plans/workorder-after-tag-tidy.yaml` | Added by | What it now carries from this page | Effect on verdict |
| --- | --- | --- | --- |
| line 31 — `IMPORT-EXPORT-HUB-WORDS-1` | `cd9e6e019` | Row 2 items 1–5: `Load .SQLITE File` rename/helper, warning words and safety-copy location, Handover Pack/Exporters intro and schema footer, merge card wording/matched photo, backup-button line; code refs match page lines 107–130 and include `HubImportsPanel.tsx:380,546,573-578,629-641`, `ExportersSection.tsx:124-125,347-355`, `HubHeader.tsx:163`, `collectionBackupImportActions.ts:106-108`, `importedAnimalCompleteness.ts:154-155`. Also carries row 8 finding 6 residual (`animal(s)`, `net -1`) and finding 9 (`arch`/`dup·sex·health`/`net ±N`/`Skipped … duplicate ids`) through its matching code refs. | Row 2 stays KEEP only on the Formal Pedigree hint (page lines 124–125, 153–154; findings line 322); its "five wording gaps still stand with no carrier" (line 33) and items 1–5 heading are stale. Row 8 stays KEEP on findings 3 and 8; its "findings 6 (rest) and 9" parts (lines 39, 356–368) are stale. |
| line 37 — `FIRST-IMPORT-COPY-1` | `cd9e6e019` | Row 14 plan suggestion lines 612–620: starter-file visible line, Merge/Restore plain sentences, `Universal Pedigree / Spreadsheets`, 11-of-15 notice, `HerdBoss`, sticky download notice, raw mapping list, lifecycle words; code refs match lines 562–590. | Row 14 stays KEEP only if the owner question (starter CSV 3 examples / one-tap Merge confirm) and item 5 receipt wording have no carrier; row 14's "rest of the import-flow copy has no carrier" (line 45) and items 1–4, 7–9 under "Open items without a carrier" are stale. |

Page lines 49–52 ("Eleven files stay as KEEP. Their open items have no plan row ...") and the
"Open items without a carrier" headings at lines 106, 186, 240, 348 and 558 are therefore wrong
for the plan-row-covered entries. Rows 1, 7, 9, 11, 12 and 13 were left for the owner register
in `docs/agent/state/findings-keep-homes-2026-12-18.md` and still have no carrier at the tip.

### Break 5 — out-of-range state-page ref (page lines 125, 154)

`docs/agent/state/exporter-labels-match-files.md` is 81 lines. Lines 75–81 are:

- 75: `### Left for Kim (wording, not correctness)`
- 77–78: the walk's `Formal Pedigree (.HTM — print to PDF)` hint was not added
- 79–81: the animal page's own button and print-photo toggles still read `.HTM / PDF`

The cited `:75-84` runs past the end. The same out-of-range ref was already reported in the
keep-homes fresh-eyes read; this page is its source.

### Break 6 — wrong source paths and stale animal-editor lines (page lines 255, 268, 274, 333)

| Page line | Cited ref | Real path at tip | What is at the cited line |
| --- | --- | --- | --- |
| 255 | `src/hooks/useStartupHydration.ts:488` | `src/hooks/workspaceStore/useStartupHydration.ts:488` | recovery message using `result.recoverySource`; cited path does not exist |
| 268 | `src/hooks/useTaskCalendarActions.ts:166` | `src/hooks/workspaceStore/useTaskCalendarActions.ts:166` | Google Calendar connect failure sentence; cited path does not exist |
| 274 | `src/components/herd/AnimalEditorModal.tsx:1472,1593` | `src/components/AnimalEditorModal.tsx` | cited path does not exist; in the real file 1472 and 1593 are `</div>`, `Show Legs Won` is at 1480 and `Grand Champion #` at 1600 |
| 333 | `src/components/herd/AnimalEditorModal.tsx:1433` | `src/components/AnimalEditorModal.tsx:1433` | cited path does not exist; the line content (`Weight ({weightMeta.unitLabel})`) is right in the real file |

The plan row at `docs/plans/workorder-after-tag-tidy.yaml:35` repeats the two wrong hook paths.

### Break 7 — wrong or partial findings/state line refs (page lines 84–85, 203, 209–210, 353–354, 584)

| Page line | Cited ref | What the file actually has | Correct ref |
| --- | --- | --- | --- |
| 84–85 | `KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md` findings 1–6 `lines 41–54`; findings 8, 11, 12 `lines 72–81` | finding 6 ends at line 55; finding 12 is at line 82, one line after the range | 41–55 and 72–82 (or 78, 81, 82 individually) |
| 203 | `docs/agent/state/empty-fails-2026-12-15.md:57-59` | 57–59 are entry-chunk size figures; the dead-code cleanup sentence is at lines 50–52 | `:50-52` |
| 209–210 | `EMPTY_STATES_2026-12-15.md` "page lines 93, 101" for hidden Economics/Reports/youth books | 93 is table row 19 (report catalogue search), 101 is blank; the hidden-module sentence is line 100 | `:100` |
| 353–354 | `docs/agent/state/backup-destination-and-cold-store-2026-12-15.md:88-91` as the "only note" on finding 3 (sire stub / dangling breeding reference) | 88–91 are offload toast/unsupported notice and offload-prompt wording (stub-count removal); the page never mentions finding 3, breeding, sire or dangling references | no finding 3 note exists there |
| 584 | `src/components/external-importer/ImportMappingSection.tsx:111-113` for "You can change any column mapping before merging." | 111 is the end of the mapped-columns line, 112 closes the div, 113 opens `<p>`; the quoted sentence is line 114 | `:114-115` |

### Other checks and non-breaks

- **Header and summary counts.** Table lines 21–26: KEEP 11, CARRIED 2, RETIRE 1, Total 14.
  Table rows lines 32–45: KEEP 1, 2, 4, 5, 7, 8, 9, 11, 12, 13, 14; CARRIED 6, 10; RETIRE 3 —
  14 rows, counts match. PART 2 section headings lines 68, 104, 171, 184, 238, 287, 294, 346,
  403, 448, 471, 498, 527, 553 all match the row verdicts.
- **All cited commits.** The 24 non-basis hashes (`1cd90fcc5`, `27ef18780`, `90333f2e4`,
  `64237bed2`, `31ab4995c`, `1b8780287`, `623d25c66`, `c21c7643e`, `c1aca85a4`, `89fe8a338`,
  `c2c73cac5`, `25118047a`, `1c370fd04`, `a0772bace`, `90d2e8040`, `ed1650a88`, `4a6f1cc87`,
  `02379da63`, `41e014e2e`, `36f508d20`, `715f70dfd`, `244c7005e`, `1686e61c1`, `7fc07a4e6`)
  exist and are ancestors of `047965419`; `git merge-base --is-ancestor ed1650a88 4a6f1cc87`
  returns 0.
- **Landing and files touched.** `d2bc7b3ec` changed only `docs/README.md`,
  `docs/agent/README.md`, the page, `docs/agent/team/wire/INDEX.md` and
  `docs/agent/team/wire/chats.md` (5 files), matching page lines 60–62 and the "no findings
  file edited, no source change, no deletion" sentence for that landing. Merge `1b5afb6b0` has
  parents `d2c05e4fd` and `d2bc7b3ec`.
- **README and wire.** Rows at `docs/README.md:57` and `docs/agent/README.md:61` carry the same
  KEEP 11 / CARRIED 2 / RETIRE 1 counts and the no-findings/no-source/no-deletion wording for
  the job. `docs/agent/team/wire/chats.md:306-311` is the entry (heading 306, Did 308, Ref 309,
  Do not repeat 310, Chat 311), and `d2bc7b3ec` updated `INDEX.md`. No README or wire text
  repeated the deleted-file claim.
- **Findings refs checked.** CAL caveat 105–108 and findings lines 39, 41–55, 71–82; Import /
  Export findings lines 56–58, 155–191 (line 191 says warning wording remains open), 251–277,
  279–341 (line 322 hint), 342–400; EMPTY rows and lines 104, 106, 107, 110, 131, 46, 66, 96;
  ERROR header 25–29 (95 named, 29 FAIL: 8 browser + 21 source) and every line number 244–328;
  Animal Record lines 61, 82, 91, 280–296; Backup lines 311–316, 336–339, 347–350, 352–355,
  357–363; Breeding lines 63–67, 68–77, 78–83, 84–89; Herd findings lines 27–39, 40–49, 50–59,
  60–87, 88–98, 99–107, 108–117, 118–130; Settings lines 51–63 and 138; Keyboard lines 138,
  141–188; Low-End lines 12–18, 30–37, 39–59, 61–71, 73–75, 81; New Keeper items at lines 22,
  28, 34, 40, 46, 52, 58, 64, 70, 76, 82. All point at the claimed sections except Break 7.
- **Code and state refs checked.** All other refs match current content: e.g.
  `CalendarSection.tsx:199-221` and `:827-837`, `LedgerTab.tsx:300,494,556`,
  `MileageTaxPanel.tsx:543`, `PairingLoggerSection.tsx:127`, `ShowsScreen.tsx:725`,
  `AnimalProfileView.tsx:911`, `reportGenerators.ts:192`, `EconomicsHeaderBar.tsx:210`,
  `HubImportsPanel.tsx:380,546,573-578,629-641` and `:243-252,426-428`, `HubHeader.tsx:163`,
  `ExportersSection.tsx:124-125,347-355`, `backupVaultMerge.ts:987` and `:333-360,487-488`,
  `HubImportsPanel.tsx:641`, `WipedStorageRecoveryModal.tsx:320,463`,
  `LitterOutcomeModal.tsx:372,412`, `BreedingLedgerSection.tsx:186-190`,
  `useBreedingBindings.tsx:744,258-264`, `SpeciesDashboardScreen.tsx:400-407`,
  `SpeciesBreedingsBlock.tsx:134-135`, `InstallTapNotice.tsx:15`,
  `BackupInstallShortcutsSection.tsx:215`, `useSettingsSyncBindings.tsx:472`,
  `browserRuntimeSurfaces.ts:440`, `DeviceCapabilityCard.tsx:594`,
  `deviceCapability.ts:299-300`, `GettingStartedScreen.tsx:116,546-552,621-624`,
  `ImportMappingSection.tsx:114`, `ImportPreviewSection.tsx:152`, `ImportReviewSection.tsx:82`,
  `ImportCommitSection.tsx:66`, `ExternalImporterPanel.tsx:63-88`,
  `useExternalImporterBindings.tsx:115,721,727-729`, `csvColumnMapper.ts:466`,
  `csvStarterTemplate.ts:126`, and the state-page refs at
  `fix-kindling-empty-and-backup-restored-status.md:129-132`,
  `backup-destination-and-cold-store-2026-12-15.md:16-27,21-25` (and 88–91 for finding 4, not
  finding 3), `empty-fails-2026-12-15.md:50`, `fix-import-counts-2026-12-14.md:18-35`,
  `restore-preview-shows-and-named-drops-2026-12-15.md:36-45,48-62`,
  `breeding-kindling-fixes-2026-12-15.md:66-72`, `herd-walk-2026-12-15.md:18-27`,
  `fix-keeper-walk-settings-2026-12-15.md:14-30,15-16,41`, `a11y-names-2026-12-15.md:21-25`,
  `keyboard-skip-and-escape-2026-12-15.md:12-34,110`,
  `fix-finding-5-first-screens-2026-12-15.md:19-20`,
  `csv-review-one-button-2026-12-16.md:16-25`.
