SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — homes for the 28 KEEP findings files, 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Casey's follow-up job takes the 28 KEEP files from the three second-pass pages on fresh
`origin/main` `cda1781f5`. Each KEEP file's PART 2 entry was read for its suggested row(s).
Plain post-tag wording or polish fixes became one plain `[TODO]` row per file in
[`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml). Owner-register rows
and decisions for Kim or Bea got no plan row and no register edit; those files stay KEEP and are
listed under **Left for Kim or Bea (owner register)** below.

**Totals:** 16 plan rows added across 16 files (one row per file; `EMPTY_STATES_2026-12-15.md`
combines its two suggested plan rows into one file row). 17 KEEP files keep an owner/decision
item for Kim or Bea: 12 are LEFT only and 5 are PLAN ROW + LEFT, so 11 files are covered by a
plan row alone. No findings file, batch page or `src/domain/humanAttentionRegister.ts` was
edited; `src/app/adminPlanRunSummary.ts:98` was updated from `openSteps` 13 to 29 to match the
29 plan rows.

| KEEP file | Verdict | Plan and row, or the question |
| --- | --- | --- |
| [`KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md) | LEFT | Pointer-state ring on Calendar Destination Mode rows; owner register (`decisions` group) |
| [`KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md) | PLAN ROW + LEFT | [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) — `PHASE B — Keeper copy in Import / Export hub (IMPORT-EXPORT-HUB-WORDS-1)`; plus Formal Pedigree print-to-PDF hint for owner |
| [`EMPTY_STATES_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/EMPTY_STATES_2026-12-15.md) | PLAN ROW | [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) — `PHASE B — Empty states and dead copy (EMPTY-STATES-1)` |
| [`ERROR_MESSAGES_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/ERROR_MESSAGES_2026-12-15.md) | PLAN ROW | [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) — `PHASE B — Error message words (ERROR-WORDS-1)` |
| [`KEEPER_WALK_ANIMAL_RECORD_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEEPER_WALK_ANIMAL_RECORD_2026-12-15.md) | LEFT | Add Rabbit form plain words and defaults; owner register (soft) |
| [`KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md) | LEFT | Three owner-register rows: cold offload sire stub, backup/restore words, recovery card Start Over words |
| [`KEEPER_WALK_BREEDING_AND_KINDLING_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEEPER_WALK_BREEDING_AND_KINDLING_2026-12-15.md) | LEFT | Four owner-register rows: kindling count row, zero counts, pairing logger clear, kindled litter under Upcoming |
| [`KEEPER_WALK_SETTINGS_AND_DEVICE_SETUP_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEEPER_WALK_SETTINGS_AND_DEVICE_SETUP_2026-12-15.md) | LEFT | Desktop install hint, one install-prompt instance, Chrome/Edge wording; owner register |
| [`KEYBOARD_AND_CONTROL_NAMES_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEYBOARD_AND_CONTROL_NAMES_2026-12-15.md) | LEFT | Visible labels for 20 fields and fit at 390 px; owner register |
| [`LOW_END_ONBOARDING_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/LOW_END_ONBOARDING_2026-12-15.md) | LEFT | Very low-end phone onboarding direction and `3-Gen default` badge; owner register |
| [`NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-15.md) | PLAN ROW + LEFT | [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) — `PHASE B — First-import copy (FIRST-IMPORT-COPY-1)`; plus starter CSV 3 example animals and one-tap Merge asks first (owner, soft) |
| [`ONE_THING_TWO_NAMES_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/ONE_THING_TWO_NAMES_2026-12-15.md) | LEFT | `decision-one-thing-two-names-words` — settle the 17 naming pairs for Kim |
| [`PHONE_WIDTH_PEDIGREE_CERTIFICATE_PRINT_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/PHONE_WIDTH_PEDIGREE_CERTIFICATE_PRINT_2026-12-15.md) | PLAN ROW | [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) — `PHASE B — Phone-width Pedigree and certificate defects (PHONE-WIDTH-PEDIGREE-1)` |
| [`TAP_TARGETS_AND_CONTRAST_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/TAP_TARGETS_AND_CONTRAST_2026-12-15.md) | PLAN ROW | [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) — `PHASE B — Tap targets under 44 px (TAP-TARGETS-44-1)` |
| [`ZOOM_REFLOW_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/ZOOM_REFLOW_2026-12-15.md) | PLAN ROW | [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) — `PHASE B — Pedigree 200% reflow and remaining zoom rows (ZOOM-REFLOW-390-1)` |
| [`CSV_IMPORT_CLICKS_2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/CSV_IMPORT_CLICKS_2026-12-16.md) | PLAN ROW + LEFT | [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) — `PHASE B — CSV import click and conflict wording (CSV-IMPORT-CLICKS-1)`; plus owner question on current vs incoming default |
| [`DOC_REACHABILITY_2026-12-16.md`](../findings/DOC_REACHABILITY_2026-12-16.md) | PLAN ROW | [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) — `PHASE B — Orphan doc links (DOC-REACHABILITY-1)` |
| [`NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-16.md) | LEFT | `decision-new-keeper-walk-words` — settle the open new-keeper walk items for Kim |
| [`OFFLINE_INVENTORY_2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/OFFLINE_INVENTORY_2026-12-16.md) | PLAN ROW | [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) — `PHASE B — Offline recovery guard copy (OFFLINE-2-GUARD-WORDS-1)` |
| [`ONE_THING_TWO_NAMES_2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/ONE_THING_TWO_NAMES_2026-12-16.md) | LEFT | One keeper-facing word for each of the 23 pairs; owner register (soft) |
| [`SCREEN_READER_FLOW_2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/SCREEN_READER_FLOW_2026-12-16.md) | PLAN ROW | [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) — `PHASE B — Breed combobox one field (BREED-PICKER-SR-1)` |
| [`SLOW_SAVE_LOADED_STORE_2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/SLOW_SAVE_LOADED_STORE_2026-12-16.md) | LEFT | Single-image SQLite write/verify design choice; owner register (soft) |
| [`STANDING_CHECK_COSTS_2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/STANDING_CHECK_COSTS_2026-12-16.md) | LEFT | Cheapen three standing checks; owner register (soft), Bo or Kim |
| [`TWO_TABS.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/TWO_TABS.md) | PLAN ROW | [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) — `PHASE B — Asleep-tab catch-up test (TWO-TABS-ASLEEP-1)` |
| [`EVERY_SCREEN_390_1280_2026-12-17.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/EVERY_SCREEN_390_1280_2026-12-17.md) | PLAN ROW | [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) — `PHASE B — Pedigree and clipped-line fixes (EVERY-SCREEN-CLIPS-1)` |
| [`ICS_AUTO_ADD_CSV_ROUNDTRIP_2026-12-17.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/ICS_AUTO_ADD_CSV_ROUNDTRIP_2026-12-17.md) | PLAN ROW + LEFT | [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) — `PHASE B — Calendar-import fixes (ICS-IMPORT-FIXES-1)`; plus Kim's five calendar-import choices (owner, soft) |
| [`NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md) | PLAN ROW + LEFT | [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) — `PHASE B — New-keeper copy and layout fixes 2026-12-17 (NEW-KEEPER-WALK-12-17-1)`; plus keeper defaults and wording calls (owner, soft) |
| [`ZOOM_REFLOW_200_400_2026-12-17.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/ZOOM_REFLOW_200_400_2026-12-17.md) | PLAN ROW | [`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml) — `PHASE B — Zoom 200% and 400% clipped controls (ZOOM-REFLOW-200-400-1)` |

### Left for Kim or Bea (owner register)

No register row was added or edited. The wording below is copied from each second-pass page's
PART 2 suggestion.

- [`KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md) — owner register (`decisions` group), pointer-state ring:

  > Decide whether the Calendar Destination Mode rows get a pointer-state ring so a tapped choice
  > shows a ring, not only the selected border and tint
  > (`src/components/settings-sync/CalendarSection.tsx:199-221`).

