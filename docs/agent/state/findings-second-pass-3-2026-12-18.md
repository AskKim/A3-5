SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — findings retirement second pass, batch 3 (CHECK list, last 13)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

The sweep report `AskKim/staging` `staging/findings-retirement-sweep-2026-12-18/REPORT.md` put 41
old look-and-record walks on its CHECK list. This page is the second pass for the last 13 files
named there. Each file was read in full. Each open observation or undecided choice was checked on
fresh `origin/main` `5fac10d06` for a carrier: a row in `docs/plans/*.yaml`, a state page under
`docs/agent/state/`, a row in `docs/decisions/decisions.json`, a row in
`src/domain/humanAttentionRegister.ts`, a line in `docs/agent/TAG_READINESS_2026-12-14.md`,
`docs/agent/team/LANDED.md`, the wire, or code and tests that have since moved past it.

No findings file was edited, no source file was changed and no file was deleted by this job. The
13 findings files stayed where they were after this batch, until the later retirement landing
`ea885b4aa` (merge `397263987`) deleted the two RETIRE files,
`AT_REAL_SIZE_5000_ANIMALS_5000_PHOTOS_2026-12-17.md` and
`DATABASE_MIGRATION_KILL_2026-12-17.md`. The other 11 files remain in `docs/agent/findings/`; the
two deleted files' evidence below is read at `ea885b4aa^`. Batch 1 and batch 2 were not touched;
batch 2 landed on `origin/main` while this job ran.

| Verdict | Count | Meaning |
| --- | --- | --- |
| KEEP | 10 | At least one open item still has no carrier. |
| CARRIED | 1 | Every open item has a named carrier. |
| RETIRE | 2 | No open item remains. |
| **Total** | **13** | |

### The 13 verdicts

| # | Findings file | Verdict | Why, in one line |
| --- | --- | --- | --- |
| 1 | `OFFLINE_INVENTORY_2026-12-16.md` | KEEP | `OFFLINE-1` and `OFFLINE-3` are fixed; `OFFLINE-2` guard copy for an offline reload still has no carrier. |
| 2 | `ONE_THING_TWO_NAMES_2026-12-16.md` | KEEP | All 23 wording choices still stand for Kim; none has a plan, decision or register row. |
| 3 | `SCREEN_READER_FLOW_2026-12-16.md` | KEEP | `SR-1` to `SR-7` are fixed by `a88db34c4`; the Breed combobox plus toggle split stays open with no carrier. |
| 4 | `SLOW_SAVE_LOADED_STORE_2026-12-16.md` | KEEP | Fix `d2107dbe9` landed; the remaining ~1.5 s write and ~1.4 s tail need a Kim decision on the single-image design, with no carrier. |
| 5 | `STANDING_CHECK_COSTS_2026-12-16.md` | KEEP | Three proposals to cheapen standing checks need a Bo or Kim decision; no carrier. |
| 6 | `TWO_TABS.md` | KEEP | The two-tab safeguards are fixed and carried by tag row 9 and state pages; the asleep-tab visibility catch-up has no test and no carrier. |
| 7 | `AT_REAL_SIZE_5000_ANIMALS_5000_PHOTOS_2026-12-17.md` (deleted in `ea885b4aa`; read at `ea885b4aa^`) | RETIRE | Clean timed walk, 0 errors, no open item; only method limits are recorded. |
| 8 | `CALENDAR_BRED_DUE_2026-12-17.md` | CARRIED | Fixes landed in `7e4106c74`; the full-file final check is held by `device-calendar-final-check` in the owner register, and the timed title is covered by tests and a state page. |
| 9 | `DATABASE_MIGRATION_KILL_2026-12-17.md` (deleted in `ea885b4aa`; read at `ea885b4aa^`) | RETIRE | Done condition met, 20/20 checks, no open defect or choice; the notes are documented behaviour and limits. |
| 10 | `EVERY_SCREEN_390_1280_2026-12-17.md` | KEEP | Pedigree clips and off-viewport tree, plus the smaller clipped lines at 390 and 1280, still stand with no carrier. |
| 11 | `ICS_AUTO_ADD_CSV_ROUNDTRIP_2026-12-17.md` | KEEP | `ICS-RT-05`, `07`, `13` fixed or moved past and `06`/`12` partly moved; `RT-01` to `04`, `06` remainder and `08` to `12` remain open with no carrier, plus Kim's five choices. |
| 12 | `NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md` | KEEP | All 18 stopping points mostly open; the post-export banner is fixed and the weight label moved, but copy, defaults and the ZIP README name still have no carrier. |
| 13 | `ZOOM_REFLOW_200_400_2026-12-17.md` | KEEP | 30 clipped controls at 200% and 55 at 400% still stand with no carrier; the reflow gate does not cover these zoom passes. |

