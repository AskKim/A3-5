SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# After a stress run: do all readers agree, and what does Clear remove?

**Last-Edited Timestamp:** 2026-12-16

**Job:** idle-work job 12 (Tier A, look and record only; no code, copy or data changed).

## PART 1 — FOR HUMANS

### The short answer

After one **Admin → Storage Stress → Small** run, every screen read the rows at once — no screen
was stale and nothing needed a reload. The numbers still differed, because each screen counts a
different thing:

- **300** is the Storage Stress animal count (species hub, Herd, Reports roster).
- **360** is every Storage Stress record the species hub's Delete All button would remove:
  300 animals + 30 litters + 30 photos.
- **361** is what Storage Stress's Clear removes: those 360 rows plus the one synthetic
  `Storage Stress` species profile row.
- **363** is the whole workspace's "saved records" on Home and Settings → Storage: 300 stress
  animals + 30 stress litters + 30 stress photos + 3 real rabbits. It is not an animal count.
- **3 / 2 / 2** are the three Rabbit numbers: the hub says 3 rabbits (2 active), the Herd list says
  Active (2) and Archived (1), and Reports says 2 rows even though it prints `Filter: All`.
  The retired rabbit is hidden by the active-only filter, not lost.

A keeper asking "how many animals do I have" should believe the hub's 3 rabbits (or the Herd's
Active 2 for active only), and for Storage Stress the 300 animals. A keeper asking "what will Clear
remove" should believe the 361 on the Storage Stress page. A keeper asking "how many records are
saved" gets 363 on Home and in Storage, which is a mix of animals, litters and photos.

**Clear took only its own rows.** In this fresh workspace with 3 real rabbits and the Small batch
(361 stress rows), Clear reported `Removed 361 rows in 322 ms` and `Only rows with the stress- prefix
were touched.` After Clear the 3 rabbits were still there: 2 Active, 1 Retired, Keeper One's record
still opened, Keeper Three still showed in Archived, the Rabbit hub still said `3 (2 active)`, and
Home and Storage fell from `363 saved records` to `3 saved records` and from `30 photos` to
`0 photos`. The Storage Stress species disappeared from Home, the Herd species switcher and the
Reports species buttons.

### Build stamp beside the table

| Item | Value |
| --- | --- |
| Source tree | fresh `origin/main` at `6e5387107` (short `6e538710`) |
| Build | `dist/build.json`: `assets/index-Plo9lZ8K.js` (`Plo9lZ8K`), `appVersion 0.1.0-alpha.3`, `builtAt 2026-12-16T08:46:53.895Z`, `dev: false`; Settings showed `build Plo9lZ8K · 6e538710 · built 2026-12-16 03:46` |
| Build kind | audit build: `PEDIGREE_HIDDEN_AUDIT=1` with `GITHUB_REPOSITORY=AskKim/A3-5` and `DEV_PAGES_REPO=AskKim/A3-5`, so Admin, Reports and Economics exist for the walk; browser-local module overrides set `admin`, `reports`, `economics` to `active` |
| Browser | chat Cloud browser tab on the preview host, Playwright Chromium, desktop viewport, fresh profile, service worker blocked |
| Workspace | fresh `My Workspace` empty workspace plus 3 rabbits added through `Add Rabbit`: Keeper One (`K12-001`, Buck, Active), Keeper Two (`K12-002`, Doe, Active), Keeper Three (`K12-003`, Doe, Retired) |
| Stress run | Admin → Storage Stress → **Small**: `300 animals · 30 litters · 90 weigh-ins · 30 photos`; finished `361 of 361 rows this run · 0 already on disk · 249 ms`, report `361 rows in 0.2 seconds`, `3.5 MiB` database writes, `9.1 MiB` whole-site browser estimate |

### The count table, side by side — after Small, before Clear