- [`KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md) — owner register (soft), Formal Pedigree hint:

  > Decide whether the Formal Pedigree card carries a print-to-PDF hint
  > (`docs/agent/state/exporter-labels-match-files.md:75-81`).

- [`KEEPER_WALK_ANIMAL_RECORD_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEEPER_WALK_ANIMAL_RECORD_2026-12-15.md) — owner register (soft):

  > Decide the Add Rabbit form's plain words and defaults: give Herd Status and Ownership
  > Classification a one-line meaning, say what `Unknown / Foundation` means, decide whether Owner
  > keeps the workspace-name default, and whether the empty care-journal line names the stored
  > weight instead of `No care or weight entries yet.`

- [`KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md) — three owner-register rows (findings 6 and 9 share the wording fix in the file 2 plan row above):

  - `decision-cold-offload-breeding-sire-stub`:

    > Decide whether offloading a sire or dam named in a breeding keeps a Pedigree Reference stub or
    > shows a warning, so no breeding points at a missing animal.

  - `decision-backup-restore-words-plain`:

    > Settle the Pre-Restore Inspector and merge card words: `arch`, `dup · sex · health`,
    > `net ±N`, `animal(s)`, and `Skipped N duplicate ids`.

  - `decision-recovery-card-start-over-words`:

    > Match the recovery card sentence to its button: say `Start Over with an Empty App`, or rename
    > the button to `Start Fresh`.

- [`KEEPER_WALK_BREEDING_AND_KINDLING_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEEPER_WALK_BREEDING_AND_KINDLING_2026-12-15.md) — four owner-register rows:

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

