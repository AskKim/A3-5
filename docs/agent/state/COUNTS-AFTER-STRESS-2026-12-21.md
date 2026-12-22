SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — counts after a stress run (COUNTS-AFTER-STRESS-1), 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `COUNTS-AFTER-STRESS-1`, idle work shape 12 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: make a stress workspace with the real controls, read every count reader, compare each with the true number from the data, fix only a count that plainly lies, and check that Clear takes only its own rows.
**Base:** fresh `AskKim/A3-5` `origin/main` `47f0c30de` (`47f0c30de`), branch `freebuff/counts-after-stress-1`.
**Build stamp (walk):** keeper build served from `dist/` at base `/`: `assets/index-BUiUdIez.js`, `commit: 47f0c30d`, `builtAt: 2026-12-21T14:07:10.332Z`, `appVersion: 0.1.0-alpha.4`, `dev: false`. Walked at 390 × 844 in headless Chromium through Playwright with touch and phone emulation.
**Code changed:** none. No count plainly lied; the 4 wording differences and 2 context notes are listed for the owner.

## PART 1 — FOR HUMANS

### Result in one line

Every count reader agreed with the true number from the data, before and after the Clear. No count lied. The 4 wording differences (W1–W4) are listed below with 2 context notes (W5–W6): "animals" sometimes counts archived animals, sometimes only active animals; "Kindlings" counts Bred pairings; "Open Tasks" counts only open tasks; local backup snapshot rows show the numbers at snapshot time. Clear took only its own 18 rows.

### Exact stress run steps (390 × 844, real controls)

1. Fresh browser profile. Opened the keeper build → Getting Started → `Explore with a sample herd` (Rabbit) → `Finish`. Baseline: 293 animals (11 active, 282 archived), 3 breedings, 7 tasks (5 open, 2 done), 1 photo, 8 care logs.
2. **Add 12 animals.** Herd → `Add Rabbit` → `Keep both` → form: animal name `Stress Rabbit 01` … `Stress Rabbit 12`, ID `STR-101` … `STR-112`, sex Buck for odd numbers and Doe for even numbers, Breed `New Zealand`, Variety `Red`, Birth month `01`, day `15`, year `2026`, then `Save Rabbit`. After 12: `Active (23) Archived (282)`.
3. **Archive 2 animals.** Herd search `Stress Rabbit 11` → open the record → `Edit` → open fold `More details (optional) — owner, cost and sale` → tick checkboxes[0] `Archived (storage box for records)` → `Save Rabbit`. Same for `Stress Rabbit 12`. Then `Active (21) Archived (284)`.
4. **Log 8 breedings.** `/breeding/` → Sire and Dam selects, `Breeding Date`, `Breeding notes`, Initial Status `Bred`, `Schedule tasks` left checked → `Log Rabbit Breeding`. Pairs and dates: `Stress Rabbit 01 × 02` 2026-10-01; `03 × 04` 2026-10-01; `05 × 06` 2026-11-01; `07 × 08` 2026-11-01; `09 × 10` 2026-12-15; `01 × 04` 2026-12-15; `03 × 06` 2026-12-19; `05 × 08` 2026-12-20. Ledger went 3 → 11. Each breeding scheduled 6 tasks (48 tasks).
5. **Add 9 care entries.** Record `Stress Rabbit 01` → `Log weight or care` → type `Weight Check`, dates 2026-12-01, 03, 05, 07, 09, 11, 13; weights 8.2, 8.4, 8.6, 8.8, 9.0, 9.2, 9.4; notes `Stress weight 1` … `Stress weight 7` → `Save Entry` each time (7 entries). Record `Stress Rabbit 02` → 2 entries: 2026-12-02 weight 7.9 note `Stress care A`; 2026-12-12 weight 8.1 note `Stress care B`.
6. **Add 2 photos without a manual pick.** Record `Stress Rabbit 01` → `+ Add Photos` file input with `/tmp/stress-photo-1.png` (96 × 72) and `/tmp/stress-photo-2.png` (80 × 96). Record showed `Animal Photos (2)`.
7. **Import one file.** `/import-export/` → section 2B `Choose files to import` → `/tmp/stress-import.csv`: 15-column starter header + 20 rows `Stress Import 01` … `Stress Import 20` (IDs `STR-201` … `STR-220`, odd Buck and even Doe, DOB 2025-03-01, Breed New Zealand, Variety Red, weight 8 lb 4 oz or 7 lb 8 oz, Reg `REG-STR-201` … `REG-STR-220`, Species Rabbit, Legs 0, notes `Stress imported row 1` … `20`; rows 19 and 20 carried Sire_ID `STR-101` and Dam_ID `STR-102`). Preview: `Review Active / Archived (20 animals)`, `Merge 20 Animals Into This App`, and a line that said the import would replace 327 sample Rabbit records. Clicked `Merge 20 Animals Into This App`. Receipt: `Spreadsheet or backup file import complete: 20 new animals (0 parent links), 20 weights saved on the animals, 0 breedings, 0 care journal entries. Removed 327 of the app's own starter Rabbit records (sample data the app added, not your records).` Rows 19 and 20 were named as born before their dam (import DOB 2025-03-01, dam born 2026-01-15), so they kept 0 parent links. Results: 32 animals (30 active, 2 archived), 8 breedings, 9 care logs, 2 photos, 1 species.
8. **Two manual tasks for the Clear check.** `/tasks/` → `Add Task`: `Stress done overdue task`, due 2026-12-01 → `Save Task` → mark complete (`Complete Stress done overdue task`). `Add Task`: `Stress due today task`, due 2026-12-21 → `Save Task`, left open. Final pre-Clear totals: 50 tasks = 49 open + 1 done; 18 open tasks due before 2026-12-21.

