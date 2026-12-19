SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — findings retirement second pass, batch 1 (CHECK list, first 14)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

The sweep report `AskKim/staging` `staging/findings-retirement-sweep-2026-12-18/REPORT.md` put 41
old look-and-record walks on its CHECK list. This page is the second pass for the first 14 files
named there. Each file was read in full. Each open observation or undecided choice was checked on
fresh `origin/main` `36d610969` for a carrier: a row in `docs/plans/*.yaml`, a state page under
`docs/agent/state/`, a row in `docs/decisions/decisions.json`, a row in
`src/domain/humanAttentionRegister.ts`, a line in `docs/agent/TAG_READINESS_2026-12-14.md`,
`docs/agent/team/LANDED.md`, the wire, or code and tests that have since moved past it.

No findings file was edited and no source file was changed in this pass. At the pass basis
`36d610969`, all 14 table files existed; later commit `ea885b4aa` (2026-12-18 21:21:57Z)
deleted three cited findings files: `ABOUT_PANEL_PLAIN_WORDS_2026-12-15.md` (row 3),
`IMPORT_RECEIPT_WORDS.md` (row 6) and `HERD_WALK_FRESH_EYES_2026-12-17.md` (cited in
section 10). Only 12 of the 14 table files remain. The deleted files' rows and line refs below
are checked against the basis `36d610969` copy. Plan rows added later by `cd9e6e019` now carry
some items; the affected verdicts and sections note them. This page did not delete any file.

| Verdict | Count | Meaning |
| --- | --- | --- |
| KEEP | 9 | At least one open item still has no carrier. |
| CARRIED | 4 | Every open item has a named carrier. |
| RETIRE | 1 | No open item remains. |
| **Total** | **14** | |

### The 14 verdicts

| # | Findings file | Verdict | Why, in one line |
| --- | --- | --- | --- |
| 1 | `KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md` | KEEP | All six failed findings are fixed; one caveat is unrecorded: a tapped calendar row draws no focus ring. |
| 2 | `KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md` | KEEP | Six fixes landed; plan row `IMPORT-EXPORT-HUB-WORDS-1` (`docs/plans/workorder-after-tag-tidy.yaml:31`) now carries the five wording gaps; the Formal Pedigree hint still has no carrier. |
| 3 | `ABOUT_PANEL_PLAIN_WORDS_2026-12-15.md` | RETIRE | Records the landed rewrite `1cd90fcc5`; no open item; current `AboutModal.tsx` matches. File deleted at tip by `ea885b4aa`; checked in the basis copy. |
| 4 | `EMPTY_STATES_2026-12-15.md` | CARRIED | Rows 7, 18 and 26 fixed; plan row `EMPTY-STATES-1` (`docs/plans/workorder-after-tag-tidy.yaml:33`) now carries rows 21, 23, 24, 27, 32 and the two unreached-branch notes. |
| 5 | `ERROR_MESSAGES_2026-12-15.md` | CARRIED | 29 FAIL messages; row 05 is fixed; plan row `ERROR-WORDS-1` (`docs/plans/workorder-after-tag-tidy.yaml:35`) now carries the 28 open FAIL messages. |
| 6 | `IMPORT_RECEIPT_WORDS.md` | CARRIED | Three counts fixed; both owner questions ruled in `decisions.json` (`:1422`, `:1440`). File deleted at tip by `ea885b4aa`; checked in the basis copy. |
| 7 | `KEEPER_WALK_ANIMAL_RECORD_2026-12-15.md` | KEEP | Four findings fixed or moved past; typed-weight wording, remaining editor jargon and the Owner default have no carrier. |
| 8 | `KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md` | KEEP | Six findings and the old-format fixture closed; findings 3 and 8 have no carrier; plan row `IMPORT-EXPORT-HUB-WORDS-1` (`docs/plans/workorder-after-tag-tidy.yaml:31`) now carries findings 6 (rest) and 9. |
| 9 | `KEEPER_WALK_BREEDING_AND_KINDLING_2026-12-15.md` | KEEP | Findings 1–4 and 9–10 fixed; findings 5–8 have no carrier. |
| 10 | `KEEPER_WALK_HERD_2026-12-15.md` | CARRIED | All seven open findings are held by their own `decision-herd-*` register rows (`humanAttentionRegister.ts:531–639`). |
| 11 | `KEEPER_WALK_SETTINGS_AND_DEVICE_SETUP_2026-12-15.md` | KEEP | Findings 1, 2, 4 and 5–8 fixed; the desktop install hint and the Chrome/Edge wording have no carrier. |
| 12 | `KEYBOARD_AND_CONTROL_NAMES_2026-12-15.md` | KEEP | Findings 1–7 fixed; finding 8 is carried by `decision-herd-search-copy`; 20 unlabelled fields (findings 9–28) have no carrier. |
| 13 | `LOW_END_ONBOARDING_2026-12-15.md` | KEEP | Kim's five-point low-end direction and the `3-Gen default` badge mismatch have no carrier. |
| 14 | `NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-15.md` | KEEP | Item 6 carried and item 10 fixed; plan row `FIRST-IMPORT-COPY-1` (`docs/plans/workorder-after-tag-tidy.yaml:37`) now carries items 1–4 and 7–9; the owner question on the starter CSV and one-tap Merge confirm, and item 5 receipt wording, have no carrier. |

### What is left open