### What is left open

Ten files stay as KEEP. Their open items have no plan row, state page, decision row, owner
register row, tag-readiness line or code fix that holds them. PART 2 names each item with its
line refs and gives the one-line row wording to add when the owner picks it up. One file is
CARRIED and two are RETIRE; no file was deleted in this pass. The retirement landing `ea885b4aa`
later deleted the two RETIRE files.

State page fields:

- **Chat and plan:** Freebuff `freebuff/5aef3b0d2bf27b75b94672dd`; no plan claimed.
- **Done:** all 13 verdicts, with carriers and line refs.
- **In flight:** nothing.
- **Waits on:** Kim or the owner, to choose which KEEP items get a plan row or an owner-register row.
- **Files touched:** this page,
  `docs/agent/findings/FINDINGS_SECOND_PASS_3_FRESH_EYES_2026-12-18.md`, `docs/README.md`,
  `docs/agent/README.md`, `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md`.
- **Next exact step:** none in this batch; batches 1 and 2 hold the other CHECK files.

## PART 2 — FOR AI / DEVELOPERS

Method: each file in `docs/agent/findings/` was read in full on `origin/main` `5fac10d06`. Every
item marked open, left open, not fixed, FAIL, question, recommendation or Kim's call was matched
against the carriers named in PART 1. An item is CARRIED only when the carrier holds that item;
a nearby topic or a pointer back to the findings page is not a carrier. A fixed item was confirmed
by an ancestor commit and, where useful, current source or a state page. `origin/main` was
re-fetched before landing (`93a687a73`); no finding in this batch was changed by the other commits
that arrived.

### 1. `OFFLINE_INVENTORY_2026-12-16.md` — KEEP

**Open item without a carrier**

1. `OFFLINE-2`, lines 85–98 and 122–125: the Startup Recovery Guard tells the keeper
   `Cached offline bundles were purged so the app can fetch clean files.` and
   `Next step: Reload now, or open ?emergency_reset=true anytime you need a clean cache reset.`
   with button `Reload Clean App`, without saying that an offline device must reconnect first.
   Still true on fresh main: `public/boot/guard.js:250-265` renders exactly those bullets and
   footer with no online/offline branch. The `NETWORK-GAIN-LOSS-1-D` fix (`19ade18e3`) stopped a
   false offline trip; it did not change this screen's copy. No plan, state page, decision row,
   owner-register row or tag-readiness line names it.

**Fixed**

- `OFFLINE-1`, lines 74–88 and 118–121: fixed by `23a89fa5e` and `eb1a365d1`; state page
  `docs/agent/state/update-check-offline-words-2026-12-16.md:15-33` records the offline sentence
  and the red-first test. Both commits are ancestors of main.
- `OFFLINE-3`, lines 99–103 and 126–128: fixed by `4810bbe73`/`279c849a5`; current
  `src/components/PwaInstallBanner.tsx:100-102,141-143` sets the tap line before calling
  `onInstall`, and `src/components/__tests__/pwaInstallBanner.render.test.tsx` pins it. The native
  browser prompt itself is still outside automated proof.

**Not open items**