- [`KEEPER_WALK_SETTINGS_AND_DEVICE_SETUP_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEEPER_WALK_SETTINGS_AND_DEVICE_SETUP_2026-12-15.md) — owner register:

  > Decide what the install hint says on a desktop browser and whether the shell banner and the
  > Settings card use one install-prompt instance, and reword `Open the app in Chrome or Edge.`
  > (`src/engine/primitives/browserRuntimeSurfaces.ts:440`).

- [`KEYBOARD_AND_CONTROL_NAMES_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEYBOARD_AND_CONTROL_NAMES_2026-12-15.md) — owner register:

  > Decide whether the 20 fields on the Tasks add form, the care journal and the photo caption get
  > visible labels, and how the added height fits a 390 px phone.

- [`LOW_END_ONBOARDING_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/LOW_END_ONBOARDING_2026-12-15.md) — owner register:

  > Say how a very low-end phone is onboarded: explain the device check in plain words, recommend
  > the low settings and ask agreement, never flip them silently, say what the low settings keep
  > and give up, use plain words for offloaded animals, and fix the `3-Gen default` badge to match
  > the 5-generation default (`src/components/DeviceCapabilityCard.tsx:594`;
  > `src/domain/deviceCapability.ts:299-300`).

- [`NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-15.md) — owner register (soft):

  > Decide whether the app's starter CSV keeps 3 example animals and whether the one-tap Merge
  > asks first.

- [`ONE_THING_TWO_NAMES_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/ONE_THING_TWO_NAMES_2026-12-15.md) — suggested owner-register row `decision-one-thing-two-names-words`:

  > Settle the 17 naming pairs in docs/agent/findings/ONE_THING_TWO_NAMES_2026-12-15.md — pick the
  > keeper word for each pair (Archived/Retired, weight labels, Workspace/Herd/Hub, Buck/Sire,
  > Tattoo/Tag/ID, Kindling/Litter, Kits/Offspring, Tasks/Chores, Breeding/Pairing, Care Journal/Log,
  > Backup/Export/Archive, Active/Kit/Junior, Due/Expected Kindling, Palpated, Workspace/Owner, Memo
  > Pad/Notes, Birth Date/DOB) — then fix the copy or record the choice as accepted.

- [`CSV_IMPORT_CLICKS_2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/CSV_IMPORT_CLICKS_2026-12-16.md) — owner question on keeping current values as the default vs incoming (findings lines 88–91 and 384–387); page plan-row wording includes the alternative:

  > conflict button names the current-value default (or record the owner decision on current vs incoming)