| # | Screen | Exact words seen on screen | Count shown |
| --- | --- | --- | --- |
| 1 | **Admin → Storage Stress** | `Keeper rows found there: 0. Rows Clear will remove now: 361.` · `Rows now marked: 361.` · `361 of 361 rows this run · 0 already on disk · 249 ms` · `Finished: Small 361 rows in 0.2 seconds` · `Space this app uses in this browser: 9.1 MiB` | **361 marked rows** (300 animals + 30 litters + 30 photos + 1 species row); 361 written this run |
| 2 | **Home** (`/`, All Species) | `363 saved records · no set record limit` · `Your Livestock (2)` · cards `Rabbit` and `Storage Stress` (no animal count on either card) | **363 saved records**; **2 species**; no per-species animal count |
| 3 | **Species hub / Dashboard** (`/dashboard/`, Storage Stress active) | `Storage Stress Herd 300 (300 active)` · `Clear Non-Testing Data (300 storage stresses, 30 breedings, 30 photos)` · `Delete All Storage Stress Records (360)` · `Delete or migrate all 360 Storage Stress records` | **300 animals (300 active)**; **360 records** for Delete All |
| 4 | **Species hub / Dashboard** (`/dashboard/`, Rabbit active) | `Rabbit Herd 3 (2 active)` · `Clear Non-Testing Data (3 rabbits)` · `Delete All Rabbit Records (3)` | **3 animals (2 active)**; **3 records** |
| 5 | **Herd list** (`/herd/`, Storage Stress active) | `Active (300)` · `Archived (0)` · `Bucks (150)` · `Does (150)` · `Adults (300)` · `Select All Shown (300)` · `Viewing 1–16 of 300` | **300 active**; **300 total** (16 rows rendered in the virtual window) |
| 6 | **Herd list** (`/herd/`, Rabbit active) | `Active (2)` · `Archived (1)` · `Active hides 1 retired.` · `Select All Shown (2)` · `Viewing 1–2 of 2`; Archived tab: `Keeper Three`, `Viewing 1–1 of 1` | **2 active**; **1 archived (retired)**; **3 total in species** |
| 7 | **Animal record** (`/herd/`, stress animal `Ash 00010`) | `STRESS-000010 · Storage Stress · Active` · `Weight 3 lb 5 oz` · `Show Legs / GC 1` · `1/3 legs` · `Shows: 0` · `Animal Photos (1)` · `Weights & Care Journal (0 entries)` · `Notes: storage-stress-generated` | **1 photo**; **0 care/weight entries**; **0 shows**; **1 leg / 1 of 3 to GC** |
| 8 | **Animal record** (`/herd/`, real rabbit `Keeper One`) | `K12-001 · Rabbit · Active` · `0/3 legs` · `Animal Photos (0)` · `Weights & Care Journal (0 entries)` | **0 photos**; **0 care entries**; **0 legs** |
| 9 | **Reports** (`/reports/`, Storage Stress selected) | `Storage Stress Only · 28 reports · Unit: lbs / oz` · `Storage Stress Only · Inventory · Filter: All · 300 rows` · `Active Storage Stress` · `Showing 300 of 300 entries` · `Viewing 1–17 of 300 rows (CSV & Print include all rows)` | **300 rows** |
| 10 | **Reports** (`/reports/`, Rabbit selected) | `Rabbit Only · 28 reports · Unit: lbs / oz` · `Rabbit Only · Inventory · Filter: All · 2 rows` · `Active Rabbit` · `Showing 2 of 2 entries` · `Viewing 1–2 of 2 rows` | **2 rows** (active only; Keeper Three is not listed) |
| 11 | **Economics** (`/economics/`, Storage Stress active) | `Storage Stress Only` · `Storage Stress Economics & Yields` · `Expenses, Receipts & P&L (0)` · `Meat & Pelt Yields (0)` · `Mileage & Tax Log (0)` · `Per Litter (30)` · `Per Animal (0)` | **30 litters**; **0 animals with money**; 0 ledger entries, yields or mileage logs |
| 12 | **Economics** (`/economics/`, Rabbit active) | `Rabbit Only` · `Rabbit Economics & Yields` · `Expenses, Receipts & P&L (0)` · `Meat & Pelt Yields (0)` · `Mileage & Tax Log (0)` · `Per Litter (0)` · `Per Animal (0)` | **0 litters**; **0 animals with money**; 0 ledger entries, yields or mileage logs |
| 13 | **Storage screen** (Settings → Device Storage, Photos & Memory) | `0.1% quota · 30 photos · 1280px · Crisp & Lean` · `On-Device Storage Quota 11.07 MB / 10251.07 MB (0.1%)` · `Image Optimization Profile 30 photos · 1.41 MB` · `Your Current Local Workspace 363 saved records · no set record limit` | **30 photos** (1.41 MB stored); **363 saved records**; **11.07 MB / 10,251.07 MB** whole-origin estimate |

