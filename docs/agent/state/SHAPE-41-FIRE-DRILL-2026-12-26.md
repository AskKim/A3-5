SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 41 — fire drill: back up, wipe, restore, compare counts (2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Job:** idle work shape 41 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "The fire drill: back up, wipe, restore, compare counts. Done when the counts and the device are named." Walk only: no app code changed, no keeper wording changed, no new test. All numbers on this page carry the build stamp below.

**Build stamp (every number on this page):** `AskKim/A3-5` `origin/main` **`b569f97d009633490acad5233a150a9c660add82`** (`b569f97d`), **dev preview build** at base `/A3-5/` (`DEV_PAGES_REPO=AskKim/A3-5 GITHUB_REPOSITORY=AskKim/A3-5 npm run build -- --base=/A3-5/`): entry **`assets/index-pVJBV_kr.js`**, `appVersion` `0.1.0-alpha.4`, `builtAt` **`2026-12-26T15:08:40.223Z`**, `commit` `b569f97d`, `dev: false`; precache 129 entries / 5,024.77 KiB. The in-app Settings stamp read `build pVJBV_kr · b569f97d · built 2026-12-26 10:08 · up to date`. Short form below: **`pVJBV_kr` / `2026-12-26T15:08:40.223Z`**.

**Browser and device:** cloud browser headless Chromium **158.0.0.0** on Windows UA, viewport **390 × 844** (set with Playwright `setViewportSize`; the desktop or laptop banner was visible on Getting Started), opened at the chat preview host `https://pv-52413221e240-agent37-f50cdc47-873f-45ab-8339-c95e78afe787.freebuff.site/A3-5/` served by a loopback static server on port 3000 from `dist/` with SPA fallback and `Cache-Control: no-store`. Not a real phone, installed PWA, WebKit, Firefox or Android WebView.

**Verdict (shape 41 done-when): MET — every compared record count matches after restore; the device and build are named; one non-record count differs and is listed as a defect.**

## PART 1 — FOR HUMANS

### The one-line answer (build `pVJBV_kr` / `2026-12-26T15:08:40.223Z`)

Seeded Rabbit workspace: **293 animals (11 active, 282 archived), 3 breeding records, 10 care log rows, 3 photo files, 5 local Backup Copies**. Took a **Complete Backup (.ZIP)** the keeper way. Wiped the origin completely (app opened on Getting Started Step 1 of 3). Restored the same ZIP through **Restore / Replace (.JSON / .ZIP)**. After restore every record count is identical: **293 animals (11 active, 282 archived), 3 breedings, 10 care log rows, 3 photos**. One number differs: **Settings → Device Storage, Photos & Memory** read `10.10 MB of 10250.10 MB the browser allows (0.1%)` before and `8.45 MB of 10248.45 MB the browser allows (0.1%)` after restore. That is the one defect row (`STORAGE-USE-DROP-AFTER-RESTORE-1`); no record was lost and a keeper could not tell anything was missing.

### Workspace seeded and records added (build `pVJBV_kr` / `2026-12-26T15:08:40.223Z`)

Fresh profile. Onboarding: `Continue` past Farm (default `My Workspace`), species Rabbit kept (`1 of 11 selected`), Start chosen `Explore with a sample herd` (`293 sample animals · 327 sample records across 1 species.`), pressed `Finish setup`. First screen after setup was Home with `Workspace ready — sample herds loaded for Rabbit.` and `Sample data: 327 records across 1 species`.

Added on `Copper Creek Crimson Clover (NZR-2022)` — shown as `NZR-202` — to give the drill more than one care log entry and at least two photos:

| Added | Keeper-facing result |
| --- | --- |
| Two photos (`photo-a.png`, `photo-b.png`) through `+ Add Photos` | `Added 2 photos to Copper Creek Crimson Clover.`; profile `Animal Photos (2)`, `Stored footprint: 1.1 KB` |
| Weight Check `9.5 lb`, note `S41 fire drill weight` | `Weight Check logged.`; journal row `S41 fire drill weight 9 lb 8 oz`, `Dec 26, 2026 · Weight Check` |
| Journal Note, note `S41 fire drill note` | `Journal Note logged.`; journal row `S41 fire drill note`, `Dec 26, 2026 · Journal Note` |

Profile after adding: `Weights & Care Journal (3 entries)` (1 sample entry + 2 added). Settings showed `Sample data: 331 records across 1 species`. The sample herd already carried 3 breedings, 7 tasks, 2 shows, 10 care log rows (3 on Clover), and 1 sample photo.

### Counts before, after wipe, after restore (build `pVJBV_kr` / `2026-12-26T15:08:40.223Z`)

| # | Count (source screen) | Before backup | After wipe (empty origin) | After restore | Match? |
| --- | --- | --- | --- | --- | --- |
| 1 | Animals, active — Herd `Active (11)` and Import/Export `All Records`; backup JSON `workspaceSummary.activeAnimals` | **11** | — (Getting Started, no Herd data) | **11** (`Active (11)`) | yes |
| 2 | Animals, archived — Herd `Archived (282)`; backup JSON `archivedAnimals` | **282** | — | **282** (`Archived (282)`) | yes |
| 3 | Animals, total — Import/Export `293 animals`; backup `animals.length` | **293** | **0** (`0 animals · 0 breedings`) | **293** (`293 animals`) | yes |
| 4 | Animal herd-state split in stored records — `status` field (`Active` 7, `Junior` 4, `Retired` 282) | **7 / 4 / 282** | — | **7 / 4 / 282** | yes |
| 5 | Breeding records — Breeding Record `Rabbit Breeding & Kindling Ledger (3)`, Import/Export `3 breedings` | **3** | **0** (`0 breedings`) | **3** (`Ledger (3)`, `3 breedings`) | yes |
| 6 | Care log rows, all — backup JSON `careLogs.length` (UI: Clover `Weights & Care Journal (3 entries)`) | **10** (Clover 3) | — | **10** (Clover 3) | yes |
| 7 | Photos — Import/Export `Stored Photos 3 photos · 1.4 KB`, profile Clover `Animal Photos (2)` | **3** photos, **1.4 KB** | **0 photos · 0 B** | **3 photos · 1.4 KB** (Clover 2) | yes |
| 8 | Photo files — Complete Backup (.ZIP) `3 photo files`, `photos/manifest.json` `photoCount: 3`, files under `photos/` | **3 files** | — | **3** embedded photos in the post-restore full .JSON; UI `3 photos` | yes |
| 9 | Tasks / Shows — Import/Export `1 species · 7 tasks`, backup JSON `tasks` / `shows` | **7 / 2** | **0 tasks** shown | **7 / 2** | yes |
| 10 | Storage use — Settings → Device Storage, Photos & Memory → `Space the app uses in this browser` | **`10.10 MB of 10250.10 MB the browser allows (0.1%)`** | — | **`8.45 MB of 10248.45 MB the browser allows (0.1%)`** | **no — defect** |
| 11 | Storage summary strip — Settings section header meta | `about 0.1% of the space this browser reports · 3 photos · 1280px · Crisp & Lean` | — | same (`3 photos`; `10.10` → `8.45 MB` inside the open section) | yes |
| 12 | Stored Photos strip — Import/Export `Stored Photos` | `3 photos · 1.4 KB` | `0 photos · 0 B` | `3 photos · 1.4 KB` | yes |
| 13 | Local Backup Copies — Import/Export `Local Backups` (cause of the storage-use change, not a record count) | **5 Backup Copies** (`2 saved locally · 3 rolling`) | **0 Backup Copies** (`0 saved locally · 0 rolling`) | **2 Backup Copies** (`1 saved locally · 1 rolling`) | changed by wipe; no pre-restore data existed to copy |

Note on row 8: the `pedigree-backup.json` inside the Complete Backup (.ZIP) carries `animalPhotos: 0`; the ZIP keeps the 3 photos as files under `photos/` with `photos/manifest.json`. The post-restore `Timestamped Full Backup (.JSON)` carries `animalPhotos: 3`, and its own saved line says `(293 animals, 3 embedded photos)`. No photo was lost.

### Step 2 — the backup (build `pVJBV_kr` / `2026-12-26T15:08:40.223Z`)

On Import/Export hub, top strip at that moment: `All Records 293 animals · 3 breedings`, `1 species · 7 tasks`, `Stored Photos 3 photos · 1.4 KB`, `Local Backups 5 Backup Copies / 2 saved locally · 3 rolling`, `Backup Status Off-device backup recommended / No copy saved off this device yet`.

- Banner: `293 sample animals will be in this backup` / `You can still export. Remove the sample animals first if this backup is for your own herd.` Pressed `Keep sample animals`.
- Pressed `Complete Backup (.ZIP)`.
- File saved: **`pedigree-archive-2026-12-26-101453.zip`** (32,454 B).
- App said: `Saved pedigree-archive-2026-12-26-101453.zip to your browser's Downloads folder (293 animals · 3 photo files · 31.7 KB).`
- Backup status then read `Workspace data backed up externally`, `just now`, `Your latest workspace edits are covered by your backup from Dec 26, 2026, 10:14 AM.`, `Last backup: Dec 26, 2026, 10:14 AM (.ZIP)`.

### Step 3 — the wipe (build `pVJBV_kr` / `2026-12-26T15:08:40.223Z`)

The app has no keeper-facing "erase everything" path used here; the wipe was a **clean origin** done from page script, then a reload. Deleted:

- `localStorage` and `sessionStorage` cleared.
- IndexedDB databases deleted: `a3-5__pedigree_diagnostics_v1`, `a3-5__pedigree_local_db`, `a3-5__pedigree_rolling_backups`, `a3-5__pedigree_sync_v1`.
- Cache Storage deleted: `pedigree-manual-offline`, `workbox-precache-v2-https://pv-52413221e240-agent37-f50cdc47-873f-45ab-8339-c95e78afe787.freebuff.site/A3-5/`, `pedigree-share-inbox`.
- Service workers unregistered (1).
- OPFS entries removed: `a3-5__tmp`, `a3-5__db`, `a3-5__cold`, `a3-5__backups`.

After reload the **first screen** was Getting Started: `GETTING STARTED · STEP 1 OF 3`, `Welcome to The Free Pedigree Project`, `Step 1 of 3. 0 done.`, `Name your farm so it appears on your dashboard and printed pedigrees, and you can change it any time in Settings.`, with `Been here before?`, `Keep default`, `Name` (`Leave this blank to keep My Workspace.`), `Continue`.

### Step 4 — the restore (build `pVJBV_kr` / `2026-12-26T15:08:40.223Z`)

Kept the Getting Started path: `Been here before?` → `I have a backup file` → `Load a backup file` (`Open the backup file you saved. It can be a .ZIP, .JSON or .SQLITE file.`) → `Finish and open Import`. Landed on Import/Export with `Workspace ready. Choose a file or platform to import your records.` and the empty hub strip: `0 animals · 0 breedings`, `1 species · 0 tasks`, `0 photos · 0 B`, `0 Backup Copies`.

- 2A · Native Restore & Herd CSV text: `Merge adds new records and keeps what you already have; a matching record is replaced only when the file copy is newer. Restore replaces all records on this device with the backup, and saves a Backup Copy first when there is something to save.`
- Pressed `Restore / Replace (.JSON / .ZIP)` and gave it `pedigree-archive-2026-12-26-101453.zip`.
- **What the app asked before it acted:** the `Backup check` panel: `Backup check: pedigree-archive-2026-12-26-101453.zip` `ZIP`, `My Workspace · Replace all data in this app`, counts `Animals 293 (11 active / 282 archived)`, `Photos 3 · 1.4 KB`, `Breedings / Tasks 3 / 7`, `Shows 2`, `Species in this backup file Rabbit: 293 animals, 3 photos (1.4 KB)`, `What replacing will change Current workspace (0 animals: 0 active, 0 archived) → Incoming (293 animals: 11 active, 282 archived, 293 more animals).`, with buttons `Confirm & Replace App Data` and `Cancel`. No large-restore warning appeared.
- Pressed `Confirm & Replace App Data`.
- **What the app said after:** status line `Restored archive "pedigree-archive-2026-12-26-101453.zip" — 293 animals (11 active, 282 archived) and 3 photos.` A transient notice also read `Restored 293 animals (11 active, 282 archived) & 3 photos from ZIP backup.`
- Hub after restore: `All Records 293 animals · 3 breedings`, `1 species · 7 tasks`, `Stored Photos 3 photos · 1.4 KB`, `Local Backups 2 Backup Copies / 1 saved locally · 1 rolling`, `Backup Status Protected & Current / Last: Restored from pedigree-archive-2026-12-26-101453.zip`. The sample-data banner returned (`293 sample animals will be in this backup`).

### Defect list (build `pVJBV_kr` / `2026-12-26T15:08:40.223Z`)

| Id | Screen | Before | After restore | Could a keeper tell something was missing? |
| --- | --- | --- | --- | --- |
| `STORAGE-USE-DROP-AFTER-RESTORE-1` | Settings → Device Storage, Photos & Memory → `Space the app uses in this browser` (quota total also moved) | `10.10 MB of 10250.10 MB the browser allows (0.1%)` (Import/Export then: `5 Backup Copies`, `2 saved locally · 3 rolling`) | `8.45 MB of 10248.45 MB the browser allows (0.1%)` (Import/Export: `2 Backup Copies`, `1 saved locally · 1 rolling`) | **No.** Every record count matches (animals 11 active / 282 archived, breedings 3, care logs 10, photos 3) and the restored records read back intact. The drop is in the browser storage estimate and the local Backup Copies, which Settings itself says it counts. The wipe removed 3 rolling and 1 saved local Backup Copy; restoring into a 0-animal workspace saved no new pre-restore copy because there was nothing to save. |

No record-loss defect was found. Zero defects on rows 1–9 and 11–12.

## PART 2 — FOR AI / DEVELOPERS

**Exact count extraction (build `pVJBV_kr` / `2026-12-26T15:08:40.223Z`).** Counts were read from both the screens named in the table and the backup files: before from `pedigree-backup.json` inside `pedigree-archive-2026-12-26-101453.zip` (`animals` 293, `workspaceSummary.counts.activeAnimals` 11, `archivedAnimals` 282, `breedings` 3, `careLogs` 10, `tasks` 7, `shows` 2, `cages` 13; `photos/manifest.json` `photoCount` 3; animal `status` tally `Active` 7 / `Junior` 4 / `Retired` 282; `seed-rabbit-dam` care rows 3), and after from a fresh `Timestamped Full Backup (.JSON)` `pedigree-full-backup-2026-12-26-101907.json` (`animals` 293, same status tally, `breedings` 3, `careLogs` 10, `tasks` 7, `shows` 2, `animalPhotos` 3, `workspaceSummary.counts.animalPhotos` 3, `seed-rabbit-dam` care rows 3), plus every UI screen named in the tables. The only JSON keys that differ between the ZIP's inner backup and the post-restore full backup are `exportedAtIsoUtc`, `exportedAtLocal`, `_backupByteLength`, `_backupSha256`, `settings.lastRestoreMeta`, `animalPhotos` (ZIP separates photos, full JSON embeds them) and `workspaceSummary.counts.animalPhotos` (0 → 3, same reason).

**Checks and landing.** Docs only: this page, its `docs/README.md` row and its `docs/agent/LIVE_DOCS.txt` line; landed through the Merge Train as a docs-only commit. No app code, keeper wording, test, gate, workflow, deploy file, `package.json` gate or budget, or `AGENTS.md` change. Scratch files under `.s41/` (server script, photos, backup ZIP, extracted backup, post-restore JSON, local profile dir if any) were removed after the walk; the dev server was stopped.

**Next job this revealed:** `STORAGE-USE-DROP-AFTER-RESTORE-1` — in Settings → Device Storage, Photos & Memory, make the storage-use number explain or avoid the drop after wipe-and-restore (for example say how much of the estimate is Backup Copies and browser estimate noise), or decide that a storage-use difference across a wipe needs no single number to stay stable.

## Follow-up — `STORAGE-USE-DROP-AFTER-RESTORE-1` closed (2026-12-26)

**Code path found.** Settings → Device Storage, Photos & Memory prints `navigator.storage.estimate()` directly. `readStorageStatus()` in `src/storage/storageProtection.ts` (lines 210–212) puts `est.usage` into `usageBytes` and `est.quota` into `quotaBytes`; `src/components/settings-sync/StorageMemorySection.tsx` (lines 85–86) prints them as `X of Y the browser allows (Z%)`. The app does not add Backup Copies on top of that number. It is the browser's whole-site estimate for the origin, which already includes IndexedDB, Cache Storage, OPFS and the local Backup Copies kept there.

**Which part was true and which part moved on its own.** The wipe did remove true bytes: 3 rolling and 1 saved local Backup Copy, plus the caches and OPFS entries listed in Step 3. Restoring into an empty workspace saved no new pre-restore Backup Copy, so the local Backup Copies went from 5 (`2 saved locally · 3 rolling`) to 2 (`1 saved locally · 1 rolling`). That part of the drop is real. The rest is the browser estimate moving on its own: in the re-walk below the usage dropped `0.91 MB` and the quota total dropped the same `0.91 MB` (`10248.86 MB` → `10247.95 MB`), as they did in the original walk (`10.10` / `10250.10` → `8.45` / `10248.45`, a `1.65 MB` move in both). No record count changed.

**Fix (code commit `0f31645bcb8642809af403e3028097f4cca6871c`, `0f31645b`).** The number stays, because it is honest. The one sentence beside it changed from `Counts the app's own files, copies and Backup Copies. Your records alone are smaller.` to `This is the browser's estimate for this whole site; it includes the app's files, caches and local Backup Copies, and the browser can move it on its own.` One focused test in `src/components/__tests__/storageEstimateTruth.render.test.tsx` checks that sentence: it fails on `main` with the old wording and passes after. No panic path, storage-full path or keeper wording beyond that one sentence was changed.

**Re-walk on a dev preview (same steps as the original walk).** Build stamp: `AskKim/A3-5` working tree on base `6a2a644d` with the fix above, dev preview base `/A3-5/` (`DEV_PAGES_REPO=AskKim/A3-5 GITHUB_REPOSITORY=AskKim/A3-5 npm run build -- --base=/A3-5/`): entry **`assets/index-QjXINRFv.js`**, `appVersion` `0.1.0-alpha.4`, `builtAt` **`2026-12-26T15:34:36.630Z`**, `commit` `6a2a644d`, `dev: false`; precache 129 entries / 5,024.84 KiB. The in-app Settings stamp read `build QjXINRFv · 6a2a644d · built 2026-12-26 10:34 · up to date` before wipe and after restore. Browser: cloud browser headless Chromium at 390 × 844 on `https://pv-93ff2cc63d26-agent37-f50cdc47-873f-45ab-8339-c95e78afe787.freebuff.site/A3-5/`, served from `dist/` by a loopback static server on port 3001 with SPA fallback, `Cache-Control: no-store` and `/` → `/A3-5/` redirect. Not a real phone, installed PWA or Android WebView.

Seeded Rabbit sample workspace, added the same 2 photos, weight note `S41 fire drill weight` (9 lb 8 oz) and journal note `S41 fire drill note` to Copper Creek Crimson Clover, took `Complete Backup (.ZIP)` → `pedigree-archive-2026-12-26-104115.zip` (32,289 B), wiped the origin (localStorage, sessionStorage, 4 IndexedDB databases, 3 caches, 1 service worker, 4 OPFS entries), reloaded to Getting Started Step 1 of 3, then used `Been here before?` → `I have a backup file` → `Finish and open Import` → `Restore / Replace (.JSON / .ZIP)` → `Confirm & Replace App Data`.

| Count (build `QjXINRFv` / `6a2a644d` / `2026-12-26T15:34:36.630Z`) | Before backup | After restore | Match? |
| --- | --- | --- | --- |
| Animals, total | 293 (`All Records 293 animals · 3 breedings`) | 293 (`293 animals · 3 breedings`; restore notice `293 animals (11 active, 282 archived)`) | yes |
| Animals, active / archived | 11 / 282 (`Active (11)`, `Archived (282)`) | 11 / 282 (`Active (11)`, `Archived (282)`) | yes |
| Breedings | 3 | 3 | yes |
| Tasks | 7 (`1 species · 7 tasks`) | 7 (`1 species · 7 tasks`) | yes |
| Care log rows — Clover | 3 entries (`Weights & Care Journal (3 entries)`, both added notes present) | 3 entries (both added notes present) | yes |
| Photos | 3 photos · 1.4 KB; Clover `Animal Photos (2)` | 3 photos · 1.4 KB; Clover `Animal Photos (2)` | yes |
| Local Backup Copies | 5 (`2 saved locally · 3 rolling`) | 2 (`1 saved locally · 1 rolling`) | changed by wipe; no pre-restore data existed to copy |
| Storage line — Settings → Device Storage, Photos & Memory | **`8.86 MB of 10248.86 MB the browser allows (0.1%)`** | **`7.95 MB of 10247.95 MB the browser allows (0.1%)`** | estimate moved `0.91 MB`; quota total moved the same `0.91 MB` |
| Sentence beside the number | `This is the browser's estimate for this whole site; it includes the app's files, caches and local Backup Copies, and the browser can move it on its own.` | same | yes |
| Build stamp — Settings | `build QjXINRFv · 6a2a644d · built 2026-12-26 10:34 · up to date` | same | yes |

**Checks.** `npx tsc --noEmit`, the touched test file `src/components/__tests__/storageEstimateTruth.render.test.tsx`, `npm run verify:test-baseline` and `npm run verify:gates` all pass on the landed tree. Scratch files (`.s41-backup.zip`, `/tmp/s41-*`) were removed after the walk and the server was stopped.

**Next job this revealed:** `STORAGE-WORKSPACE-WORDING-1` — the Developer → Storage panel (`src/components/development/StorageWorkspace.tsx` line 174) still says `Counts the app's own files, copies and rolling mirrors. Your records alone are smaller.` while it reads the same browser estimate; align that developer sentence with the Settings truth.