- Lines 135–146 (`What was not proven / left open`) are method limits: no real phone, no QR
  receiving phone, one guard sighting, hidden modules. Lines 105–114 list hidden keeper modules,
  not offline defects.

**Suggested row (plan row)**

> `public/boot/guard.js` | When the Startup Recovery Guard card renders while the device is
> offline, say that clean files need the network and tell the keeper to reconnect before pressing
> `Reload Clean App`, keeping the online copy; add a test for the offline sentence and re-check at
> 390 and 1280.

### 2. `ONE_THING_TWO_NAMES_2026-12-16.md` — KEEP

**Open items without a carrier**

1. All 23 pairs: `A1`–`A6`, `B1`–`B7` and `C1`–`C10` (lines 77–109). Each has an open choice for
   Kim, with 14 marked misleading and 9 harmless. No plan row, decision row, owner-register row or
   tag-readiness line names the wording choices; the state page
   `docs/agent/state/one-thing-two-names-2026-12-16.md:14-15,54` only says every choice is left
   open for Kim. Current code still carries the pairs named in the findings, for example
   `src/components/herd/AnimalProfileView.tsx:584-586` (`Archived (Pedigree Retained)`),
   `src/components/herd/AnimalEditorSections.tsx:380,851-852` (`Herd Status`,
   `Cull — remove from breeding`), `src/components/HerdScreen.tsx:1354-1358` (`Herd status`),
   `src/components/BenchScreen.tsx:608-610` (`All Housed Stock (Active, Junior, Retired)`) and
   `src/components/settings-sync/SettingsOverviewPanel.tsx:396` (`Open Backup Hub`).
2. `B1` weight wording has moved partly: the old `Weight (decimal lbs)` example is gone on fresh
   main; the Add form uses `getWeightInputMeta` (`src/domain/models/weightInput.ts:35-38,54-62`)
   and shows `Weight (pounds and ounces)` with placeholder `e.g. 10.5 or 10#5 (10 lb 5 oz)`
   (`src/components/AnimalEditorModal.tsx:1433,1441`), and `a88db34c4` gave the input the name
   `Weight in pounds and ounces`. The wider choice — one weight story across Add, Bench and the
   record — still has no carrier. Bench still says `Weight Check (lbs)` beside `10 lb 9 oz`.

**Suggested row (owner register, soft)**

> Decide one keeper-facing word for each of the 23 pairs in `ONE_THING_TWO_NAMES_2026-12-16.md`,
> starting with Archived/Retired/Cull, pounds vs pounds-and-ounces, and Kindling/Litter/Kits/
> Offspring, or record why a pair stays; then one copy pass uses the chosen word for each concept.

### 3. `SCREEN_READER_FLOW_2026-12-16.md` — KEEP

**Open item without a carrier**

1. `SR-4` remainder, lines 75–81 and 174: the Breed field is still two controls, a `Breed`
   combobox and an `Open Breed options` / `Close Breed options` toggle button, plus the listbox.
   `SR-1` to `SR-7` other items are fixed; the toggle split was left out of `SR-4`. The state page
   `docs/agent/state/breed-list-tab-order-2026-12-17.md:39-41` says the split stays open after
   options were removed from the Tab order. The earlier
   `ADD_ANIMAL_TAB_ORDER_2026-12-15.md` recorded the same (R3-3, line 204 at `ea885b4aa^`) before
   it was deleted in `ea885b4aa`. No plan row, decision row, owner-register row or tag line names
   the merge of the combobox and toggle.

**Fixed**

- `SR-1`–`SR-7`, lines 36–52 and 56–96: fixed by `a88db34c4`; wire entry
  `docs/agent/team/wire/bo.md:511-515`, tests in
  `src/components/__tests__/animalEditorModal.render.test.tsx:226-260`,
  `herdRegistry.render.test.tsx:642`, `speciesDashboardHub.render.test.tsx:699` and
  `moduleGating.render.test.tsx:294`.

**Suggested row (plan row)**