Nine files stay as KEEP, each with at least one open item that has no plan row, state page,
decision row, owner register row, tag-readiness line or code fix that holds it. PART 2 names
each remaining open item with its line refs and gives the one-line row wording to add when the
owner picks it up. Four files are CARRIED and one is RETIRE; no file was deleted in this pass.
Later, `ea885b4aa` deleted the row 3 and row 6 files and `HERD_WALK_FRESH_EYES_2026-12-17.md`,
and `cd9e6e019` added the plan rows named above.

State page fields:

- **Chat and plan:** Freebuff `freebuff/76ea3e02d5a6ef96ebe83198`; no plan claimed.
- **Done:** all 14 verdicts, with carriers and line refs.
- **In flight:** nothing.
- **Waits on:** Kim or the owner, to choose which KEEP items get a plan row or an owner-register row.
- **Files touched:** this page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md`.
- **Next exact step:** the same pass for the next CHECK names in the sweep report (files 15–28).

## PART 2 — FOR AI / DEVELOPERS

Method: each file in `docs/agent/findings/` was read in full on `origin/main` `36d610969`. Every
item marked open, left open, not fixed, FAIL, question, recommendation or Kim's call was matched
against the carriers named in PART 1. An item is CARRIED only when the carrier holds that item;
a nearby topic or a pointer back to the findings page is not a carrier. A fixed item was confirmed
by an ancestor commit and, where useful, current source or a state page.

### 1. `KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md` — KEEP

**Open item without a carrier**

1. Lines 105–108, caveat on finding 1: after a pointer click or tap the
   `Calendar Destination Mode` radio draws no `:focus-visible` ring; the page says "If the choice
   should be obvious after a tap, add a pointer-state ring." Still true:
   `src/components/settings-sync/CalendarSection.tsx:199-221` styles the selected row with border
   and tint only. No plan, state, decision, register or tag-readiness line names it.

**Stale page wording, not an open item**

- Line 39 says "the first four are fixed, the rest are open", while findings 1–6 (lines 41–55)
  and findings 8, 11, 12 (lines 72–82) are all marked fixed. Findings files are not edited in
  this pass.

**Fixed with proof**

- Findings 2–6 (`.ics` dialog focus, Escape, focus return, clean reopen, unreadable file):
  `27ef18780`; state page `docs/agent/state/fix-ics-dialog-focus.md`; current sentence
  `src/components/CalendarImportModal.tsx:780`.
- Findings 8, 11, 12 (hub tabs as a tab list, restore refusal focus, Pre-Restore Inspector
  confirm row and `Cancel` focus): `90333f2e4`; state page
  `docs/agent/state/fix-hub-tabs-and-restore-focus.md`.
- Findings 1 and 7 were Pass, and finding 13 is the crash-loop guard doing its job.

**Suggested row (owner register, `decisions` group)**

> Decide whether the Calendar Destination Mode rows get a pointer-state ring so a tapped choice
> shows a ring, not only the selected border and tint
> (`src/components/settings-sync/CalendarSection.tsx:199-221`).

### 2. `KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md` — KEEP

**Open item without a carrier**

- The Formal Pedigree "print to PDF" hint is Kim's call (line 322;
  `docs/agent/state/exporter-labels-match-files.md:75-81`) and has no decision or register row.

**Carried by plan row `IMPORT-EXPORT-HUB-WORDS-1`**

Plan row `docs/plans/workorder-after-tag-tidy.yaml:31`, added by `cd9e6e019`, covers items
1–5 below and the wording shared with section 8 findings 6 (rest) and 9.

1. Lines 56–58, 251–277: `Load .SQLITE File` hides that choosing a raw database replaces the
   whole workspace and cannot merge. Still true: `src/components/hub/HubImportsPanel.tsx:380`; no
   helper line beside it.
2. Lines 66–68, 155–191 (line 191: "warning label wording remains open"): Pre-Restore Inspector
   labels `arch`, `dup`, `sex`, `net -1` and `Integrity Checks` are technical, and the safety-copy
   sentence does not say where the copy lives. Still true:
   `src/components/hub/HubImportsPanel.tsx:546,573-578,629-641`; state page
   `docs/agent/state/fix-kindling-empty-and-backup-restored-status.md:129-132` says it remains as
   written on the walk page.
3. Lines 59–65, 279–341, exporters in `03 · Exporters`:
   - Handover Pack `.ZIP` sits under `travel only in the ZIP or SQLite backup`, reads "can keep or
     send", and is not restorable. Still true:
     `src/components/importExport/ExportersSection.tsx:124-125`,
     `src/domain/exporters/registry.ts:243-253`.
   - The developer footer `Extensible External Schema Registry` is still on the keeper screen:
     `ExportersSection.tsx:347-355`.
4. Lines 69–70, 193–225: merge result card says `Skipped 3 duplicate ids` and does not name the
   matched photo; toast says `UUID/Timestamp sync complete`. Still true:
   `src/hooks/workspaceStore/collectionBackupImportActions.ts:106-108`;
   `src/domain/importedAnimalCompleteness.ts:154-155`. Decision
   `2026-12-14-import-merge-button-prints-no-zero` (`docs/decisions/decisions.json:1440`) covers
   only the import button clause.
5. Lines 75–76, 342–400: backup photo wording is thin — tile reads
   `Preserved in .ZIP & full .JSON` and no visible line beside the backup buttons says what full
   `.JSON`, complete `.ZIP` and Database Only keep. `src/components/hub/HubHeader.tsx:163`.

**Fixed or moved past**

- Finding 1, backup status after restore: `64237bed2`; state page
  `docs/agent/state/fix-kindling-empty-and-backup-restored-status.md`.
- Export destination and keep-safe words: `31ab4995c`; state page
  `docs/agent/state/backup-destination-and-cold-store-2026-12-15.md:16-27`; current toast
  `src/components/hub/useHubBackupActions.ts:220,230`.
- Kindling empty export: `64237bed2`; Formal Pedigree heading and single extension: `1b8780287`
  (`docs/agent/state/exporter-labels-match-files.md`); local-date filenames: `623d25c66`
  (`docs/agent/state/exporter-filename-local-date.md`).
- `Try that file again` moved past by `docs/agent/state/fix-backup-directions-2026-12-14.md`;
  current sentence `src/components/hub/backupSentences.ts:58`.

**Suggested rows**

- Owner register (soft):

  > Decide whether the Formal Pedigree card carries a print-to-PDF hint
  > (`docs/agent/state/exporter-labels-match-files.md:75-81`).

- Plan row (keeper copy in the Import / Export hub) — landed as `IMPORT-EXPORT-HUB-WORDS-1`
  at `docs/plans/workorder-after-tag-tidy.yaml:31`:

  > Keeper copy in the Import / Export hub: rename `Load .SQLITE File` so it says it replaces the
  > workspace and add one line that it cannot merge; replace `arch`, `dup · sex · health`,
  > `net -1` and `animal(s)` with keeper words and say where the safety copy lives; use plain
  > words and name the matched photo on the merge card; show one line beside the backup buttons on
  > what full `.JSON`, complete `.ZIP` and Database Only keep; say Handover Pack is spreadsheets
  > only and not restorable, say `Complete Archive (.ZIP)` in the Exporters intro, and move the
  > `Extensible External Schema Registry` footer off the keeper screen
  > (`src/components/hub/HubImportsPanel.tsx:380,546,573-578,629-641`;
  > `src/components/importExport/ExportersSection.tsx:124-125,347-355`;
  > `src/components/hub/HubHeader.tsx:163`;
  > `src/hooks/workspaceStore/collectionBackupImportActions.ts:106-108`;
  > `src/domain/importedAnimalCompleteness.ts:154-155`).

### 3. `ABOUT_PANEL_PLAIN_WORDS_2026-12-15.md` — RETIRE

**Open items:** none.

This findings file is gone at the tip: `ea885b4aa` deleted it after this page landed. This
section was checked against the 111-line basis `36d610969` copy.

**Basis**

- The page records a completed rewrite in `1cd90fcc5` (an ancestor of `origin/main` `36d610969`).
- Current `src/components/AboutModal.tsx:112,123,134,148` carries the new headings
  `Your records stay on this device`, `No account or tracking`, `Backups you can keep` and
  `How this app works`.
- Lines 86–87 (the Pages deploy was red on unrelated tests) is an old deploy note, not an open
  choice or defect; the panel is on main.

### 4. `EMPTY_STATES_2026-12-15.md` — CARRIED

**Open items now carried by plan row `EMPTY-STATES-1`**

Plan row `docs/plans/workorder-after-tag-tidy.yaml:33`, added by `cd9e6e019`, names all five
empty-state items, the dead sentence and the Shows picker below and cites this findings file.

1. Row 21 (line 104): the ledger empty card says `No ledger entries match the current filter.`
   when no filter is set. Still true: `src/components/economics/LedgerTab.tsx:300`.
2. Row 23 (line 106): Per Litter margins empty gives no next step.
   `src/components/economics/LedgerTab.tsx:494`;
   `docs/agent/state/empty-fails-2026-12-15.md:50` says rows 23 and 24 were not touched.
3. Row 24 (line 107): Per Animal margins empty gives no next step.
   `src/components/economics/LedgerTab.tsx:556`.
4. Row 27 (line 110): Mileage empty card says `No mileage logs match the current filter.`
   `src/components/MileageTaxPanel.tsx:543`.
5. Row 32 (line 131): Settings calendar export with no dated tasks shows
   `0 open dated tasks available` and a disabled export button, with no why or next step.
   `src/components/settings-sync/CalendarSection.tsx:827-837`.
6. Not reached (line 46): dead sentence
   `No Master Task List chores are set up for this species yet.`
   (`src/components/breeding/PairingLoggerSection.tsx:127`);
   `docs/agent/state/empty-fails-2026-12-15.md:50-52` says it should be removed in a separate
   dead-code cleanup; plan row `EMPTY-STATES-1` now carries it.
7. Not reached (line 66): Shows archived-only Show String picker is unreachable because
   `src/components/ShowsScreen.tsx:725` passes `activeAnimals={animals}`; Shows is hidden in the
   keeper build.

Note: Economics, Reports and the youth-book modules are hidden in the keeper build (page line
100); the observations still stand for the day the modules return.

**Fixed**

- Rows 7, 18 and 26: `c21c7643e`; state page `docs/agent/state/empty-fails-2026-12-15.md`;
  current code `src/components/herd/AnimalProfileView.tsx:911`,
  `src/domain/reportGenerators.ts:192`,
  `src/components/economics/EconomicsHeaderBar.tsx:210`.
- Row 29 (`Unknown` tree slots) is a Pass and was not changed.
- Reports zero-species branch (line 96) is unreachable by design; the last species cannot be
  removed.

**Plan row landed as `EMPTY-STATES-1`**

- Economics, Mileage and Settings empty states:

  > Make the empty cards say why they are empty (not `match the current filter` when no filter is
  > set), give Per Litter and Per Animal margins a next step, and say why 0 open dated tasks are
  > available with the Tasks route (`src/components/economics/LedgerTab.tsx:300,494,556`;
  > `src/components/MileageTaxPanel.tsx:543`;
  > `src/components/settings-sync/CalendarSection.tsx:827-837`).

- Low-priority dead copy and Shows picker:

  > Remove the dead sentence `No Master Task List chores are set up for this species yet.`
  > (`src/components/breeding/PairingLoggerSection.tsx:127`) and stop passing the full herd as
  > `activeAnimals` in `src/components/ShowsScreen.tsx:725`.

### 5. `ERROR_MESSAGES_2026-12-15.md` — CARRIED

**Open items now carried by plan row `ERROR-WORDS-1`**

The page names 95 keeper-reachable error messages; 29 are FAIL (8 reached in a browser, 21 read
from source). One FAIL is fixed (row 05). Plan row `docs/plans/workorder-after-tag-tidy.yaml:35`
(`ERROR-WORDS-1`, added by `cd9e6e019`) carries all 28 remaining messages with the plain-words
conditions and the `src/App.tsx` boot lock for S15.
`decision-reports-mileage-export-error-presentation`
(`src/domain/humanAttentionRegister.ts:684-705`) covers one background-toast instance only, not
S9 or the rest.

| Ref | Line | Open message / defect | Current code |
| --- | --- | --- | --- |
| #17 | 244 | ZIP restore with a missing photo is silent | sentence only on cold-store merge (`src/domain/backupVaultMerge.ts:987`) |
| #18 | 245 | Photos-only ZIP at Restore gets the generic refusal | helpful error replaced at `src/components/hub/useHubBackupActions.ts:683-685` |
| #20 | 247 | Raw `SQLITE_IOERR` and device path reach the keeper | `src/hooks/useWorkspaceStore.ts:393-397` |
| #21, S8 | 248, 270 | `Compact photos in Import & Settings` names no real control | `src/hooks/useWorkspaceStore.ts:391`; `src/storage/crashLogger.ts:388` |
| #23–25 | 250–252 | Print-preview share/download/PDF failures show raw detail and `.HTM`/`.PDF` | `src/components/PrintPreviewModal.tsx:78-85` |
| S1, S2 | 263–264 | Recovery banners print recovery source / raw error | `src/hooks/workspaceStore/useStartupHydration.ts:488`; `src/storage/webSqliteAdapter.ts:688` |
| S9 | 271 | Background task toast prints the raw message | `src/storage/crashLogger.ts:396-397` |
| S12 | 274 | Update gate names `status.json` | `src/domain/upgradeGate.ts:161` |
| S15 | 277 | Backup canary warning prints the raw reason | boot-locked `src/App.tsx:1110` |
| S29–S32 | 291–294 | Photo gallery failures print `err.message` | `src/components/AnimalPhotoGallery.tsx:265-266,425,437,457` |
| S33, S35 | 295, 297 | `invalid file size reported`; `rational … limit` | `src/engine/primitives/sanitization.ts:81,93` |
| S37 | 299 | `Blocked empty backup export …` developer wording | `src/components/hub/useHubBackupActions.ts:199,261` |
| S38 | 300 | Export catch fallbacks print `err.message` first | `src/components/hub/useHubBackupActions.ts:235,298,388,451,479,770` |
| S39 | 301 | `Raw SQLite binary export is unavailable in fallback mode.` | `src/components/hub/useHubBackupActions.ts:469` |
| S41 | 303 | Backup vault actions print `err.message` first | `src/components/UnifiedBackupVaultPanel.tsx:102,116,130` |
| S47, S48 | 309–310 | Empty CSV and 12 MB limit use `rational` / `fix that row` | `src/engine/codecs/archiveAndCsvUtils.ts:443`; `src/components/external-importer/useExternalImporterBindings.tsx:115` |
| S50 | 312 | Exporter failure prints `err.message` first | `src/components/hub/useHubImportActions.ts:396` |
| S63 | 325 | iOS Home Screen refusals print the raw `msg` | `src/utils/webFileActions.ts:340,616` |
| S66 | 328 | Google Calendar connect failure appends the raw `msg` | `src/hooks/workspaceStore/useTaskCalendarActions.ts:166` |

**Fixed**

- Row 05 (line 232), `Record a show with a judge before adding a Grand Champion number.` with no
  way out in the keeper build: the field is gated on Shows in `c1aca85a4`
  (`src/components/AnimalEditorModal.tsx:1476,1596`), and `shows` is hidden in the keeper
  build (`src/app/moduleHiderIds.ts:98,194`); red-first proof in
  `src/components/__tests__/animalEditor.deep.render.test.tsx:262-280`. The row is reachable
  again only if Shows is switched on.

**Plan row landed as `ERROR-WORDS-1`**

> ERROR-WORDS-1: give the 28 remaining FAIL messages on
> `docs/agent/findings/ERROR_MESSAGES_2026-12-15.md` one plain sentence and a way out (no raw
> SQLite/browser text, no `.HTM`/`.PDF`/`rational` jargon, no `Compact photos in Import &
> Settings`, name a missing ZIP photo, send a photos-only ZIP at Restore to the Merge door),
> red-first test per sentence, keep the `src/App.tsx` boot lock for S15.

### 6. `IMPORT_RECEIPT_WORDS.md` — CARRIED

This findings file is gone at the tip: `ea885b4aa` deleted it after this page landed. Every
open item matched the 194-line basis `36d610969` copy; lines 33, 36, 39, 52, 65 and 132–138 were
correct in that copy.

1. Line 33, `Weights & Care Logs` showed `0`: fixed; `src/components/external-importer/ImportPreviewSection.tsx:124-131`
   counts the weights the preview holds and gives care logs their own number; state page
   `docs/agent/state/fix-import-counts-2026-12-14.md:18-34`.
2. Line 36, `& 0 Records` on the merge button and the two meanings of `Records`: fixed;
   `src/components/external-importer/ImportCommitSection.tsx:144-152` prints the records clause
   only when above zero; carried by decision `2026-12-14-import-merge-button-prints-no-zero`
   (`docs/decisions/decisions.json:1440`); state page `fix-import-counts-2026-12-14.md:22-33`.
3. Line 39, `Weights, Show Legs & Care Journal (0)` beside a stored weight: fixed;
   `src/components/herd/HerdCareJournal.tsx:172-173,184` now prints `N entries`; state page
   `fix-import-counts-2026-12-14.md:25,34`.
4. Line 52, Question 1 (should the merge button name weights): carried by the same decision
   `2026-12-14-import-merge-button-prints-no-zero` (`decisions.json:1440`).
5. Line 65, Question 2 (should a spreadsheet weight write a dated care-journal entry): carried by
   decision `2026-12-14-spreadsheet-weight-stays-on-the-animal` (`decisions.json:1422`): the
   weight stays on the animal as its current weight and does not become a dated entry.
6. Lines 132–138, the Herd Boss toast naming the same five weights twice: an observation, both
   numbers true, no choice asked.

### 7. `KEEPER_WALK_ANIMAL_RECORD_2026-12-15.md` — KEEP

**Open items without a carrier**

1. Finding 3 (lines 61, 280–285): the record shows `Weight 4 lb 8 oz` above
   `Weights, Show Legs & Care Journal (0 entries)` and `No care or weight entries yet.` The
   heading now names `entries` (`src/components/herd/HerdCareJournal.tsx:172-173,184`), but the
   typed-add choice is not ruled: write a dated journal row on save, or make the empty line name
   the stored weight. The decision `2026-12-14-spreadsheet-weight-stays-on-the-animal`
   (`docs/decisions/decisions.json:1422`) rules only imported spreadsheet weights. Current empty
   line `src/components/herd/HerdCareJournal.tsx:544`.
2. Finding 5 (lines 82, 290–293): remaining jargon — `Herd Status` values
   (`src/components/herd/AnimalEditorSections.tsx:380`), `Unknown / Foundation` parent options
   (`:1034,1045,1082,1093`) and `Ownership Classification` with `Owned / Reference / Outside`
   (`:436`).
3. Finding 6 (lines 91, 294–296): the `Owner` field is silently filled with the workspace name
   (`src/components/herd/HerdOverlays.tsx:271`); onboarding never says so.

**Fixed or moved past**

- Findings 1 and 2: `89fe8a338`; state page `docs/agent/state/save-fix-2026-12-15.md`.
- Finding 7 (blank Save message): `c2c73cac5`.
- Finding 4 (weight label vs unit picker): moved past by `25118047a`; `getWeightInputMeta` in
  `src/domain/models/weightInput.ts:32-38` gives `pounds and ounces`, printed at
  `src/components/AnimalEditorModal.tsx:1429`.
- Finding 5, `Show Legs Won`: hidden with Shows in `c1aca85a4`.
- The companion state page `docs/agent/state/animal-record-walk-2026-12-15.md` repeats the open
  list and says it waits on Kim; it is a pointer, not a row, and it is stale on findings 1, 2
  and 4.

**Suggested row (owner register, soft)**

> Decide the Add Rabbit form's plain words and defaults: give Herd Status and Ownership
> Classification a one-line meaning, say what `Unknown / Foundation` means, decide whether Owner
> keeps the workspace-name default, and whether the empty care-journal line names the stored
> weight instead of `No care or weight entries yet.`

### 8. `KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md` — KEEP

**Open items without a carrier**

1. Finding 3 (lines 311–316): offloading a sire named in a breeding keeps 0 Pedigree Reference
   stubs and leaves a dangling reference. Still true:
   `src/domain/backupVaultMerge.ts:333-360` walks only animal `sireId`/`damId` links, not
   `snapshot.breedings`; stubs are made at `:487-488`. No state page, decision or register row
   records finding 3; `docs/agent/state/backup-destination-and-cold-store-2026-12-15.md:88-91`
   is offload wording for finding 4, not finding 3.
2. Finding 8 (lines 347–350): both recovery cards say `explicitly choose Start Fresh` while no
   button says that; `src/components/WipedStorageRecoveryModal.tsx:320` and the button
   `Start Over with an Empty App` at `:463`.

**Carried by plan row `IMPORT-EXPORT-HUB-WORDS-1`**

Plan row `docs/plans/workorder-after-tag-tidy.yaml:31`, added by `cd9e6e019`, covers
findings 6 (rest) and 9:

- Finding 6 residual (lines 336–339): `animal(s)` at
  `src/components/hub/HubImportsPanel.tsx:641` and `net -1` at `:629-631`. The naming part was
  fixed by `1c370fd04` (`docs/agent/state/restore-preview-shows-and-named-drops-2026-12-15.md:48-62`).
- Finding 9 (lines 352–355): technical restore/merge words remain — `0 arch`,
  `dup · sex · health`, `net +5`, `Skipped 5 duplicate ids`; current
  `src/components/hub/HubImportsPanel.tsx:546-578,629-641` and
  `src/domain/importedAnimalCompleteness.ts:154-155`.

Findings 6 and 9 share the wording fix carried by `IMPORT-EXPORT-HUB-WORDS-1` under file 2.

**Fixed or resolved**

- Finding 1 (cold-store animals and photos missing from exports): `a0772bace`, `90d2e8040`;
  state page `docs/agent/state/backup-cold-store-export-2026-12-15.md`.
- Finding 2 (export destination and keep-safe copy): `31ab4995c`; state page
  `docs/agent/state/backup-destination-and-cold-store-2026-12-15.md:16-27`.
- Finding 4 (cold-store words and download button): `31ab4995c`; same state page (the stub-count
  part is finding 3).
- Finding 5 (Shows in the restore preview): `ed1650a88`, landed `4a6f1cc87`; state page
  `docs/agent/state/restore-preview-shows-and-named-drops-2026-12-15.md:36-45`; Shows stays
  hidden by module status.
- Finding 7 (ZIP README contents list): `a0772bace`; current
  `src/domain/backupArchive.ts:542,967`.
- Old-format fixture (lines 357–363): resolved by
  `docs/fixtures/edge-cases/22-legacy-v4-herd.json`, test
  `src/domain/__tests__/legacyV4FixtureRestore.test.ts` and state page
  `docs/agent/state/legacy-v4-backup-fixture-2026-12-15.md`.

**Plan row carried (no separate owner decision needed)**

- `IMPORT-EXPORT-HUB-WORDS-1`:

  > Settle the Pre-Restore Inspector and merge card words: `arch`, `dup · sex · health`,
  > `net ±N`, `animal(s)`, and `Skipped N duplicate ids`.

**Suggested rows (owner register)**

- `decision-cold-offload-breeding-sire-stub`:

  > Decide whether offloading a sire or dam named in a breeding keeps a Pedigree Reference stub or
  > shows a warning, so no breeding points at a missing animal.

- `decision-recovery-card-start-over-words`:

  > Match the recovery card sentence to its button: say `Start Over with an Empty App`, or rename
  > the button to `Start Fresh`.

### 9. `KEEPER_WALK_BREEDING_AND_KINDLING_2026-12-15.md` — KEEP

**Open items without a carrier**

1. Finding 5 (lines 63–67): the four count inputs fall out of line at 390. Still true:
   `src/components/breeding/LitterOutcomeModal.tsx:372,412`.
2. Finding 6 (lines 68–77): a re-edited litter lowered to 0 live / 0 stillborn hides its count
   line while the kit records already made stay in the herd. Current
   `src/components/breeding/BreedingLedgerSection.tsx:186-190`; the outcome save creates kits but
   never removes any. State page `docs/agent/state/breeding-kindling-fixes-2026-12-15.md:66-72`
   says this is not one of the four defects fixed there.
3. Finding 7 (lines 78–83): the pairing logger keeps both parents and the date after a successful
   save, so a second press would log the same pairing. Current
   `src/components/breeding/useBreedingBindings.tsx:744` (the submit handler clears notes, fee and
   quick names only; the parent and date states stay at `:258-264`).
4. Finding 8 (lines 84–89): `Upcoming Kindlings & Active Pairings` keeps listing a Kindled
   litter. Current `src/components/SpeciesDashboardScreen.tsx:400-407` includes `'Born'`, shown
   as `Kindled`; `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx:134-135`.

**Fixed**

- Findings 1–4: `02379da63`; state page `docs/agent/state/breeding-kindling-fixes-2026-12-15.md`.
- Findings 9–10: `41e014e2e`.

**Suggested rows (owner register)**

- `decision-kindling-count-row-390`:

  > Decide whether the four kindling count fields share one baseline at 390 or the Fostered label
  > gets shorter.

- `decision-kindling-zero-counts-keep-kits`:

  > Decide what lowering Live Born and Stillborn to 0 does to kit records already made and to the
  > ledger count line.

- `decision-pairing-logger-clears-after-save`:

  > Decide whether the pairing logger clears both parents and the date after a successful save.

- `decision-kindled-litter-under-upcoming`:

  > Decide whether a kindled litter with unweaned kits stays under `Upcoming Kindlings & Active
  > Pairings`, and what the heading says.

### 10. `KEEPER_WALK_HERD_2026-12-15.md` — CARRIED

All seven open findings have their own row in `src/domain/humanAttentionRegister.ts`; each row's
evidence names this findings file.

| Finding | Line in findings | Open item | Register row |
| --- | --- | --- | --- |
| 1 | 27–39 | bulk delete says "gone for good" while a stub stays in Archived, and the confirm step names nothing | `decision-herd-bulk-delete-honesty` (`:531`, evidence `:543`) |
| 2 | 40–49 | `Restore to Active` offered on an Active selection and reports success while nothing changes | `decision-herd-archive-restore-controls` (`:547`, evidence `:559`) |
| 3 | 50–59 | no way to mark an animal for sale in the keeper build | `decision-herd-for-sale-control-owner` (`:563`, evidence `:575`) |
| 7 | 88–98 | `Sort: Ear Tattoo / ID` puts blanks first; `Doe · · Active` double dot | `decision-herd-blank-sort-and-row-format` (`:579`, evidence `:591`) |
| 8 | 99–107 | `Viewing 1–17 of 55` is the virtual window, not the rows on screen | `decision-herd-virtual-window-footer` (`:595`, evidence `:607`) |
| 9 | 108–117 | search hint, accessible name and matched fields disagree; `Clear Search` clears text only | `decision-herd-search-copy` (`:611`, evidence `:623`) |
| 10 | 118–130 | backup alert pushes the Herd list below the fold at 390 | `decision-herd-backup-alert-above-list` (`:627`, evidence `:639`) |

The findings still match current code. The later walk file `HERD_WALK_FRESH_EYES_2026-12-17.md:55-57`
(148 lines at basis `36d610969`; `ea885b4aa` later deleted it) confirmed the same seven rows on
2026-12-17. Findings 4–6 (lines 60–87) are fixed in `36f508d20`;
state page `docs/agent/state/herd-walk-2026-12-15.md:18-27`.

Retirement note: each register row's `evidence` checks that this findings file contains the row
id. A later deletion must update those seven evidence entries in the same change or
`verify:human-register` will fail.

### 11. `KEEPER_WALK_SETTINGS_AND_DEVICE_SETUP_2026-12-15.md` — KEEP

**Open items without a carrier**

1. Finding 3 (lines 51–63): the install hint says "Home screen" on a Windows desktop browser
   (`src/components/InstallTapNotice.tsx:15`), Settings section 6 heads the card
   `Install app to Home Screen`
   (`src/components/settings-sync/BackupInstallShortcutsSection.tsx:215`), and the shell banner
   and the Settings card use separate `usePWAInstall` instances
   (`src/components/settings-sync/useSettingsSyncBindings.tsx:472`). State page
   `docs/agent/state/fix-keeper-walk-settings-2026-12-15.md:15-16,41` says finding 3 waits on Kim;
   that is a pointer, not a row.
2. Minor wording gap (line 138): the install help says "Open the app in Chrome or Edge." to a
   keeper already in Chrome; `src/engine/primitives/browserRuntimeSurfaces.ts:440`.

**Fixed**

- Findings 1 (hidden `tasks` pointers), 2 (section 6 naming hidden modules) and 4 (backup folder
  label): `715f70dfd`; state page `docs/agent/state/fix-keeper-walk-settings-2026-12-15.md:14-30`.
- Findings 5–8: the walk commit `244c7005e`.

**Suggested row (owner register)**

> Decide what the install hint says on a desktop browser and whether the shell banner and the
> Settings card use one install-prompt instance, and reword `Open the app in Chrome or Edge.`
> (`src/engine/primitives/browserRuntimeSurfaces.ts:440`).

### 12. `KEYBOARD_AND_CONTROL_NAMES_2026-12-15.md` — KEEP

**Open items without a carrier**

- Findings 9–28 (lines 141–188): 20 fields have an accessible name but no visible label — Tasks
  add form (9–13: chore title, due date, category, priority, linked animal), care journal (14–27:
  entry type, date, weight, short summary, notes, medication, dosage, route, withdrawal days,
  body condition score, FAMACHA, fecal egg count, scan/palpation result, estimated offspring
  count) and the photo caption (28). State pages `docs/agent/state/a11y-names-2026-12-15.md:21-25`
  and `docs/agent/state/keyboard-skip-and-escape-2026-12-15.md:110` only point back or say
  unchanged; no plan, decision or register row names them.

**Fixed**

- Findings 1–5 (focus loss after task delete confirm, photo delete confirm, second delete step;
  weight refusal and sex-change refusal tied to their fields): fixed in the walk.
- Findings 6–7 (skip link last in Tab order; sample-before-add dialog ignores Escape):
  `1686e61c1`; state page `docs/agent/state/keyboard-skip-and-escape-2026-12-15.md:12-34`.

**Carried**

- Finding 8 (line 138, Herd search has no visible label): decision `decision-herd-search-copy`
  (`src/domain/humanAttentionRegister.ts:611-626`; line 620 names the missing visible label).

**Suggested row (owner register)**

> Decide whether the 20 fields on the Tasks add form, the care journal and the photo caption get
> visible labels, and how the added height fits a 390 px phone.

### 13. `LOW_END_ONBOARDING_2026-12-15.md` — KEEP

**Open items without a carrier**

1. Kim's five points (lines 12–18): stronger onboarding on very low-end devices; explain the
   device check in plain words, recommend the low settings and ask agreement, never flip them
   silently; say plainly what the low settings keep and give up; plain words for cold storage;
   keep old phones in use as future barn entry devices.
2. Plain-words rules for the first opening (lines 30–37), low settings keep / give up
   (lines 39–59), plain cold-storage words (lines 61–71) and the future barn-device picture
   (lines 73–75).
3. Line 81: the active badge says `3-Gen default`
   (`src/components/DeviceCapabilityCard.tsx:594`) while `buildLowMemorySettingsPatch` sets
   `defaultGenerations` to 5 (`src/domain/deviceCapability.ts:299-300`).

No plan, state page, decision row, owner-register row, tag-readiness line, LANDED entry, wire
entry or ask file carries this direction. `docs/agent/state/backup-destination-and-cold-store-2026-12-15.md:21-25`
covers only the offloaded-animal rename from another walk. The page itself says it is a finding,
not a plan, and nothing on it is built.

**Suggested row (owner register)**

> Say how a very low-end phone is onboarded: explain the device check in plain words, recommend
> the low settings and ask agreement, never flip them silently, say what the low settings keep
> and give up, use plain words for offloaded animals, and fix the `3-Gen default` badge to match
> the 5-generation default (`src/components/DeviceCapabilityCard.tsx:594`;
> `src/domain/deviceCapability.ts:299-300`).

### 14. `NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-15.md` — KEEP

**Open items without a carrier**

- Owner question (items 1, 2 and 7): decide whether the app's starter CSV keeps 3 example
  animals, the sample herd card stays the default and the one-tap Merge asks first.
  `src/domain/importers/csvStarterTemplate.ts:126`;
  `src/components/external-importer/useExternalImporterBindings.tsx:728`;
  `src/components/GettingStartedScreen.tsx:116,546-552,621-624`.
- Item 5 receipt wording (line 46): no confirmation before the one-tap Merge, and the receipt has
  only `Close Receipt`. Button now `Merge N Animals … Into This App`
  (`src/components/external-importer/ImportCommitSection.tsx:144-152`); receipt
  `Came in / Already in your herd / New animals added / Left out` at
  `src/components/ExternalImporterPanel.tsx:63-88`.

**Carried by plan row `FIRST-IMPORT-COPY-1`**

Plan row `docs/plans/workorder-after-tag-tidy.yaml:37`, added by `cd9e6e019`, covers the
starter-file visible line, Merge/Restore plain sentences, `Universal Pedigree / Spreadsheets`,
the 11-of-15 notice, `HerdBoss`, the sticky download notice, the raw mapping list and lifecycle
words:

1. Item 1 (line 22): the starter file's visible line on download and preview that the 3 example
   rows are real animals to delete; preview truncation
   `src/domain/importers/csvColumnMapper.ts:466`.
2. Item 2 (line 28): `Merge (.JSON / .ZIP)` and `Restore / Replace (.JSON / .ZIP)` get one plain
   sentence each; `hydrate` and `Full Replaces` are unexplained.
   `src/components/hub/HubImportsPanel.tsx:243-252,426-428`; state page
   `docs/agent/state/fix-finding-5-first-screens-2026-12-15.md:19-20` only scrolls the imports
   section into view.
3. Item 3 residual (line 34): the download notice still says
   `Universal Pedigree / Spreadsheets` (`useExternalImporterBindings.tsx:728`) and 2B jargon
   remains; the one-button review was fixed by
   `docs/agent/state/csv-review-one-button-2026-12-16.md:16-25`.
4. Item 4 (line 40): the download notice names 11 of 15 columns and gives no location
   (`useExternalImporterBindings.tsx:728`).
5. Item 7 (line 58): Getting Started `Import my records` still says `HerdBoss`;
   `src/components/GettingStartedScreen.tsx:116,546-552,621-624`.
6. Item 8 residual (line 64): raw mapping headers and `Matched` badges remain; mapping copy now
   says "You can change any column mapping before merging."
   (`src/components/external-importer/ImportMappingSection.tsx:114`, commit `7fc07a4e6`).
7. Item 9 (line 70): the download notice stays above the receipt until another download;
   `useExternalImporterBindings.tsx:721,727`.
8. Item 11 (line 82): `Isolated Species Detected: Rabbit` and
   `Herd Lifecycle Classification: …` wording remain;
   `src/components/external-importer/ImportPreviewSection.tsx:152`,
   `src/components/external-importer/ImportReviewSection.tsx:82`.

**Carried**

- Item 6 (line 52, weights vs care journal): decision
  `2026-12-14-spreadsheet-weight-stays-on-the-animal` (`docs/decisions/decisions.json:1422`) and
  the fix in `docs/agent/state/fix-import-counts-2026-12-14.md:18-35`.

**Fixed**

- Item 10 (line 76, `Inspect ZIP Manifest…` on a CSV): fixed; the button now reads
  `Inspect {fileTypeLabel} …` (`src/components/external-importer/ImportCommitSection.tsx:66`).

**Suggested row (owner register; plan row landed as `FIRST-IMPORT-COPY-1`)**

- Owner register (soft):

  > Decide whether the app's starter CSV keeps 3 example animals and whether the one-tap Merge
  > asks first.

- Plan row — landed as `FIRST-IMPORT-COPY-1` at `docs/plans/workorder-after-tag-tidy.yaml:37`:

  > First-import copy: put one visible line on the starter file download and preview that the 3
  > example rows are real animals to delete before import; give Merge and Restore one plain
  > sentence each; replace `Universal Pedigree / Spreadsheets`, the 11-of-15 column notice,
  > `HerdBoss`, the sticky download notice, the raw mapping list and the lifecycle words with
  > keeper words (`src/components/external-importer/useExternalImporterBindings.tsx:721,727-729`;
  > `src/components/hub/HubImportsPanel.tsx:243-252,426-428`;
  > `src/components/GettingStartedScreen.tsx:116,546-552,621-624`;
  > `src/components/external-importer/ImportPreviewSection.tsx:152`;
  > `src/components/external-importer/ImportReviewSection.tsx:82`).