- [`NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-16.md) — suggested owner-register row `decision-new-keeper-walk-words`:

  > Settle the open new-keeper walk items in NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-16.md — sample/Recommended setup order, first-animal door names and Doe default, More below overlap, Cull/Needs Attention, record/breeding/weigh/certificate/Home/Hub/exporter terms, Your Livestock count, and the hub pending-edit sentence — then fix the chosen wording or record it as accepted.

- [`ONE_THING_TWO_NAMES_2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/ONE_THING_TWO_NAMES_2026-12-16.md) — owner register (soft):

  > Decide one keeper-facing word for each of the 23 pairs in `ONE_THING_TWO_NAMES_2026-12-16.md`,
  > starting with Archived/Retired/Cull, pounds vs pounds-and-ounces, and Kindling/Litter/Kits/
  > Offspring, or record why a pair stays; then one copy pass uses the chosen word for each concept.

- [`SLOW_SAVE_LOADED_STORE_2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/SLOW_SAVE_LOADED_STORE_2026-12-16.md) — owner register (soft):

  > Decide whether to change the single-image SQLite write/verify design to cut the remaining
  > ~1.5 s full-image write and ~1.4 s main-thread tail on a 240 MiB loaded store, or accept about
  > 3.2–3.4 s saves with the current design (`SLOW_SAVE_LOADED_STORE_2026-12-16.md:79-89`).

- [`STANDING_CHECK_COSTS_2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/STANDING_CHECK_COSTS_2026-12-16.md) — owner register (soft), Bo or Kim:

  > Decide whether to cheapen the three standing checks as proposed in
  > `STANDING_CHECK_COSTS_2026-12-16.md:171-205`: drop coverage collection from standing
  > `verify:coverage` (keep tests and JSON report), audit `verify:merge-integrity` merges
  > incrementally, and move `verify:reflow-browser`'s in-app half to the scheduled/audit run.

- [`ICS_AUTO_ADD_CSV_ROUNDTRIP_2026-12-17.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/ICS_AUTO_ADD_CSV_ROUNDTRIP_2026-12-17.md) — owner register (soft):

  > Decide the calendar-import choices from `ICS_AUTO_ADD_CSV_ROUNDTRIP_2026-12-17.md`: whether to
  > add Auto add animals and Auto add tasks, whether non-pairing entries become tasks, what the
  > `4 months` window means, which record is authoritative and how sex is assigned when a name
  > repeats, and whether repeated ICS imports and own-CSV re-imports skip existing records
  > (`ICS-RT-01` to `04`, `06`, `11`, `12`).

- [`NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md) — owner register (soft):

  > Decide the keeper defaults and wording calls in `NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md`:
  > keep 3 starter rows, whether Merge asks first, whether `Doe`/`Active` stay the Add defaults,
  > whether the farm name fills `Owner` for new animals, and whether Sample herd stays
  > `RECOMMENDED`.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `cda1781f5` on 2026-12-18. Read the three second-pass pages in
full: [`findings-second-pass-1-2026-12-18.md`](./findings-second-pass-1-2026-12-18.md) (11 KEEP),
[`findings-second-pass-2-2026-12-18.md`](./findings-second-pass-2-2026-12-18.md) (7 KEEP) and
[`findings-second-pass-3-2026-12-18.md`](./findings-second-pass-3-2026-12-18.md) (10 KEEP), plus
[`workorder-after-tag-tidy.yaml`](../../plans/workorder-after-tag-tidy.yaml). No findings file,
batch page or `src/domain/humanAttentionRegister.ts` was edited; `src/app/adminPlanRunSummary.ts:98`
changed `openSteps` 13 to 29 to match the added rows. The pages name no other
existing plan as the target for these suggestions, so all plan rows went to
`docs/plans/workorder-after-tag-tidy.yaml` (status list, before `constraints:`). Each row is one
line, starts `- [TODO]` in the existing style, names its code or doc paths, the fix and the
findings file as source. `EMPTY_STATES_2026-12-15.md` had two suggested plan rows; per the
one-row-per-file instruction, the two fixes are combined in one row.