> `src/components/BreedPicker.tsx` | Fold the `Open` / `Close Breed options` toggle into the Breed
> combobox so screen readers meet one field, keeping the 57 options out of the Tab order (`R3-3`)
> and arrow/Enter selection; re-check the Add Rabbit accessibility tree at 390 and 1280.

### 4. `SLOW_SAVE_LOADED_STORE_2026-12-16.md` — KEEP

**Open item without a carrier**

1. Lines 85–91 (`What remains (and what would need Kim)`): the full-image write is still about
   1.5 s for a 240 MiB database plus read-back verify, and the main-thread tail is about 1.4 s in
   chunks of at most 257 ms. Getting below about 3.2 s would need Kim's decision on changing the
   single-image write/verify design. No plan, state page, decision row or owner-register row
   names that design decision. `docs/plans/handoff-opfs-sahpool-hardening.yaml` and decision rows
   around `decisions.json:880` concern the OPFS driver, not this single-image save design.

**Fixed**

- The two measured causes are fixed by `d2107dbe9` (wire `docs/agent/team/wire/bo.md:608-612`;
  findings lines 55–78): one verified write per save, snapshot patch instead of full re-read,
  rolling mirror without the row loop, and the pairing save body in one lazy chunk. Tests:
  `src/hooks/__tests__/loadedStoreSaveWrites.test.ts`.

**Suggested row (owner register, soft)**

> Decide whether to change the single-image SQLite write/verify design to cut the remaining
> ~1.5 s full-image write and ~1.4 s main-thread tail on a 240 MiB loaded store, or accept about
> 3.2–3.4 s saves with the current design (`SLOW_SAVE_LOADED_STORE_2026-12-16.md:85-91`).

### 5. `STANDING_CHECK_COSTS_2026-12-16.md` — KEEP

**Open item without a carrier**

1. Lines 171–205 (`The proposal, one paragraph per check`): the three proposals are to drop
   coverage collection from the standing `verify:coverage` run (keep the suite and JSON report),
   audit merge-integrity merges incrementally, and move the in-app half of
   `verify:reflow-browser` to the scheduled/audit run. The state page
   `docs/agent/state/standing-check-costs-2026-12-16.md:47-48` says this needs a decision from Bo
   or Kim and is a proposal only. No plan row, decision row, owner-register row or tag line names
   any of the three changes.

**Suggested row (owner register, soft)**

> Decide whether to cheapen the three standing checks as proposed in
> `STANDING_CHECK_COSTS_2026-12-16.md:171-205`: drop coverage collection from standing
> `verify:coverage` (keep tests and JSON report), audit `verify:merge-integrity` merges
> incrementally, and move `verify:reflow-browser`'s in-app half to the scheduled/audit run.

### 6. `TWO_TABS.md` — KEEP

**Open item without a carrier**

1. Section 4, lines 133–135: a tab that was asleep catches up when it becomes visible again; the
   visibility handler calls `syncFromPersistedStorageIfStale` and reloads when the image moved.
   The page says that path exists in `src/hooks/workspaceStore/useSnapshotReload.ts:281-305` and
   has no check of its own. A search of `src/**/__tests__` found no visibility-change check for
   the workspace store catch-up. No plan, state page, decision row or owner-register row names a
   test for this path.

**Fixed / carried**

- The two-tab safeguards are fixed and closed: one-click save guard `993e02db6`, photo guard
  `62380b558`, same-animal merge `ac21514e9`; tag-readiness row 9
  (`docs/agent/TAG_READINESS_2026-12-14.md:51`) carries proof 9; state pages
  `docs/agent/state/two-tabs-at-tip-2026-12-15.md:155-159`,
  `two-tab-real-windows-2026-12-15.md:47-48` and `two-tab-2026-12-14.md`; tests
  `twoTabsSameAnimal.test.ts`, `twoTabsPhotos.test.tsx` and `twoTabsLeftovers.test.tsx`.
- `docs/agent/state/readiness-base-audit-2026-12-15.md:54,74` names the same proof and carrier.