**How the true numbers were proved:** at the end of the stress run the page `Timestamped Full Backup (.JSON)` was downloaded from Import/Export with `Leave sample animals and sample data out of backups` unchecked. The backup JSON holds the workspace arrays: `animals` 32, `breedings` 8, `tasks` 50 (49 open, 1 done, 18 open overdue, 1 open due today, 30 open due later), `careLogs` 9, `animalPhotos` 2, `speciesProfiles` 1. All 32 animals are Rabbit; 30 are active and 2 are archived (`Stress Rabbit 11` and `12`); 15 are male and 15 female; all are adults on 2026-12-21. The JSON download also adds a rolling safety copy, so the backup counts in the reader table were read before that download.

### Reader table (true numbers from the backup JSON, at 390 × 844)

| # | Reader · screen | What it shows | True number from the data | Verdict |
| --- | --- | --- | --- | --- |
| 1 | Dashboard · Rabbit Hub strip | `Rabbit Herd 32 (30 active)` | 32 animals: 30 active + 2 archived | Agrees. Wording W1: the first number counts archived animals. |
| 2 | Dashboard · Rabbit Hub strip | `Kindlings 8 active` | 8 breedings, all status `Bred`; 0 kindled | Agrees. Wording W3: "Kindlings" counts Bred pairings. |
| 3 | Dashboard · Tasks block | `Open Tasks 49`; `Open (49) Done (1)` | 49 open, 1 done, 50 tasks | Agrees. Wording W4: strip shows open only. |
| 4 | Herd · Active view | `Active (30) Archived (2)`; `Active hides 2 archived`; `Select All Shown (30)` | 30 active, 2 archived | Agrees. |
| 5 | Herd · Active view filters | `Bucks (15) Does (15)`; `Adults (30) Juniors (0) Kits (0)` | 15 male, 15 female active; all adults | Agrees. |
| 6 | Herd · Archived view | `Archived (2)`; `Bucks (1) Does (1)`; `Adults (2)`; `Select All Shown (2)` | 2 archived: 1 male, 1 female; both adults | Agrees. |
| 7 | Bench · Rabbit | `Bench Queue: 30 animals`; `0 / 30 logged this session (0%)`; `#1 of 30`; `Animal Walkthrough Queue (30)` | 30 active animals (2 archived excluded) | Agrees. Wording W2: "animals" here means active working animals. |
| 8 | Breeding · Rabbit | `Rabbit Breeding & Kindling Ledger (8)`; 8 ledger cards | 8 breedings, all `Bred` | Agrees. |
| 9 | Tasks · Rabbit | `49 open · 1 done`; 18 rows with `Overdue: …`; confirm text `Clear 18 overdue (outdated) tasks?` | 49 open, 1 done; 18 open tasks due before 2026-12-21 | Agrees. |
| 10 | Care · record `Stress Rabbit 01` | `Weights & Care Journal (7 entries)` | 7 care logs for that animal | Agrees. |
| 11 | Care · record `Stress Rabbit 02` | `Weights & Care Journal (2 entries)` | 2 care logs for that animal | Agrees. W5: no screen shows the workspace care total (9). |
| 12 | Reports · `/reports/` | `Reports is not switched on in this build.` | No counts: `reports` is hidden in the keeper build | Not a reader in this build. |
| 13 | Settings · Storage & Photos panel | `2 photos · 1280px · Crisp & Lean`; `Image Optimization Profile 2 photos · 1.7 KB (-94% saved)` | 2 photos, 1.7 KB | Agrees. |
| 14 | Settings · Backup, Install & Shortcuts panel | `4 backup snapshots`; `4 local backup snapshots` | 4 local backups listed (1 local + 3 rolling) | Agrees. |
| 15 | Import/Export · top summary | `All Records 32 animals · 8 breedings 1 species · 50 tasks`; `Stored Photos 2 photos · 1.7 KB`; `Photos Folder Backup (2) (.ZIP)`; `Offloaded animals (0)` | 32 animals (incl. 2 archived), 8 breedings, 1 species, 50 tasks, 2 photos, 0 offloaded | Agrees. W1: "All Records" counts archived. |
| 16 | Import/Export · Local Backups | `Local Backups 4 snapshots 1 saved locally · 3 rolling`; `Local Backups (4)`; rows: `Monthly Auto · Local backup · v6 · 294 animals · 1 photo`; `Rolling IndexedDB … 32 animals · 2 photos` (twice); `Rolling IndexedDB … 305 animals · 3 photos` | 4 backups = 1 saved locally + 3 rolling; each row is the state at snapshot time | Agrees. Wording W6: row numbers are snapshot numbers, not current workspace numbers. |
| 17 | Import/Export · 2B import preview and receipt | `Review Active / Archived (20 animals)`; `Merge 20 Animals Into This App`; receipt `20 new animals (0 parent links), 20 weights saved on the animals, 0 breedings, 0 care journal entries. Removed 327 of the app's own starter Rabbit records` | 20 rows imported; 0 parent links (DOB order); sample data replaced; final 32 animals | Agrees. |
| 18 | Tasks · after Clear | `31 open · 1 done`; message `Cleared 18 overdue tasks.` | 32 tasks: 31 open, 1 done; 0 open overdue | Agrees. |
| 19 | Dashboard · after Clear | `Open Tasks 31`; `Open (31) Done (1)`; `Rabbit Herd 32 (30 active)` | 31 open, 1 done; 32 animals (30 active) | Agrees. |
| 20 | Import/Export · after Clear | `All Records 32 animals · 8 breedings 1 species · 32 tasks`; `Stored Photos 2 photos · 1.7 KB` | 32 animals, 8 breedings, 1 species, 32 tasks, 2 photos | Agrees. |

