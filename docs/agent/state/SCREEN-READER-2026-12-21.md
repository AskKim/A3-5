# Screen reader one-flow walk — add a rabbit, edit it, save a backup — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Shape:** 20 of `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` — screen reader on, one flow walked.
**First walk:** Look and record only. No source, copy, test, rule, gate, workflow or budget changed.
**Fix row (same day):** Code, tests and docs for the seven bad names; names, ids and labels only; no visual redesign, no new control; `src/App.tsx` untouched.
**Base:** Fresh `origin/main` `f01423cc9` for the first walk; fresh `origin/main` `48554acc8` for the fix row. First-walk dev page stamp `repo f01423cc9 · page f01423cc`.
**Screen reader view:** Chromium accessibility tree (`Accessibility.getFullAXTree`) at 390 × 844 with touch emulation. A real screen reader was not run.

## PART 1 — FOR HUMANS

### The flow walked

Fresh workspace `Willow Bend`, Rabbit only:

1. Onboarding: `Willow Bend`, Rabbit only, `Add your first animal`, Finish setup.
2. Add a rabbit: `Register your first animal` → `Add Rabbit`, name `Clover`, sex `Doe`, weight `5` lb, no breed → `Save Rabbit` → no-breed prompt → `Save Anyway`.
3. Edit it: open `Clover` → `Edit` → rename `Clover Edited` → `Save Rabbit` → no-breed prompt → `Save Anyway`.
4. Save a backup: banner `Save a backup` (saves a rolling browser snapshot; toast says it saved 1 animal, 0 photos) → follow the banner's own instruction to `Import/Export` → `Complete Backup (.ZIP)`.

### Fix row result (same day)

**New count: 0 bad names** (down from 7 controls across 3 defects).

Fresh browser read on the fixed dev build at 390 × 844, fresh storage: workspace `Willow Bend`, Rabbit only, add `Clover` `Doe` 5 lb, edit to `Clover Edited`, save a backup. Import/Export showed 5 snapshots (2 saved + 3 rolling) and no duplicate DOM ids. Every one of the seven controls now has a clear name:

| # | Screen | Control | Name now |
|---|---|---|---|
| 1 | Import/Export → System Backup → Local backups | `Manual Backup` `Restore` button | `Restore Manual Backup from 12/21/2026, 4:41:02 AM, 2.0 KB` |
| 2 | Import/Export → System Backup → Local backups | `Monthly Auto` `Restore` button | `Restore Monthly Auto from 12/21/2026, 4:40:26 AM, 2.0 KB` |
| 3 | Import/Export → System Backup → Local backups | Rolling `Restore` button, 4:41:02 AM | `Restore Rolling IndexedDB Snapshot (Fallback) from 12/21/2026, 4:41:02 AM, 1.6 KB` |
| 4 | Import/Export → System Backup → Local backups | Rolling `Restore` button, 4:40:49 AM | `Restore Rolling IndexedDB Snapshot (Fallback) from 12/21/2026, 4:40:49 AM, 1.6 KB` |
| 5 | Import/Export → System Backup → Local backups | Rolling `Restore` button, 4:40:26 AM | `Restore Rolling IndexedDB Snapshot (Fallback) from 12/21/2026, 4:40:26 AM, 1.6 KB` |
| 6 | Import/Export → Exporters → Formal Pedigree | `Subject Animal` combobox | `Subject Animal`, value `Clover Edited · Rabbit` |
| 7 | Import/Export → Exporters → Animal Transfer File | `Subject Animal` combobox | `Subject Animal`, value `Clover Edited · Rabbit` |

Each `Restore` name uses the row's own kind, date and size. The visible button text is still `Restore`; the sound name is longer. Each `Subject Animal` picker has its own DOM id and label, so each label reads once and each picker has the animal value.

### First walk result (before fix)

**Bad names found: 7 controls, across 3 distinct name defects.**

- **5** backup `Restore` buttons all say only `Restore`.
- **1** `Subject Animal` picker says **nothing**.
- **1** `Subject Animal` picker says `Subject Animal Subject Animal`.
- **0** number-only names. **0** single-letter-only names. **0** punctuation-only names.

### Worst three (ranked)

1. **Five `Restore` buttons, Import/Export → System Backup → Local backups.** Every button says `Restore`, with no backup name or date. A keeper with ears only cannot tell which snapshot the button will restore. Five different rows:
   - `Restore` for `Manual Backup · 12/21/2026, 4:14:18 AM`
   - `Restore` for `Monthly Auto · 12/21/2026, 4:13:17 AM`
   - `Restore` for `Rolling IndexedDB Snapshot (Fallback) · 12/21/2026, 4:22:05 AM`
   - `Restore` for `Rolling IndexedDB Snapshot (Fallback) · 12/21/2026, 4:14:18 AM`
   - `Restore` for `Rolling IndexedDB Snapshot (Fallback) · 12/21/2026, 4:14:15 AM`