**Stale page wording, not an open item**

- `docs/agent/V3_TAG.md:110` still calls the one-click save unguarded; `993e02db6` and tag row 9
  close it. No edit made here.

**Suggested row (plan row)**

> `src/hooks/workspaceStore/useSnapshotReload.ts` and its tests | Add the missing check for the
> asleep-tab path: hide tab B while tab A saves, show tab B, and prove it runs
> `syncFromPersistedStorageIfStale` and reloads once when the image moved (`TWO_TABS.md` section 4).

### 7. `AT_REAL_SIZE_5000_ANIMALS_5000_PHOTOS_2026-12-17.md` — RETIRE (file deleted in `ea885b4aa`)

**Basis**

- At `ea885b4aa^` (50 lines; file deleted in `ea885b4aa`), lines 8–39: the done condition is
  met and written with the build stamp. Timings: first screen median 556 ms, Herd list 419 ms,
  one search 147 ms; 0 console/page errors in all three runs. The page records no defect id, no
  open observation, no undecided choice and no next-job item. `What this does not prove`
  (lines 34–39) lists method limits only: shared headless host, 1 × 1 PNG placeholders, warm
  service worker, harness timings. No carrier is needed.

### 8. `CALENDAR_BRED_DUE_2026-12-17.md` — CARRIED

**Open items and their carriers**

1. End of page (`Open`, lines 70–75): a Kim-side import of the full 469-event `.ics` is the final
   check. Carried by owner-register row `device-calendar-final-check`
   (`src/domain/humanAttentionRegister.ts:1132-1151`), whose action names the full calendar file
   and the final check, with done-when wording; it also covers the fallback toggle, the `?` parent
   picks and the wider date window named on the state page
   `docs/agent/state/calendar-import-bred-due-2026-12-17.md:88-100`.
2. The timed title `Due - K768 ( Cooper)` (lines 74–75) is a recorded parsed result, not an open
   choice: the timed-entry rule is carried by the MESSY-4 state page
   `docs/agent/state/messy-4-timed-calendar-entry-2026-12-16.md` (commit `7a9b9cde9`) and the
   current parser test `src/domain/__tests__/calendarImportMatching.test.ts:408-426`; the walk
   state page records the 2024-03-14 due / 2024-02-12 bred UTC result.

**Fixed**

- All seven listed defects landed as `CAL-BRED-DUE-1` in merge `7e4106c74`, an ancestor of main;
  tests and 24-event excerpt walk are recorded in findings lines 50–72 and state page
  `calendar-import-bred-due-2026-12-17.md:64-82` (`+16` breedings, `+22` animals, `+96` chores,
  duplicate Due rows consumed).

### 9. `DATABASE_MIGRATION_KILL_2026-12-17.md` — RETIRE (file deleted in `ea885b4aa`)

**Basis**

- At `ea885b4aa^` (74 lines; file deleted in `ea885b4aa`), lines 10–12, 50 and 72: done
  condition met; 20/20 checks true, `allPassed: true`, 0 console/page errors. The migrated v17
  database stayed untouched after SIGKILL, reopen finished the migration in memory, one save
  wrote v18 with the `body_condition_scale` column and all row counts equal, and the
  deliberate-failure companion showed the recovery banner. No defect id, open choice or next
  step is recorded.
- The two observations at lines 51–52 are recorded existing behaviour, not open items: finish is
  shown by the absence of a recovery banner plus the Local Backups pre-upgrade line, and the v18
  file is written on the next save (a reopen before saving repeats the snapshot). Line 73 gives
  method limits (headless desktop, no phone, one deterministic pause point, SIGKILL not a power
  cut, down-stamped fixture, single-schema-conflict fallback). No carrier is needed.

### 10. `EVERY_SCREEN_390_1280_2026-12-17.md` — KEEP

**Open items without a carrier**