### Differences named

**True defects: none.** No keeper acts on a wrong number in this run. No code was changed, so there is no red-first test.

| # | Kind | Screen | Difference | Why it is wording, not a defect |
| --- | --- | --- | --- | --- |
| W1 | Wording | Dashboard strip `Rabbit Herd 32 (30 active)`; Import/Export `All Records 32 animals` | The first number counts the 2 archived animals as well as the 30 active ones. | Both places put the active number beside it or say `All Records`; the Herd screen spells the split out as `Active (30) Archived (2)`. Owner may prefer `32 animals (30 active)` or `32 total`. |
| W2 | Wording | Bench `Bench Queue: 30 animals`; `Animal Walkthrough Queue (30)` | "animals" means the 30 active animals; the 2 archived are not in the queue. | The Bench is a working-herd walkthrough; archived animals are not walked. The number matches Herd `Active (30)`. Owner may prefer `30 active animals`. |
| W3 | Wording | Dashboard strip `Kindlings 8 active` | The label uses the species birth-event word `Kindlings`, but the 8 records are Bred pairings and 0 are kindled. | The count is the 8 active breedings (matches the Breeding ledger (8)). Owner may prefer `Breedings 8 active` or `8 bred`. |
| W4 | Wording | Dashboard `Open Tasks 49` vs Tasks `49 open · 1 done` vs Import/Export `50 tasks` | One reader counts open tasks only; another shows open and done; the export summary counts all tasks. | Each number is true for what its label says; the extra done task explains the 1 difference. |
| W5 | Wording | Care `Weights & Care Journal (7 entries)` and `(2 entries)` | The heading counts only that animal's care logs. No screen shows the workspace care total (9). | It says `Care Journal` inside one animal record; 7 and 2 are true for those animals. |
| W6 | Wording | Import/Export `Local Backups` rows | Snapshot rows show their own old counts: `294 animals · 1 photo` (local backup), `305 animals · 3 photos` (rolling safety copy from before the import replaced the sample herd), `32 animals · 2 photos` (current). | Each row is a saved copy with its own date/size; the count of 4 backups agrees with Settings `4 backup snapshots`. |