2. **`Subject Animal` picker, Import/Export → Exporters → Animal Transfer File.** It says **nothing**; only its value `Clover Edited · Rabbit` is heard. A keeper cannot know what the picker chooses. It should say `Subject Animal`.
3. **`Subject Animal` picker, Import/Export → Exporters → Formal Pedigree.** It says `Subject Animal Subject Animal`. A keeper hears the label twice and cannot tell whether two labels mean two choices. It should say `Subject Animal`.

### Every bad-name control

| # | Screen | Control and context | What it said | What it should say |
|---|---|---|---|---|
| 1 | Import/Export → System Backup → Local backups | `Restore` button, `Manual Backup · 12/21/2026, 4:14:18 AM` row | `Restore` | `Restore Manual Backup from Dec 21, 2026, 4:14 AM` |
| 2 | Import/Export → System Backup → Local backups | `Restore` button, `Monthly Auto · 12/21/2026, 4:13:17 AM` row | `Restore` | `Restore Monthly Auto backup from Dec 21, 2026, 4:13 AM` |
| 3 | Import/Export → System Backup → Local backups | `Restore` button, `Rolling IndexedDB Snapshot (Fallback) · 12/21/2026, 4:22:05 AM` row | `Restore` | `Restore Rolling IndexedDB backup from Dec 21, 2026, 4:22 AM` |
| 4 | Import/Export → System Backup → Local backups | `Restore` button, `Rolling IndexedDB Snapshot (Fallback) · 12/21/2026, 4:14:18 AM` row | `Restore` | `Restore Rolling IndexedDB backup from Dec 21, 2026, 4:14 AM` |
| 5 | Import/Export → System Backup → Local backups | `Restore` button, `Rolling IndexedDB Snapshot (Fallback) · 12/21/2026, 4:14:15 AM` row | `Restore` | `Restore Rolling IndexedDB backup from Dec 21, 2026, 4:14 AM` |
| 6 | Import/Export → Exporters → Formal Pedigree | `Subject Animal` combobox, value `Clover Edited · Rabbit` | `Subject Animal Subject Animal` | `Subject Animal` |
| 7 | Import/Export → Exporters → Animal Transfer File | `Subject Animal` combobox, value `Clover Edited · Rabbit` | Nothing (empty name; value heard as `Clover Edited · Rabbit`) | `Subject Animal` |

Counts by kind:

| Kind | Count |
|---|---:|
| Empty name (nothing) | 1 |
| Wrong name | 6 (5 `Restore` buttons + 1 doubled `Subject Animal`) |
| Number only | 0 |
| Single letter only | 0 |
| Punctuation only | 0 |
| **Total bad names** | **7** |

### What read clean

- **Onboarding:** start cards read their full titles and descriptions; fields and buttons (`Keep My Workspace`, `Name`, `Back`, `Continue`, `Been here before?`) are named.
- **Home, empty:** `Add your first animal` and every other control are named.
- **Add Rabbit and Edit Clover dialogs:** all fields, sex group, birth date, weight and unit, breed, variety, sire, dam, registration, breeder, owner, memo, ownership buttons and checkboxes are named. `Save Rabbit`, `Go Back` and `Save Anyway` are named.
- **Herd after save:** search, filters, sort, breed view, view toggles, `Add Rabbit`, select-all and row actions (`Open Clover`, `Select Clover`) are named.
- **Clover record and after rename:** tabs, row actions, toast dismiss button and Edit controls are named.
- **Backup banner:** `Save a backup`, `Open Backups`, `Remind me in 24 hours` and `Dismiss save notice` are named. The saved toast is dismissed by `Dismiss save notice`.
- **Import/Export System Backup:** `Complete Backup (.ZIP)`, `Timestamped Full Backup (.JSON)`, `Database Only (.JSON, Skip Photos)`, `Herd (.CSV)`, `Photos Folder Backup (0) (.ZIP)`, `Download Raw .SQLITE DB`, `Verified Pre-Upgrade Snapshot`, `Offloaded animals (0)`, `Connect Backup Folder`, `Optional backup snapshot note`, `Save Snapshot Now`, backup `Delete` buttons and import controls are named. Only the five `Restore` buttons and the two `Subject Animal` pickers are bad.