1. Lines 16–31 and the table at lines 37–60: Pedigree at both widths has all 14 visible card detail
   lines clipped so the weight unit `oz` is lost, and at 390 the subject picker drops `— Doe`.
   At 390 the 339 px chart viewport holds 1,074 px of content and 30 elements sit beyond its right
   edge. Current source still has the truncating detail line and tree scroller in
   `src/components/pedigree/PedigreeCanvas.tsx:284,476-511`.
2. Smaller clips still recorded with no later fix: Development 4 tab subtitles at both widths;
   Home 2 summary lines at both; Dashboard 1 at each width (`Upcoming Kindlings & Active
   Pairings` at 390, `Kindlings` at 1280); and 1–2 clipped lines at 390 only on animal record,
   Edit animal, Settings all-open (`At scheduled task time`) and Blank Template title
   (at both widths).
3. No plan row, state page, decision row, owner-register row or tag-readiness line names these
   clips. The findings page lists them as candidates for a Tier B fix if Kim or Bo opens one
   (line 89). No later commit between `1576d55ac` and fresh main changed these measured lines.

**Suggested row (plan row)**

> Pedigree and clipped-line fixes | Fix the 14 Pedigree card detail lines clipped at 390 and 1280
> (the `oz` unit is lost), the 390 subject picker losing `— Doe`, and the 390 tree crop (30
> elements beyond the 339 px viewport); then shorten the clipped Development tab subtitles (4),
> Home summary lines (2), Dashboard `Kindlings` label (1) and the 390-only record, Edit, Settings
> and Blank Template lines name in `EVERY_SCREEN_390_1280_2026-12-17.md`; re-check at 390 × 844
> and 1280 × 900.

### 11. `ICS_AUTO_ADD_CSV_ROUNDTRIP_2026-12-17.md` — KEEP

**Fixed or moved past**

- `ICS-RT-05` (lines 47): fixed by `CAL-BRED-DUE-1` (`7e4106c74`); `src/components/CalendarImportModal.tsx` and the writer cache in `src/domain/calendarImportWrite.ts` keep one created animal per name per batch, pinned by `src/components/__tests__/calendarImportWrite.test.ts:31`; state page `calendar-import-bred-due-2026-12-17.md:64-76` shows `+22` animals for 22 unique names and each once in the exported roster.
- `ICS-RT-06` partly: `?` parents are skipped with `unknown-parent` and Create disabled (`src/domain/calendarImportApply.ts:180-186`, `src/domain/calendarImportMatching.ts:796-798`). Still open: sex assigned by side position instead of the name, blank fields/Needs Attention/boilerplate note, and which record is authoritative when two names collide.
- `ICS-RT-07` (lines 49): the duplicate-name chore loss is fixed along the same path; the walk state page `:69-76` records 16 breedings and `+96` chores (6 each) after clear. `findCoveringTask` still treats a same-day task with the animal name in its title as covering (`src/domain/taskMaster.ts:255-273`), so distinct animals that share a name still need care, but the import now creates one animal per name.
- `ICS-RT-12` partly: `findPreexistingAnimalMatch` now checks ID, registration, tag/tattoo, exact name + birth date and a unique name (`src/domain/importers/conflictResolver.ts:112-194`); `src/domain/__tests__/csvSelfExportRoundTrip.test.ts:179-211` proves re-importing the same file matches its animals. Still open for records with duplicate names or blank tag/birth date where several candidates share a name.
- `ICS-RT-13` (lines 55): moved past by separate exporters and parentage round-trip: herd CSV exports Sire/Dam links and `csvSelfExportRoundTrip.test.ts` asserts the dam link, tasks have their own exporter (`src/domain/exporters/registry.ts:202`, `csvExport.ts` task export), kindling records have a CSV exporter (`registry.ts:160`) and kindling CSV import (`kindlingCsvImport.ts`); the toast now says CSV cannot restore the workspace. The herd CSV still cannot restore tasks/breedings; that is now a stated limit with working separate tools.

**Open items without a carrier**