### Where two screens disagree, and which one to believe

1. **Storage Stress rows: 300 vs 360 vs 361 vs 363.** The same Small batch is four numbers on five
   screens. A keeper asking "how many stress animals" should believe **300** (species hub, Herd,
   Reports). A keeper asking "what will Clear delete" should believe **361** (Storage Stress page).
   **360** is the hub's Delete All count of this species' records (animals + litters + photos), and
   **363** is Home/Storage "saved records" across the whole workspace (the same 360 plus 3 real
   rabbits). None is a wrong sum; the words do not say what each includes.
   - Home and Settings compute `totalWorkspaceRecords` as
     `snapshot.animals.length + allPhotos.length + snapshot.breedings.length + snapshot.cages.length
     + snapshot.tasks.length + snapshot.careLogs.length + snapshot.shows.length`
     (`src/components/HomeSpeciesScreen.tsx:172-179`,
     `src/components/settings-sync/useSettingsSyncBindings.tsx:526,698-705`). On this workspace:
     `3 + 300 + 30 + 30 = 363`. Species rows and weigh-ins (stored inside their breeding row) are not
     counted.
   - The species hub pulse prints `animals.length` and `activeHerdCount` for the one species
     (`src/components/speciesDashboard/SpeciesPulseStrip.tsx:95`): `300 (300 active)` for Storage
     Stress, `3 (2 active)` for Rabbit.
   - The hub's `Delete All … Records (360)` and `Clear Non-Testing Data` use
     `totalRecordCount` / `countSpeciesNonTestingRecords` from
     `countAllSpeciesRecords` → `countSpeciesRecordBreakdown` (`src/hooks/workspaceStore/useSpeciesSelection.ts:218-220`,
     `src/domain/models/helpers.ts:1307-1347`, `src/domain/speciesRecordBreakdown.ts:208-221`), which
     is one species and does not include the species profile row: `300 + 30 + 30 = 360`.
   - Storage Stress's `Rows Clear will remove now: 361` is `snapshotMarkedCount`, the sum of the four
     marked id lists (`src/components/StorageStressPage.tsx:580-583`), and `handleClear` plans the
     same four lists (`:1014-1015`): the 300 animals, 30 litters, 30 photos **and** the one
     `stress-species` profile row. The run's own report calls 361 "the animals, litters, photos and
     the one species row this run wrote" and notes it is not the number of database records.