### Batch 1 — `docs/agent/state/findings-second-pass-1-2026-12-18.md`

- `docs/agent/findings/KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md` — LEFT (owner register). Source
  suggestion at page lines 98–102; pointer-state ring for
  `src/components/settings-sync/CalendarSection.tsx:199-221`. No plan row added.
- `docs/agent/findings/KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md` — PLAN ROW + LEFT. Plan row
  `PHASE B — Keeper copy in Import / Export hub (IMPORT-EXPORT-HUB-WORDS-1)` in
  `docs/plans/workorder-after-tag-tidy.yaml`; code paths in the row are
  `src/components/hub/HubImportsPanel.tsx`, `src/components/importExport/ExportersSection.tsx`,
  `src/components/hub/HubHeader.tsx`,
  `src/hooks/workspaceStore/collectionBackupImportActions.ts` and
  `src/domain/importedAnimalCompleteness.ts`. Left item: Formal Pedigree print-to-PDF hint
  (`docs/agent/state/exporter-labels-match-files.md:75-81`).
- `docs/agent/findings/EMPTY_STATES_2026-12-15.md` — PLAN ROW. One combined row
  `PHASE B — Empty states and dead copy (EMPTY-STATES-1)` covers both page suggestions (lines
  222–236): Economics/Mileage/Settings empty states in
  `src/components/economics/LedgerTab.tsx`, `src/components/MileageTaxPanel.tsx`,
  `src/components/settings-sync/CalendarSection.tsx`; dead sentence in
  `src/components/breeding/PairingLoggerSection.tsx:127` and Shows picker in
  `src/components/ShowsScreen.tsx:725`.
- `docs/agent/findings/ERROR_MESSAGES_2026-12-15.md` — PLAN ROW. Row
  `PHASE B — Error message words (ERROR-WORDS-1)` covers the 28 remaining FAIL messages (source
  `docs/agent/findings/ERROR_MESSAGES_2026-12-15.md`) and lists the message files from the
  findings table; keep the boot lock in `src/App.tsx` for S15.
- `docs/agent/findings/KEEPER_WALK_ANIMAL_RECORD_2026-12-15.md` — LEFT (owner register, soft).
  Source suggestion at page lines 339–344; code refs include
  `src/components/herd/HerdCareJournal.tsx:544`,
  `src/components/herd/AnimalEditorSections.tsx:380,436,1034-1093` and
  `src/components/herd/HerdOverlays.tsx:271`. No plan row added.
- `docs/agent/findings/KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md` — LEFT (three
  owner-register rows). Source suggestions at page lines 386–401. No plan row added; page note
  says findings 6 and 9 share the wording fix in the file 2 plan row.
- `docs/agent/findings/KEEPER_WALK_BREEDING_AND_KINDLING_2026-12-15.md` — LEFT (four
  owner-register rows). Source suggestions at page lines 425–447; code refs in the findings
  include `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx` and the kindling count
  fields. No plan row added.
- `docs/agent/findings/KEEPER_WALK_SETTINGS_AND_DEVICE_SETUP_2026-12-15.md` — LEFT (owner
  register). Source suggestion at page lines 492–496; code refs include
  `src/components/InstallTapNotice.tsx`, `src/components/settings-sync/BackupInstallShortcutsSection.tsx`,
  `src/components/settings-sync/useSettingsSyncBindings.tsx` and
  `src/engine/primitives/browserRuntimeSurfaces.ts:440`. No plan row added.
- `docs/agent/findings/KEYBOARD_AND_CONTROL_NAMES_2026-12-15.md` — LEFT (owner register). Source
  suggestion at page lines 522–525; findings 9–28 (findings lines 141–188 and second-pass page
  lines 502–508) cover the 20 visible-label fields. No plan row added.
- `docs/agent/findings/LOW_END_ONBOARDING_2026-12-15.md` — LEFT (owner register). Source
  suggestion at page lines 547–553; code refs `src/components/DeviceCapabilityCard.tsx:594` and
  `src/domain/deviceCapability.ts:299-300`. No plan row added.