1. `ICS-RT-01` (line 43): no `Auto add animals` setting; default fallback skips species-unreadable titles.
2. `ICS-RT-02` (line 44): no `Auto add tasks` setting, and non-pairing entries (`Box`, `Note`) never become tasks.
3. `ICS-RT-03` (line 45): review gives no unknown-animal list (only a title count) and no way to show the 402 out-of-window entries; `CalendarImportModal.tsx:303-304,806,965` shows left-out count only.
4. `ICS-RT-04` (line 46): the `4 months` preset is 4 months back + 3 months ahead, not a 4-month window; `CalendarImportModal.tsx:644-655`.
5. `ICS-RT-06` remainder (line 48): sex from name vs side, authoritative record, blank fields and boilerplate note.
6. `ICS-RT-08` (line 50): milestone offsets cannot be edited or toggled in place; `SpeciesEditorModal.tsx:922-947` offers only trash.
7. `ICS-RT-09` (line 51): Clear outdated tasks has no Cancel button and no second confirmation; `TasksScreen.tsx:360-401` uses `Keep tasks` and one confirm.
8. `ICS-RT-10` (line 52): clearing 160 outdated tasks stays slow and the confirm block stays open while it works.
9. `ICS-RT-11` (line 53): repeated ICS import is not idempotent for breedings; dedupe is only within one batch (`src/domain/calendarImportApply.ts:233-246`), with no existing-breeding check.
10. `ICS-RT-12` remainder (line 54): own-CSV re-import with duplicate names or blank tag/DOB is still unresolved.
11. `Needs from Kim` 1–5 (lines 106–121): no carrier. The owner register row `device-calendar-final-check` covers the full-file final check only, not these product choices.

**Suggested rows**

- Owner register (soft):

  > Decide the calendar-import choices from `ICS_AUTO_ADD_CSV_ROUNDTRIP_2026-12-17.md`: whether to add Auto add animals and Auto add tasks, whether non-pairing entries become tasks, what the `4 months` window means, which record is authoritative and how sex is assigned when a name repeats, and whether repeated ICS imports and own-CSV re-imports skip existing records (`ICS-RT-01` to `04`, `06`, `11`, `12`).

- Plan row:

  > Calendar-import fixes | Show unknown-animal and out-of-window lists in the review, let milestone timings be edited or toggled in place, label the clear-overdue cancel and speed up the clear loop, and skip already-imported ICS breedings and duplicate own-CSV rows (`ICS-RT-03`, `08` to `12`).

### 12. `NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md` — KEEP

**Open items without a carrier**

1. Items 1–18 (lines 39–127) are the 18 stopping points. Most still stand on fresh main and none has a plan, state page, decision, owner-register or tag carrier. Current examples: `ImportPreviewSection.tsx:145,152` (`None in ZIP`, `Isolated Species Detected`); `UnifiedBackupVaultPanel.tsx:211` (`Pre-Prune Off-App`); `HomeSpeciesScreen.tsx:799,1258` (`Your Livestock (species count)`, `Open Import / Export Hub (Backups, Restore & Sync)`); `DialogShell.tsx:194` (`More below`); starter notice still lists 11 of 15 columns in `useExternalImporterBindings.tsx:728` (see batch 1 `findings-second-pass-1-2026-12-18.md:556-620`).
2. Item 17, lines 119–122: the ZIP `README.txt` and the in-app restore hint still say `Backup, Install & Shortcuts` (`src/domain/backupArchive.ts:553,978`; `src/app/pedigreeAppWiring.ts:483`). The settings heading is built from the enabled modules (`settingsSyncTypes.tsx:100-125`; `BackupInstallShortcutsSection.tsx:80-98`) and can read `Backup, Sync, Install & Shortcuts`; the README also says Restore lives under System Backup instead of Imports. No carrier.
3. Item 7, lines 69–73: partly moved. The old `Weight (decimal lbs)` label quoted in the walk is gone; current code shows `Weight (pounds and ounces)` and placeholder `e.g. 10.5 or 10#5 (10 lb 5 oz)` (`weightInput.ts:35-38`, `AnimalEditorModal.tsx:1433,1441`). Still open: `More below` overlap at 1024 × 659 and 390 × 844, `lb#oz` wording, `Foundation Buck` / `Rabbit Only` and WebP copy.
4. Overlap with batch 1 KEEP `NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-15.md`: the starter CSV example rows, Merge vs Restore, receipt and lifecycle wording, and starter notice appear in both pages; batch 1's suggested rows (lines 597–620) cover the shared items. This 12-17 walk adds the later screens and the README heading mismatch.