2. **Rabbit: 3 vs 2 vs 2 — Active vs All.** The Rabbit hub says `3 (2 active)` and
   `Delete All Rabbit Records (3)`. The Herd list defaults to `Active (2)`, shows
   `Archived (1)` and the sentence `Active hides 1 retired.`, and `Viewing 1–2 of 2`. Reports says
   `Filter: All · 2 rows` and `Active Rabbit · Showing 2 of 2 entries`. The retired rabbit Keeper
   Three is only in Herd → Archived (`Viewing 1–1 of 1`, `Keeper Three`). A keeper asking how many
   rabbits they have should believe **3** (the hub, or Herd's Active 2 + Archived 1). For active
   only, **2** is right. The misleading words are Reports' `Filter: All`, which refers only to the
   Sex & Age filter, while the roster report itself drops every non-active animal.
   - Herd status scope: `animalInHerdScope` returns `isAnimalActive(a)` for the default `Active`
     scope (`src/components/herd/herdSelectors.ts:67-74`); the status dropdown labels
     `Active ({activeCount})` and `Archived ({archivedCount})` (`src/components/HerdScreen.tsx:1346-1350`);
     `isAnimalArchived` counts Retired, Sold and Deceased records, and the `Active hides …` sentence
     is built from those counts (`HerdScreen.tsx:722-735`, `herdSelectors.ts:180-190`).
   - Reports roster: `rosterReport` filters `isAnimalActive(a) && matchesFilter(a)`
     (`src/domain/reportGenerators/reports/rosterReports.ts:18-22`) and prints the metric
     `Active ${speciesProfile.name}` (`:74`); the screen's `Filter:` label prints
     `activeReport.audienceFilter` (`src/components/ReportsScreen.tsx:639`), which is the Sex & Age
     selection set to `All`, not the active filter.

3. **Economics: Per Animal (0) vs 3 rabbits / 300 stress animals; Per Litter (30).** Economics is not
   a herd count. `Per Animal (0)` is the number of animals with any money recorded for them;
   `computeAnimalProfitMargins` skips every animal whose revenue and cost are both zero
   (`src/domain/economicsLedger.ts:281`), so both species show 0. `Per Litter (30)` counts every
   breeding in the window (the stress run wrote 30 litters), so it is 30 even with no money. A
   keeper looking for a headcount should believe the hub or Herd, not Economics' `(0)`.

4. **Animal record: `Show Legs / GC 1` / `1/3 legs` vs `Shows: 0`.** The synthetic stress animal
   carries `legsCount: index % 4` from the generator (`src/domain/storageStress.ts:246`), while the
   generator writes no show records, so its record shows 1 leg and 0 shows. The real rabbit Keeper
   One shows `0/3 legs` and 0 shows. This is a property of the fake data, not a cached or stale
   count; for actual shows the `Shows: 0` line is the one to believe.

5. **No cached figure and no stale render was seen.** Home, hub, Herd, Reports, Economics and the
   Storage screen all included the new Storage Stress rows straight after the run without a reload,
   and all dropped them straight after Clear. Every difference above was reproduced from the
   filters and scopes in the code.

### What Clear removed — counts before and after, same workspace

Test workspace: fresh empty `My Workspace`, 3 real rabbits added first, then Storage Stress →
Small. Before Clear: 3 rabbits + 361 stress rows (300 animals, 30 litters, 30 photos, 1 species
profile).

| Reading | Before Clear | After Clear | Change |
| --- | --- | --- | --- |
| Admin → Storage Stress: `Rows Clear will remove now` / `Rows now marked` | `361` / `361` | `0` / `0` | **−361**; report: `Removed 361 rows in 322 ms`, `Whole-site browser storage estimate: 26 KiB down`, `Only rows with the stress- prefix were touched.` |
| Storage Stress species in workspace | Present: 2 species (`Rabbit`, `Storage Stress`) | Gone: 1 species (`Rabbit`) | −1 species |
| Home: `Your Livestock (N)` | `(2)` | `(1)` | −1 species |
| Home: `N saved records` | `363 saved records` | `3 saved records` | **−360** (the 360 animal/litter/photo records; the species row was not in this total) |
| Species hub, Storage Stress | `Storage Stress Herd 300 (300 active)`, `Delete All … (360)` | Species gone; not offered | 300 animals / 360 records gone |
| Species hub, Rabbit | `Rabbit Herd 3 (2 active)`, `Delete All Rabbit Records (3)` | `Rabbit Herd 3 (2 active)`, `Delete All Rabbit Records (3)` | **unchanged** |
| Herd list, Rabbit active | `Active (2)`, `Archived (1)`, `Active hides 1 retired.`, `Viewing 1–2 of 2` | `Active (2)`, `Archived (1)`, `Active hides 1 retired.`, `Viewing 1–2 of 2`; Archived tab shows `Keeper Three` | **unchanged** |
| Herd list, Storage Stress | `Active (300)`, `Viewing 1–16 of 300` | Species gone from the switcher; only `Rabbit` | 300 active rows gone |
| Animal record, real rabbit Keeper One | `K12-001 · Rabbit · Active`, `Animal Photos (0)`, `Weights & Care Journal (0 entries)`, `0/3 legs` | Same record opens: `K12-001 · Rabbit · Active`, `Animal Photos (0)`, `Weights & Care Journal (0 entries)`, `0/3 legs` | **unchanged** |
| Reports, Storage Stress selected | `Storage Stress Only · Inventory · Filter: All · 300 rows` | Species gone; only the `Rabbit` species button remains | 300 rows gone |
| Reports, Rabbit selected | `Filter: All · 2 rows`, `Showing 2 of 2 entries` | `Filter: All · 2 rows`, `Showing 2 of 2 entries` | **unchanged** |
| Economics, Storage Stress active | `Per Litter (30)`, `Per Animal (0)` | Species gone; rabbit screen remains | 30 litters gone |
| Economics, Rabbit active | `Per Litter (0)`, `Per Animal (0)`, ledger `(0)` | `Per Litter (0)`, `Per Animal (0)`, ledger `(0)` | **unchanged** |
| Settings → Storage, photos | `30 photos · 1.41 MB`; `0.1% quota · 30 photos` | `0 photos · 0 B`; `0.1% quota · 0 photos` | **−30 photos** |
| Settings → Storage, saved records | `363 saved records` | `3 saved records` | **−360** |
| Settings → Storage, browser estimate | `11.07 MB / 10251.07 MB (0.1%)` | `11.68 MB / 10251.68 MB (0.1%)` | rose 0.61 MB between reads from background backup snapshots; Clear's own line said 26 KiB down |

Verdict: **Clear took only the rows its own tool made.** Every real rabbit, all 3 of them, survived
with its record intact, and the Rabbit hub, Herd, Reports and Economics screens were unchanged.
Clear also deletes the app's duplicate JSON mirror and scratch files (not keeper records); the
kept SQLite file does not shrink, which the Clear sentence itself says.

Code path for Clear: `isStorageStressRowId` trusts only the `stress-` id prefix
(`src/domain/storageStress.ts:156-159`); `selectStorageStressIds` filters all four tables by that
prefix (`:517-530`); `handleClear` gathers those ids from the snapshot and the run's own datasets
(`src/components/StorageStressPage.tsx:1000-1035`); `removeStressRun` deletes only the supplied ids,
photos first, then animals, breedings and species profiles (`src/app/storageStressRun.ts`).
A keeper row would have to be given an id starting `stress-` to be caught by this prefix test; none
was present here, and the app generates ordinary ids for keeper records.

### What needs a decision from Bo or Kim

- **Reports roster wording:** `Filter: All · 2 rows` on a species with 3 rabbits reads as all
  rabbits, but `rosterReport` shows active animals only (Keeper Three, Retired, is not listed). Decide
  whether the label should say Active only or the roster should include the non-active statuses.
  **Answered 2026-12-16:** `docs/agent/state/fix-reports-roster-active-only-2026-12-16.md` §
  *Which side was wrong* / § *The new words* — the roster is active-only by its own description
  and metric, and the header now names the scope (`Sex & Age: All · Active (2) · Active hides 1
  retired.`).
- **One vocabulary for what each total counts:** `363 saved records` (Home, Storage) vs
  `300 (300 active)` (hub) vs `360` (hub Delete All) vs `361` (Storage Stress Clear). The sums are
  right; the words do not name what they include. Decide whether Home and Settings should say
  "records (animals, litters, photos)" and whether the hub Delete All and Storage Stress Clear
  should name the one species-profile row difference.
- **Synthetic animal legs:** Storage Stress animals are generated with `legsCount: index % 4` and no
  show records, so their record shows `1/3 legs` beside `Shows: 0` (synthetic proof artifact, no
  keeper defect). No action is needed unless the fake data should stop carrying show legs.

## PART 2 — FOR AI / DEVELOPERS

### How the readings were taken

- Fresh fetch of `origin/main` at `6e5387107`; branch `job-12-counts-agree`.
- Audit build (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 PEDIGREE_HIDDEN_AUDIT=1
  npx vite build`, exit 0) so Admin, Reports and Economics are present; `dist/build.json` is the stamp
  in the table above. Served `dist/` on the chat preview port 3015 with
  `npx vite preview --bypass-lock --host 0.0.0.0 --port 3015`.
- Fresh Cloud browser tab on the preview host; localStorage override
  `pedigree.dev.moduleStatusOverrides.v1 = {"reports":"active","economics":"active","admin":"active"}`
  set before the walk; service worker blocked.
- Fresh workspace finished Getting Started with the empty mode. Three real rabbits added through
  `Add Rabbit`: Keeper One (`K12-001`, Buck, Active), Keeper Two (`K12-002`, Doe, Active),
  Keeper Three (`K12-003`, Doe, Retired).
- Admin opened from Settings → Admin → Storage Stress; `Small` pressed once; readings taken from
  every screen before pressing Clear.
- Clear pressed → confirmation `Remove 361 marked rows?` → `Yes, remove 361 rows`; before/after
  readings taken on the same tab. One crash-loop guard screen interrupted the rapid route reloads
  mid-walk; `Reload Clean App` restored the same workspace, all counts before and after were still
  unchanged, and the remaining screens were opened by in-app clicks.

### Screenshots (20 files)

Folder: [`docs/agent/state/job-12-counts-2026-12-16/`](../state/job-12-counts-2026-12-16/).

- After Small, before Clear: `01-storage-stress-after-small.png`, `02-home-all-species.png`,
  `03-species-hub-storage-stress.png`, `04-herd-storage-stress.png`,
  `05-animal-record-storage-stress.png`, `06-reports-default.png`, `07-reports-rabbit.png`,
  `08-species-hub-rabbit.png`, `09-economics-rabbit.png`, `10-economics-storage-stress.png`,
  `11-storage-settings.png`.
- Clear: `12-clear-confirm.png`, `13-storage-stress-after-clear.png`.
- After Clear: `14-home-after-clear.png`, `15-hub-after-clear.png`, `16-herd-after-clear.png`,
  `17-animal-record-keeper-one-after-clear.png`, `18-reports-after-clear.png`,
  `19-economics-after-clear.png`, `20-storage-settings-after-clear.png`.

### Files read for the reasons (no edits)

- `src/components/HomeSpeciesScreen.tsx:172-179` — Home saved-records sum.
- `src/components/settings-sync/useSettingsSyncBindings.tsx:526,698-705` — Storage screen photos
  (`snapshot.animalPhotos`, all species) and saved-records sum.
- `src/components/speciesDashboard/SpeciesPulseStrip.tsx:95` — species hub herd count.
- `src/hooks/workspaceStore/useSpeciesSelection.ts:218-220`,
  `src/domain/models/helpers.ts:1307-1347`, `src/domain/speciesRecordBreakdown.ts:208-221` —
  species record counts for Delete All / Clear Non-Testing Data.
- `src/components/StorageStressPage.tsx:580-583,1000-1035,1014-1015` — marked-row count and Clear plan.
- `src/domain/storageStress.ts:156-159,246,517-530` — `stress-` marker, synthetic legs, id selection.
- `src/app/storageStressRun.ts` — `removeStressRun` deletes only the supplied ids.
- `src/components/herd/herdSelectors.ts:67-74,180-190` — Active/Archived scope.
- `src/components/HerdScreen.tsx:722-735,1346-1350` — status labels and `Active hides` sentence.
- `src/domain/reportGenerators/reports/rosterReports.ts:18-22,74` and
  `src/components/ReportsScreen.tsx:639` — active-only roster with the Sex & Age `Filter: All` label.
- `src/domain/economicsLedger.ts:182-281,312+` — per-animal margins skip zero-money animals; per-litter
  includes every breeding in the window.

### Next job this revealed

Job 13 (the QR handoff) is next on the Tier A list; no new defect id was opened because this job
changes no code and every difference found is a wording/scope choice left to the owner above.