- `docs/agent/findings/NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-15.md` — PLAN ROW + LEFT. Row
  `PHASE B — First-import copy (FIRST-IMPORT-COPY-1)` covers the plan suggestion at page lines
  612–620; left item is the starter CSV 3 example animals and one-tap Merge decision (soft).
  Code paths include `src/components/external-importer/useExternalImporterBindings.tsx`,
  `src/components/hub/HubImportsPanel.tsx`, `src/components/GettingStartedScreen.tsx`,
  `src/components/external-importer/ImportPreviewSection.tsx` and
  `src/components/external-importer/ImportReviewSection.tsx`.

### Batch 2 — `docs/agent/state/findings-second-pass-2-2026-12-18.md`

- `docs/agent/findings/ONE_THING_TWO_NAMES_2026-12-15.md` — LEFT. Suggested owner-register row
  `decision-one-thing-two-names-words` at page lines 69–71; 17 pairs; no register edit and no plan
  row.
- `docs/agent/findings/PHONE_WIDTH_PEDIGREE_CERTIFICATE_PRINT_2026-12-15.md` — PLAN ROW. Row
  `PHASE B — Phone-width Pedigree and certificate defects (PHONE-WIDTH-PEDIGREE-1)` covers page
  suggestion lines 94–95; code paths `src/components/pedigree/PedigreeControlsPanel.tsx`,
  `src/components/print-preview/PreviewToolbar.tsx`, `src/components/PrintPreviewModal.tsx`.
- `docs/agent/findings/TAP_TARGETS_AND_CONTRAST_2026-12-15.md` — PLAN ROW. Row
  `PHASE B — Tap targets under 44 px (TAP-TARGETS-44-1)` covers page suggestion lines 113–114;
  paths `src/index.css`, `src/components/`, `scripts/verify-a11y-targets.ts`.
- `docs/agent/findings/ZOOM_REFLOW_2026-12-15.md` — PLAN ROW. Row
  `PHASE B — Pedigree 200% reflow and remaining zoom rows (ZOOM-REFLOW-390-1)` covers page
  suggestion lines 151–152; paths `src/components/PedigreeScreen.tsx`,
  `src/components/pedigree/PedigreeControlsPanel.tsx`,
  `src/components/pedigree/PedigreeCanvas.tsx`, `src/components/print-preview/PreviewToolbar.tsx`.
- `docs/agent/findings/CSV_IMPORT_CLICKS_2026-12-16.md` — PLAN ROW + LEFT. Row
  `PHASE B — CSV import click and conflict wording (CSV-IMPORT-CLICKS-1)` covers page suggestion
  lines 195–196; paths `src/components/hub/HubImportsPanel.tsx`,
  `src/components/external-importer/ImportCommitSection.tsx`. The owner question on keeping
  current values as the default vs incoming (findings lines 88–91, 384–387) is listed under Left;
  the row includes the `or record the owner decision on current vs incoming` clause.
- `docs/agent/findings/DOC_REACHABILITY_2026-12-16.md` — PLAN ROW. Row
  `PHASE B — Orphan doc links (DOC-REACHABILITY-1)` covers page suggestion lines 252–253; paths
  `docs/agent/state/REMAINING_WORK.md`, `docs/README.md`, with the five
  `docs/plans/v4-engine-prep-set-*-of-5-*.md` plans.
- `docs/agent/findings/NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-16.md` — LEFT. Suggested
  owner-register row `decision-new-keeper-walk-words` at page lines 371–373; includes the
  pending-edit sentence and all remaining walk wording/UX items. No plan row added.

### Batch 3 — `docs/agent/state/findings-second-pass-3-2026-12-18.md`

- `docs/agent/findings/OFFLINE_INVENTORY_2026-12-16.md` — PLAN ROW. Row
  `PHASE B — Offline recovery guard copy (OFFLINE-2-GUARD-WORDS-1)` covers page suggestion lines
  103–108; path `public/boot/guard.js:250-265`; keep online copy, add offline test, re-check 390
  and 1280.
- `docs/agent/findings/ONE_THING_TWO_NAMES_2026-12-16.md` — LEFT (owner register, soft). Source
  suggestion at page lines 132–135; all 23 pairs; no register edit and no plan row.