**Carried or fixed parts**

- Item 3/4 rules: the weight-stays-on-the-animal rule is carried by decision
  `2026-12-14-spreadsheet-weight-stays-on-the-animal` (`docs/decisions/decisions.json:1422`); the
  `Came in / New animals added / Left out` receipt wording is already fixed (finding lines
  129–132). The copy around those rules still has no carrier.
- Item 12: the incomplete-pedigree COI sentence is fixed by `8f652c051` (state
  `docs/agent/state/FRIEND_READY_FLOOR.md:83`); the GC eligibility/award words and leg-count rule
  are held by owner-register rows `decision-shows-legs-count-rule` and
  `decision-shows-gc-eligibility-and-copy` (`src/domain/humanAttentionRegister.ts:438-467`). The
  duplicate `0 legs` line and remaining record jargon have no carrier.
- Item 17 post-export banner: fixed on the walked build (finding lines 119 and 129–132); the
  README section name remains open.

**Suggested rows**

- Owner register (soft):

  > Decide the keeper defaults and wording calls in `NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md`: keep 3 starter rows, whether Merge asks first, whether `Doe`/`Active` stay the Add defaults, whether the farm name fills `Owner` for new animals, and whether Sample herd stays `RECOMMENDED`.

- Plan row:

  > New-keeper copy and layout fixes from the 2026-12-17 walk: starter file notice (15 columns, save location, clear after import), Merge vs Restore and importer names, preview/receipt wording and a close link, `Isolated Species` / `None in ZIP` / lifecycle words, Add / Breeding / kindling / weigh / record / print / Home / Hub jargon, `More below` overlap, and put `Sync` in the ZIP README and restore hint when Settings shows it (`NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md:39-127`).

### 13. `ZOOM_REFLOW_200_400_2026-12-17.md` — KEEP

**Open items without a carrier**

1. Lines 14–55: 30 clipped controls at 200% and 55 at 400% across the keeper screens and dialogs.
   Worst counts: Settings all sections open 8 at 200% / 15 at 400%, Edit animal 6 / 3, Import /
   Export Hub 2 / 4, Development 4 / 4 at both, Add Rabbit 2 / 4, Herd 7 at 400%, Dashboard 2 / 2,
   Animal record 2 / 3, Bench 3 at 400%, Breeding 1 / 3, Log Kindling 1 / 2, Birth Certificate
   preview 1 / 2, Tasks add form 1 / 1, Pedigree 1 at 400%, Getting Started step 1 1 at 400%.
   Lines 75–86 also list clipped static text. No plan row, state page, decision row,
   owner-register row or tag-readiness line names these fixes.
2. Lines 91–95 (`What this did not prove`): hidden modules and real phones were not measured.
   The standing `verify:reflow-browser` gate measures 320/360/640 CSS on link-openable routes
   (state `standing-check-costs-2026-12-16.md:20-23`), not these full-screen 200%/400% walks.

**Suggested row (plan row)**

> Zoom reflow 200% and 400% fixes | Fix the 30 clipped controls at 200% and 55 at 400% in
> `ZOOM_REFLOW_200_400_2026-12-17.md`, starting with Settings all sections open (8/15), Edit
> animal (6/3), Import / Export Hub (2/4), Development (4/4), Add Rabbit (2/4) and Herd card
> buttons at 400%; then re-check at the same zoom and viewports.