Also noted, not a count difference: the 2B import of the 15-column starter file replaces that species' sample herd. The preview said this before the click, and the receipt said `Removed 327 of the app's own starter Rabbit records`. Our 12 added animals and 2 photos stayed.

### Clear takes only its own rows

On `/tasks/` the button `Clear outdated and overdue tasks` opened the confirm group `Confirm clear outdated and overdue tasks` with:

- `Clear 18 overdue (outdated) tasks? They will be deleted.`
- the 18 titles, each with its due date (for example `Palpation Check: Stress Rabbit 02 (× Stress Rabbit 01) — Oct 15, 2026`, `Place Nestbox … — Oct 29, 2026`);
- the note: `Only open tasks due before today are deleted. Completed tasks, tasks due today or later, tasks with no due date, and animals are not touched.`
- buttons `Clear 18 tasks` and `Cancel`.

Pressed `Clear 18 tasks`. Message: `Cleared 18 overdue tasks.` Proof from the backup JSON before and after:

| Check | Result |
| --- | --- |
| Tasks removed | 18 |
| Open overdue tasks before | 18 |
| Removed set = open tasks due before 2026-12-21 | Yes, same 18 ids |
| Completed task due 2026-12-01 (`Stress done overdue task`) | Kept (done = 1 after) |
| Open task due today 2026-12-21 (`Stress due today task`) | Kept |
| Open tasks due after today | 30 kept |
| Animals, breedings, care logs, photos, species profiles, all other arrays | Unchanged (32 animals, 8 breedings, 9 care logs, 2 photos, 1 species) |
| Readers after Clear | Tasks `31 open · 1 done`; Dashboard `Open Tasks 31`, `Open (31) Done (1)`; Import/Export `32 tasks`; all agree with the 32 tasks in the JSON |

Two other Clear buttons were checked and delete no rows:

- Herd: typed `zzz-no-such` in the Herd search → `No rabbit records match`; pressed `Clear herd search` → search emptied and `Select All Shown (30)` returned. Animals stayed 32.
- Breeding: typed `zzz-no-such` in `Filter breeding ledger` → 0 cards; pressed `Clear breeding search` → `Rabbit Breeding & Kindling Ledger (8)` and 8 cards returned.

### The one fix

**None.** Every reader agreed with the data, and Clear removed only its own 18 overdue open task rows. Per the job rule, no code change and no red-first check were made. W1–W6 wait for the owner's wording call.

**Next job:** owner wording call on W1–W3 (whether `animals` on the Dashboard strip and Import/Export summary says total includes archived; whether Bench says active animals; whether the Dashboard strip says `Breedings` instead of `Kindlings`), then no code change unless the owner picks new words.

## PART 2 — FOR AI / DEVELOPERS

- **Walk method:** fresh browser profile, keeper build served from `dist/` at base `/`; 390 × 844, DPR 2, touch and phone emulation, headless Chromium through Playwright. Stress workspace built only through visible controls: `Add Rabbit` (after `Keep both` on the sample-before-add dialog), record `Edit` → Archived checkbox, Breeding logger, record `Log weight or care` → `Save Entry`, record `+ Add Photos` file input, Import/Export 2B `Choose files to import` → `Merge 20 Animals Into This App`, Tasks `Add Task`/`Save Task`. No app state was injected.
- **Truth source:** Import/Export `Timestamped Full Backup (.JSON)` with the sample-exclusion switch off (`input[id$="-backup-exclude-sample"]` unchecked); the JSON top-level arrays `animals` (32), `breedings` (8), `tasks` (50 then 32), `careLogs` (9), `animalPhotos` (2), `speciesProfiles` (1). Task open test: `!(completed || completedAt || done || status === 'Done')`; overdue test: open and `dueDateIso` is a YYYY-MM-DD before `2026-12-21`. Backup JSON files were written to `/tmp/stress-backup-baseline.json`, `/tmp/stress-backup-after-stress.json`, `/tmp/stress-backup-after-clear.json`.
- **Import side effect:** in 2B, a 15-column starter-shape CSV for Rabbit with sample Rabbit records present replaces the species' sample data. `ImportPreviewSection.tsx` (around line 172) shows this before commit; the commit receipt repeats `Removed 327 of the app's own starter Rabbit records`. Our first CSV had 16 cells on row 3 and was skipped (`row 4 has 16 cells but the header has 15`); the final CSV has 20 clean 15-column rows and imported all 20. Rows 19–20 asked for parent IDs `STR-101`/`STR-102`; the importer reported 0 parent links and named the rows as born before their dam (2025-03-01 vs 2026-01-15).
- **Count sources checked for mismatches:** `SpeciesPulseStrip.tsx` (`{animals.length} ({activeHerdCount} active)` at line 102, `activeGestations.length` labelled with `speciesProfile.birthEventLabel`), Herd status/sex/age selects (`HerdScreen.tsx`), `BenchScreen.tsx` queue (active-only), `TasksScreen.tsx` header and `selectOutdatedTasks` in `src/domain/taskMaster.ts:279` (open, dated, before today), `HerdCareJournal.tsx` heading (per-animal log count), Import/Export summary and Local Backups, Settings Storage and Backup panels. `StorageStressPage.tsx` is Admin-only and not in the keeper build; it was not reachable and not used.
- **Counts to expect if this run is repeated on the same dates:** 32 animals (30 active, 2 archived; 15 male, 15 female; 30 adults), 8 breedings (all Bred), 50 tasks before Clear (49 open, 1 done, 18 open overdue, 1 open due today, 30 open due later), 32 tasks after Clear (31 open, 1 done), 9 care logs (7 on Stress Rabbit 01, 2 on Stress Rabbit 02), 2 photos (1.7 KB), 1 species. Overdue numbers depend on the real date; on 2026-12-21 the 18 cleared tasks were the ones due Oct 15 – Dec 13, 2026.
- **Nothing else changed:** no source, test, route, storage, gate, ceiling, prompt, release file, staging file or deploy change. Temporary walk scripts were deleted before commit.

### Checks

| Check | Exit | Result |
| --- | --- | --- |
| `npm run rules:load` | 0 | PASS |
| `npm run knowledge:write` | 0 | PASS (after docs added) |
| `npm run verify:gates` | 0 | PASS |
| `git diff --check` | 0 | clean |
| `npm run verify:wire` | 0 | PASS |
| `npm run verify:wire-index` | 0 | PASS |
| `npx tsc --noEmit`, changed tests, `verify:a11y-targets`, `npm run build` | — | Not run: no code changed; the walk used the keeper build `assets/index-BUiUdIez.js` (`47f0c30d`, built 2026-12-21T14:07:10.332Z) |