- `docs/agent/findings/SCREEN_READER_FLOW_2026-12-16.md` — PLAN ROW. Row
  `PHASE B — Breed combobox one field (BREED-PICKER-SR-1)` covers page suggestion lines 157–161;
  path `src/components/BreedPicker.tsx`; keep 57 options out of Tab order (R3-3).
- `docs/agent/findings/SLOW_SAVE_LOADED_STORE_2026-12-16.md` — LEFT (owner register, soft).
  Source suggestion at page lines 181–185; single-image SQLite write/verify design decision; no
  plan row added.
- `docs/agent/findings/STANDING_CHECK_COSTS_2026-12-16.md` — LEFT (owner register, soft; Bo or
  Kim). Source suggestion at page lines 199–204; three standing-check proposals; no plan row
  added.
- `docs/agent/findings/TWO_TABS.md` — PLAN ROW. Row `PHASE B — Asleep-tab catch-up test
  (TWO-TABS-ASLEEP-1)` covers page suggestion lines 232–236; path
  `src/hooks/workspaceStore/useSnapshotReload.ts:281-305` and its tests.
- `docs/agent/findings/EVERY_SCREEN_390_1280_2026-12-17.md` — PLAN ROW. Row
  `PHASE B — Pedigree and clipped-line fixes (EVERY-SCREEN-CLIPS-1)` covers page suggestion lines
  304–311; paths `src/components/pedigree/PedigreeCanvas.tsx`,
  `src/components/pedigree/PedigreeControlsPanel.tsx`; re-check 390 × 844 and 1280 × 900.
- `docs/agent/findings/ICS_AUTO_ADD_CSV_ROUNDTRIP_2026-12-17.md` — PLAN ROW + LEFT. Row
  `PHASE B — Calendar-import fixes (ICS-IMPORT-FIXES-1)` covers page suggestion lines 342–345;
  paths `src/components/CalendarImportModal.tsx`, `src/components/SpeciesEditorModal.tsx`,
  `src/components/TasksScreen.tsx`, `src/domain/calendarImportApply.ts`,
  `src/domain/importers/conflictResolver.ts`. Left item is Kim's five calendar-import choices
  (owner, soft), page lines 339–341.
- `docs/agent/findings/NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md` — PLAN ROW + LEFT. Row
  `PHASE B — New-keeper copy and layout fixes 2026-12-17 (NEW-KEEPER-WALK-12-17-1)` covers page
  suggestion lines 376–378; paths include `src/domain/backupArchive.ts`,
  `src/app/pedigreeAppWiring.ts`,
  `src/components/external-importer/useExternalImporterBindings.tsx`,
  `src/components/external-importer/ImportPreviewSection.tsx`,
  `src/components/HomeSpeciesScreen.tsx`, `src/components/UnifiedBackupVaultPanel.tsx`,
  `src/components/DialogShell.tsx`, `src/components/hub/HubImportsPanel.tsx`. Left item is keeper
  defaults and wording calls (owner, soft), page lines 372–374.
- `docs/agent/findings/ZOOM_REFLOW_200_400_2026-12-17.md` — PLAN ROW. Row
  `PHASE B — Zoom 200% and 400% clipped controls (ZOOM-REFLOW-200-400-1)` covers page suggestion
  lines 395–400; paths named in the findings include the Settings sections, editor, herd cards,
  hub, development header, print preview and Pedigree screen.

### Files touched

- `docs/plans/workorder-after-tag-tidy.yaml` (16 plain `[TODO]` rows added).
- `docs/agent/state/REMAINING_WORK.md` (regenerated by `npm run plans:index -- --write`).
- `docs/agent/state/findings-keep-homes-2026-12-18.md` (this page).
- `docs/README.md` and `docs/agent/README.md` (state-page rows).
- `docs/agent/team/wire/chats.md` and generated `docs/agent/team/wire/INDEX.md` (one wire entry).
- `src/app/adminPlanRunSummary.ts` (`openSteps` 13 to 29 at line 98, matching the 16 added rows).