### Clumsy, not counted as bad names

- Several checkboxes run the label and the help text together with no pause: `Archived` help text, `Needs review` help text, `Cull flag` help text, `Protect exported backups with a passphrase NOT NEEDED FOR MOST KEEPERS`, and `Leave sample animals and sample data out of backups Applies to .JSON, .ZIP and .CSV downloads...`. They are long but still say what they do.
- `Download Starter CSV Template` appears twice (Import and Export sections). Both do the same thing, so it is repeated, not a wrong name.

### Not checked

- Real screen-reader speech (NVDA, JAWS or VoiceOver); only the Chromium accessibility tree was read.
- Native date-picker controls (not opened).
- Actually pressing `Restore`, `Delete`, `Merge` or `Replace`; names were read, actions were not run. `Complete Backup (.ZIP)` was pressed in the first walk and the download was triggered; the downloaded file was not opened.
- Other species, sample herd, larger data, other flows and desktop width.
- Onboarding step 3 start cards were walked and source/test names show full labels; a second full accessibility capture after the first walk timed out.
- Fix row did not rerun the full flow or the full screen sweep; it read the seven fixed controls again and ran focused tests, lint, bundle budget and gates. The coverage floor was not run because `verify:gates` runs the half-gates only.

## PART 2 — FOR AI / DEVELOPERS

- **Method:** fresh browser storage; dev server on fresh `origin/main` `f01423cc9`; CDP `Emulation.setDeviceMetricsOverride` 390 × 844, `Emulation.setTouchEmulationEnabled`, `Accessibility.enable`, `Accessibility.getFullAXTree`. Captured onboarding steps 1-2, Home empty, Add Rabbit (optional panels open and Breed list open), no-breed prompt, Herd after add, Clover record, Edit Clover (optional panels open), no-breed prompt, record after rename, backup banner, backup toast, Import/Export all sections. Clicked `Complete Backup (.ZIP)`.
- **Bad-name rule:** count each control whose accessible name is empty, number-only, single-letter-only, punctuation-only, or wrong/ambiguous for that control's own target. Count is per control on the screen, not per root cause.
- **Count (first walk):** 7 controls = 3 distinct defects. The five `Restore` buttons were distinct targets with the same bare name. The two `Subject Animal` pickers shared duplicate DOM id `_r_j_-pedigree-animal-select`: both labels in `src/components/importExport/ExportersSection.tsx` pointed at that id, so the Formal Pedigree picker bound both labels (`Subject Animal Subject Animal`) and the Animal Transfer File picker bound none (empty name). The `Restore` buttons had no `aria-label`, `title` or `aria-describedby`; each row's visible backup name was outside the button's accessible name.
- **Fix row:** `src/components/UnifiedBackupVaultPanel.tsx` now gives each restore button an `aria-label` from `restoreBackupButtonName(kind, timestampIso, byteSize)`, using the row's visible kind label, `toLocaleString('en-US')` timestamp and `formatByteSizePure(byteSize)`; the visible `Restore` text and layout stay the same. `src/components/importExport/ExportersSection.tsx` now makes the id per card: `${baseId}-pedigree-animal-select-${exp.id}`, and the card's label `htmlFor` points at the same id. No new state, control or visual style.
- **Fix row checks:** focused tests in `src/components/__tests__/componentsModalBacklogResiduals.test.tsx`, `importExportHubModes.render.test.tsx`, `tierARecoveryAndEditor.render.test.tsx` and `backupExportSurfaces.render.test.tsx` — 4 files, 117 tests pass; `npm run lint` (`tsc --noEmit`) pass; `npm run verify:bundle-budget` pass both directions with no ceiling raised (dev preview 115 chunks / 673 edges / 134 entries / 4918 KiB precache, boot 23 chunks / 1216 KiB; keeper 107 / 627 / 127 / 4606 KiB, boot 23 / 1213 KiB); `npm run verify:gates` pass; `npm run knowledge:write` regenerated `KNOWLEDGE_BASE.md`. Fresh read: Chromium AX tree at 390 × 844 on the fixed dev build, 5 snapshots, 0 duplicate DOM ids, 5 named Restore buttons and 2 named `Subject Animal` pickers (ids ending `-formal-pedigree-htm` and `-single-animal-transfer-file`) with value `Clover Edited · Rabbit`.
- **Scope:** First walk: docs only. Fix row: code, tests, generated `KNOWLEDGE_BASE.md` and docs; names, ids and labels only; no visual redesign or new control; `src/App.tsx` untouched.
