SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — backup taken in the middle of a stress run (SHAPE-36-BACKUP-MID-STRESS-2026-12-23), 2026-12-23

**Last-Edited Timestamp:** 2026-12-23

**Job:** idle shape 36 look job from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "a backup taken in the middle of a stress run. Done when the file is whole and imports back with the same counts." Docs and screenshots only; no app source, gate, cap, ceiling, prompt, `AGENTS.md`, work-order, staging claim or Pedigree change.

**Base:** fresh `AskKim/A3-5` `origin/main` `9e4082854` (`9e4082854ebc9e10a80164d22f13f176ee5a7226`), branch `freebuff/shape36-backup-mid-stress-2026-12-23`.

**Build stamp (walk):** keeper build from `npm run build` (exit 0) on that tree, served from `dist/` at base `/`: entry `assets/index-DHvVkFeK.js`, 378,664 B = 369.79 KiB; `appVersion` `0.1.0-alpha.4`; `dist/build.json` `builtAt` `2026-12-23T11:25:42.528Z`, `commit` `9e408285`, `dev` false; PWA precache 126 entries / 4,653.63 KiB. `node scripts/check-bundle-hash.mjs /tmp/shape36/serve` read `entry assets/index-DHvVkFeK.js sha256 1d9ba3f9890b`; the page loaded `http://127.0.0.1:3018/assets/index-DHvVkFeK.js`.

**Browser and server:** Playwright 1.65.2 Chromium 1255 headless, 390 × 844, DPR 2, touch and phone emulation (`Pixel 5` user agent), fresh browser profiles; one local server `python3 -m http.server 3018 --bind 127.0.0.1 --directory /tmp/shape36/serve` serving a copy of `dist/`. Header engine line: `Engine: Local SQLite (WASM + IndexedDB)`; the Hub storage line showed `IndexedDB Fallback`.

**Result:** **MET** — both backups were whole and each restored into a fresh profile with the exact counts the workspace had when the backup button was pressed. No defect found, no failing file saved, no check added, no app code changed.

**Merge timing:** the walk ran before the landing merge; `origin/main` was an ancestor of the walked tree.

## PART 1 — FOR HUMANS

### Result in one line

Two ZIPs taken while a 30-animal stress run was still writing were whole (central directory read, `testzip()` clean, no 0-byte entry), and each restored into a fresh profile with the exact counts the workspace truly had at its click: **8 animals + 8 photos** at backup 1 and **18 animals + 18 photos** at backup 2. No keeper-facing count differed.

### Exact stress run (390 × 844, real controls)

1. Fresh profile. Getting Started: workspace `Shape 36 Stress Farm`, Rabbit, `empty` mode → `Finish setup`. Hub baseline: `All Records 0 animals · 0 breedings`, `1 species · 1 task`; `Stored Photos 0 photos · 0 B`; `1 Backup Copy` (`1 saved locally · 0 rolling`). The `1 task` is the app's own `Tidy app data` task, created by empty onboarding and present from start to end.
2. One local server, one browser profile, two tabs: **Tab A** at `/herd/` writes; **Tab B** at `/import-export/` takes the backups.
3. **30 animals with 30 photos.** Loop of 30: `Add Rabbit` → name `Stress Rabbit 01` … `Stress Rabbit 30`, leave sex at the default `Doe` (stored Female), attach one photo through the dialog file input (`/tmp/shape36/photo.png`, 96 × 72 PNG, 19,337 B; dialog showed `Staged 1 photo · 1.8 KB total (saved 90%)`, stored WebP 1,844 B per photo) → `Save Rabbit` → wait for the dialog to close → **80 ms pause**. No app state injected; only clicks, typing and file selection.
4. **Loop timing**, measured from run start `2026-12-23T11:41:42.457Z` (raw `Date.now()` in the run): first `Save Rabbit` click **+0.515 s**, first commit **+0.737 s**, 30th (last) commit **+11.306 s**, loop finished **+11.386 s**. One full add iteration took **220–737 ms** (first cold one 737 ms; average 298.4 ms); `Save Rabbit` click → dialog closed took **121–283 ms** (average 167.9 ms).
5. **Workspace after the run:** Hub `All Records 30 animals · 0 breedings`, `1 species · 1 task`; `Stored Photos 30 photos · 54.1 KB`; Herd `Active (30)`, `Archived (0)`, `Bucks (0)`, `Does (30)`, `Adults (30)`, `Select All Shown (30)`. The `Timestamped Full Backup (.JSON)` taken after the run (200,935 B, not one of the two backup files) holds **30 animals, 30 animalPhotos** (all 30 linked, non-empty), **1 task** (`Tidy app data`), **1 species** (Rabbit), **0 breedings, 0 care logs, 0 shows**; the 30 names are `Stress Rabbit 01`–`30`.

### The two backups against the run

| Item | Backup 1 (B1) | Backup 2 (B2) |
| --- | --- | --- |
| Trigger seen by the backup tab | 8 saves committed | 18 saves committed |
| Click on `Complete Backup (.ZIP)`, from run start | **+3.427 s** (30.1% of the 11.386 s run) | **+7.163 s** (62.9% of the run) |
| Hub header just before click | `All Records 8 animals · 0 breedings`, `1 species · 1 task`; `Stored Photos 8 photos · 14.4 KB` | `All Records 18 animals · 0 breedings`, `1 species · 1 task`; `Stored Photos 18 photos · 32.4 KB` |
| **Workspace truth at click** | **8 animals** (`Stress Rabbit 01`–`08`) + **8 photos** + 1 species + 1 task; 0 breedings, 0 archived | **18 animals** (`Stress Rabbit 01`–`18`) + **18 photos** + 1 species + 1 task; 0 breedings, 0 archived |
| Run still writing proof | `Stress Rabbit 09` started **+3.435 s** (8 ms after the click) and committed **+3.872 s**, while the backup lock was still held; the loop ended at **+11.386 s** | `Stress Rabbit 19` started **+7.190 s** (27 ms after the click) and committed **+7.504 s**, while the backup lock was still held; the loop ended at **+11.386 s** |
| Download event / file saved | +3.572 s / +3.576 s | +7.254 s / +7.263 s |
| Saved message shown | +3.679 s | +7.328 s |
| Backup lock released | +3.950 s | +7.616 s |
| Download name | `pedigree-archive-2026-12-23-114145.zip` | `pedigree-archive-2026-12-23-114149.zip` |
| **Size in bytes** | **23,283 B** | **45,376 B** |
| **What the app told the keeper** | `Saved pedigree-archive-2026-12-23-114145.zip to your browser's Downloads folder (8 animals · 8 photo files · 22.7 KB).` | `Saved pedigree-archive-2026-12-23-114149.zip to your browser's Downloads folder (18 animals · 18 photo files · 44.3 KB).` |

The run was writing at both clicks: the next animal's add form opened 8 ms (B1) and 27 ms (B2) after the click, and its save committed while the backup lock was still held. No save committed between click and download. Both manifests hold exactly the animals completed before the click, so the in-flight/next save did not leak into either archive and no half row appears.

### ZIP wholeness (read with Python `zipfile`)

| Check | B1 `pedigree-archive-2026-12-23-114145.zip` | B2 `pedigree-archive-2026-12-23-114149.zip` |
| --- | --- | --- |
| Size in bytes | **23,283** | **45,376** |
| SHA-256 | `57b0dc5528d3be88bee3947ec4c4b9b4db1b81bdb888992208243bd6848556ff` | `07f7e7d59b4e6b3d303eac1f4f57203ab718d0c45f8680aaca168b33e8982461` |
| End-of-central-directory record | signature at byte 23,261, 22 bytes before EOF, comment length 0 | signature at byte 45,354, 22 bytes before EOF, comment length 0 |
| Central directory read; entry count | reads; **12 entries** | reads; **22 entries** |
| `testzip()` (CRC check every entry) | `None` (no bad entry) | `None` (no bad entry) |
| **0-byte entries** | **none** | **none** |
| Directory entries / empty names | none | none |
| Total uncompressed bytes | 56,314 B | 117,882 B |
| Entries by kind | **8 WebP photos** (8 × 1,844 B = 14,752 B), `pedigree-backup.json`, `records/animals.csv` (8 data rows), `photos/manifest.json` (`photoCount: 8`), `README.txt` | **18 WebP photos** (18 × 1,844 B = 33,192 B), `pedigree-backup.json`, `records/animals.csv` (18 data rows), `photos/manifest.json` (`photoCount: 18`), `README.txt` |
| Manifest counts | animals 8, active 8, archived 0, species 1, breedings 0, tasks 1, photo files 8 | animals 18, active 18, archived 0, species 1, breedings 0, tasks 1, photo files 18 |
| Manifest names equal first N saved | yes: `Stress Rabbit 01`–`08` | yes: `Stress Rabbit 01`–`18` |
| App-clock export stamp in `pedigree-backup.json` | `2026-12-23T11:41:45.788Z` | `2026-12-23T11:41:49.475Z` |

### Restore each backup into a fresh profile

Each ZIP was loaded in a **new browser context** (fresh profile, empty `Getting Started` workspace, Rabbit, 0 animals / 0 photos / 1 species / 1 task before the restore) through `Restore / Replace (.JSON / .ZIP)`, checked in `Backup check`, and confirmed with `Confirm & Replace App Data`.

#### Backup 1 — fresh profile `Shape 36 Restore B1`

| Count | Workspace truth at B1 click | `Backup check` preview | Result card | Hub header after | Herd after | Restored truth JSON | Difference |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Animals (all / active / archived) | **8** / 8 / 0 | `Animals 8 (8 active / 0 archived)` | `8 animals (8 active, 0 archived)` | `8 animals` | `Active (8)`, `Archived (0)` | 8 / 8 / 0 | **none** |
| Photos | **8** | `Photos 8 · 14.4 KB`; `Rabbit: 8 animals, 8 photos (14.4 KB)` | `8 photos` | `Stored Photos 8 photos · 14.4 KB` | 8 rows with thumbnails | 8 `animalPhotos`, 1,844 B each | **none** |
| Breedings | 0 | `Breedings / Tasks 0 / 1` | — | `0 breedings` | — | 0 | **none** |
| Tasks | **1** (`Tidy app data`) | `1` | — | `1 task` | — | 1 (`Tidy app data`) | **none** |
| Species | 1 Rabbit | `Species in this backup file Rabbit: 8 animals, 8 photos (14.4 KB)` | — | `1 species` | Rabbit selector | 1 Rabbit | **none** |
| Care logs / shows | 0 / 0 | `Shows: No shows`; record checks 0 / 0 / 0 | — | — | — | 0 / 0 | **none** |
| Names / IDs | `Stress Rabbit 01`–`08` | — | — | — | `Stress Rabbit 01`–`08`, all Doe / Active | ID set and name set equal the ZIP manifest | **none** |

Result card exact text: `Restored archive "backup-1.zip" — 8 animals (8 active, 0 archived) and 8 photos.`
Hub after the restore: `All Records 8 animals · 0 breedings`, `1 species · 1 task`; `Stored Photos 8 photos · 14.4 KB`; `Backup Status Protected & Current`, `Last: Restored from backup-1.zip`; `Local Backups 4 Backup Copies` (`2 saved locally · 2 rolling`).
Fresh-profile truth proof: `Timestamped Full Backup (.JSON)` inside the restored profile (57,795 B) reported `Saved pedigree-full-backup-2026-12-23-114209.json to your browser's Downloads folder (8 animals, 8 embedded photos).` and holds 8 animals, 8 animalPhotos, 1 task, 1 species, 0 breedings. The 8 decoded photo bytes match the ZIP's 8 WebP photo entries (1,844 B each; one unique SHA-256 because every photo is the same 96 × 72 fixture).

#### Backup 2 — fresh profile `Shape 36 Restore B2`

| Count | Workspace truth at B2 click | `Backup check` preview | Result card | Hub header after | Herd after | Restored truth JSON | Difference |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Animals (all / active / archived) | **18** / 18 / 0 | `Animals 18 (18 active / 0 archived)` | `18 animals (18 active, 0 archived)` | `18 animals` | `Active (18)`, `Archived (0)` | 18 / 18 / 0 | **none** |
| Photos | **18** | `Photos 18 · 32.4 KB`; `Rabbit: 18 animals, 18 photos (32.4 KB)` | `18 photos` | `Stored Photos 18 photos · 32.4 KB` | 18 rows with thumbnails | 18 `animalPhotos`, 1,844 B each | **none** |
| Breedings | 0 | `Breedings / Tasks 0 / 1` | — | `0 breedings` | — | 0 | **none** |
| Tasks | **1** (`Tidy app data`) | `1` | — | `1 task` | — | 1 (`Tidy app data`) | **none** |
| Species | 1 Rabbit | `Species in this backup file Rabbit: 18 animals, 18 photos (32.4 KB)` | — | `1 species` | Rabbit selector | 1 Rabbit | **none** |
| Care logs / shows | 0 / 0 | `Shows: No shows`; record checks 0 / 0 / 0 | — | — | — | 0 / 0 | **none** |
| Names / IDs | `Stress Rabbit 01`–`18` | — | — | — | `Stress Rabbit 01`–`18`, all Doe / Active | ID set and name set equal the ZIP manifest | **none** |

Result card exact text: `Restored archive "backup-2.zip" — 18 animals (18 active, 0 archived) and 18 photos.`
Hub after the restore: `All Records 18 animals · 0 breedings`, `1 species · 1 task`; `Stored Photos 18 photos · 32.4 KB`; `Backup Status Protected & Current`, `Last: Restored from backup-2.zip`; `Local Backups 4 Backup Copies` (`2 saved locally · 2 rolling`).
Fresh-profile truth proof: `Timestamped Full Backup (.JSON)` inside the restored profile (122,811 B) reported `Saved pedigree-full-backup-2026-12-23-114225.json to your browser's Downloads folder (18 animals, 18 embedded photos).` and holds 18 animals, 18 animalPhotos, 1 task, 1 species, 0 breedings. The 18 decoded photo bytes match the ZIP's 18 WebP photo entries (1,844 B each).

### Differences named

**Keeper-facing count differences: none.** Every count on every restore screen (preview, result card, Hub header, Herd header) and in the restored profile's own JSON equals the workspace truth at the backup click: 8 animals + 8 photos for B1, 18 animals + 18 photos for B2, plus 1 task and 1 species in both.

**N1 — internal manifest photo count (not a keeper-facing count, not a defect):** inside each ZIP, `pedigree-backup.json` has `animalPhotos: []` and `workspaceSummary.counts.animalPhotos: 0`, because a Complete Backup keeps photo files separately under `photos/Rabbit/Stress-Rabbit-NN/01-cover-photo.webp` and describes them in `photos/manifest.json` (`photoCount: 8` / `18`). `README.txt` says `Photos: 8` / `18`, the restore preview counts 8 / 18 photos, the result card and Hub count 8 / 18, and the restored profile's JSON has 8 / 18 `animalPhotos`. Anyone reading only the internal `animalPhotos` field of `pedigree-backup.json` could misread it as zero photos; no keeper screen shows that field.

**Timing note (not a count difference):** backup timing rows use raw `Date.now()` from the run and a capture-phase click listener; the archive's `exportedAtIsoUtc` uses the app's skew-adjusted clock, so that stamp sits slightly earlier than the raw click time (B1 −96 ms, B2 −145 ms). Click placement and truth-at-click use the raw click listener and save completion timestamps.

### Screenshots (390 × 844, DPR 2)

Backup saved messages (screens that carried the app's saved line):

![390 × 844: Backup 1 saved message — Saved pedigree-archive-2026-12-23-114145.zip to your browser's Downloads folder (8 animals · 8 photo files · 22.7 KB).](./SHAPE-36-BACKUP-MID-STRESS-2026-12-23/backup-1-saved-390.webp)

![390 × 844: Backup 2 saved message — Saved pedigree-archive-2026-12-23-114149.zip to your browser's Downloads folder (18 animals · 18 photo files · 44.3 KB).](./SHAPE-36-BACKUP-MID-STRESS-2026-12-23/backup-2-saved-390.webp)

Restore previews (`Backup check`) and result messages (`Restored archive ...`):

![390 × 844: Backup 1 check — Backup check: backup-1.zip, 8 animals (8 active / 0 archived), 8 photos · 14.4 KB, Breedings / Tasks 0 / 1.](./SHAPE-36-BACKUP-MID-STRESS-2026-12-23/restore-backup-1-check-390.webp)

![390 × 844: Backup 1 restored — Restored archive "backup-1.zip" — 8 animals (8 active, 0 archived) and 8 photos; Hub header 8 animals and 8 photos · 14.4 KB.](./SHAPE-36-BACKUP-MID-STRESS-2026-12-23/restore-backup-1-result-390.webp)

![390 × 844: Backup 2 check — Backup check: backup-2.zip, 18 animals (18 active / 0 archived), 18 photos · 32.4 KB, Breedings / Tasks 0 / 1.](./SHAPE-36-BACKUP-MID-STRESS-2026-12-23/restore-backup-2-check-390.webp)

![390 × 844: Backup 2 restored — Restored archive "backup-2.zip" — 18 animals (18 active, 0 archived) and 18 photos; Hub header 18 animals and 18 photos · 32.4 KB.](./SHAPE-36-BACKUP-MID-STRESS-2026-12-23/restore-backup-2-result-390.webp)

Restored Herd counts and the run-end workspace counts:

![390 × 844: Herd after backup 1 restore — Active (8), Select All Shown (8), Stress Rabbit 01–03 rows.](./SHAPE-36-BACKUP-MID-STRESS-2026-12-23/restore-backup-1-herd-390.webp)

![390 × 844: Herd after backup 2 restore — Active (18), Select All Shown (18), Stress Rabbit 01–03 rows.](./SHAPE-36-BACKUP-MID-STRESS-2026-12-23/restore-backup-2-herd-390.webp)

![390 × 844: Stress workspace Hub after the run — All Records 30 animals · 0 breedings, 1 species · 1 task; Stored Photos 30 photos · 54.1 KB; banner Another tab changed the data.](./SHAPE-36-BACKUP-MID-STRESS-2026-12-23/hub-after-run-390.webp)

![390 × 844: Stress workspace Herd after the run — Active (30), Select All Shown (30).](./SHAPE-36-BACKUP-MID-STRESS-2026-12-23/herd-after-run-390.webp)

### The one fix

**None.** No defect was found: both ZIPs are whole (central directory reads, 12 and 22 entries, `testzip()` clean, no 0-byte entry) and both restore with the exact counts the workspace truly had at the backup click. No code was changed and no new check was added.

### Next job revealed

A backup whose ZIP build lasts longer than the gap between saves — for example CPU throttling or a much larger photo set — so that a save commits **between** the click and snapshot hydration, then check that the archive is one clean cut (all of that save in, or all out) and still restores exact counts. In this run the ZIP download came 145 ms (B1) and 91 ms (B2) after the click, while the next save committed 445 ms (B1) and 341 ms (B2) after the click, so that boundary was close but not crossed.

## PART 2 — FOR AI / DEVELOPERS

- **Walk method:** fresh browser profile, keeper build served from `dist/` at base `/`; Playwright 1.65.2 headless Chromium 1255 at 390 × 844, DPR 2, `isMobile`, `hasTouch`, Pixel 5 user agent, `acceptDownloads: true`, `serviceWorkers: 'allow'`. One context, two pages: `runPage` at `/herd/`, `hubPage` at `/import-export/`. Onboarding: fill farm name, `Continue`, `Continue`, check `input[name="getting-started-mode"][value="empty"]`, `Finish setup`. Add loop per animal: click `Add Rabbit`; in `[role="dialog"]` fill `input[id$="-name"]`, call `setInputFiles` on the dialog's hidden `input[type="file"]`, wait for dialog text `/Staged 1 photo/`, click `Save Rabbit`, wait until no `[role="dialog"]` exists, sleep 80 ms. All 30 animals default Doe/Female and Active. Hub: click `Complete Backup (.ZIP)`; capture `page.waitForEvent('download')` and save to file; read `div[role="status"]` containing `/Saved pedigree-archive-/`. No app state injected; only visible controls and the normal file input.
- **Race proof:** the backup worker waited in Node until `saves.length >= 8` (then `>= 18`), read the Hub header cards, clicked the ZIP button, and saved the download. A capture-phase `document.addEventListener('click', ..., true)` in `hubPage` recorded the click epoch; each save recorded its `Save Rabbit` click and dialog-close (commit) epochs in `runPage`. Truth at click = saves with `savedAtEpoch <= clickEpoch`: 8 and 18. The 9th and 19th animals started 8 ms and 27 ms after their click and committed at +3.872 s and +7.504 s (while the backup lock was still held; lock released +3.950 s and +7.616 s), and were excluded from the B1/B2 manifests. The loop finished at +11.386 s with 30/30. Both manifests' name lists equal the first 8 / first 18 saved names exactly.
- **Wholeness checks:** Python `zipfile.ZipFile(path)` read the central directory; `testzip()` returned `None` for both; entry counts 12 and 22; zero-byte check on `infolist()` returned none; each entry's `file_size > 0`; every photo entry began with `RIFF`/`WEBP`; EOCD `PK\x05\x06` located at byte 23,261 for B1 (EOF 23,283) and 45,354 for B2 (EOF 45,376), comment length 0. Manifest checks: `pedigree-backup.json` `workspaceSummary` + array lengths, `photos/manifest.json` `photoCount` 8 / 18 and `storedBytes` 1,844 each (14,752 / 33,192 B), `records/animals.csv` 8 / 18 data rows, `README.txt` Animals/Photos lines 8/8 and 18/18.
- **Restore method:** each backup restored in a **new** `browser.newContext(...)` fresh profile: onboarding empty workspace `Shape 36 Restore B1` / `B2`, open `/import-export/`, choose the hidden `input[type=file]` whose `accept` includes `.zip` and whose `nextElementSibling` is the `Restore / Replace (.JSON / .ZIP)` button (index 1 of 3 file inputs), `setInputFiles(zipPath)`. Preview read from `[role="region"][aria-label="Backup check"]`; confirm via button `Confirm & Replace App Data`; result read from `[role="status"][aria-label="Restore result"]`; Hub header read from the `All Records` / `Stored Photos` label cards; Herd counts read from `Active (N)`, `Archived (N)`, `Bucks`, `Does`, `Adults`, `Select All Shown` lines. Each restored profile also downloaded `Timestamped Full Backup (.JSON)` to `/tmp/shape36/restore-B{1,2}-truth.json` (57,795 B / 122,811 B) as independent truth: counts, ID/name sets against the ZIP manifest, and base64-decoded photo data URLs hashed against the ZIP's WebP entries (all 1,844 B, hash match; one unique hash because the fixture image is identical for all 30 photos).
- **Manifest photo count N1:** `parseBackupArchive` / complete-backup writer keeps record data in `pedigree-backup.json` with the photo records removed from `animalPhotos`, and writes photos as archive files + `photos/manifest.json`. Do not use `pedigree-backup.json`'s `animalPhotos` length as the photo count for a Complete Backup; use the photo entries or `photos/manifest.json`. The restore inspection and result card count the photo files correctly (8 / 18).
- **Storage/browser note:** header showed `Engine: Local SQLite (WASM + IndexedDB)` and the Hub storage status showed `IndexedDB Fallback` in headless Chromium. Server was Python `http.server` on `127.0.0.1:3018` serving a copy of `dist/`; `check-bundle-hash.mjs` matched entry `assets/index-DHvVkFeK.js` sha256 `1d9ba3f9890b`. No offline/airplane-mode switch and no CPU throttling were used.
- **Limits:** one desktop-class headless Chromium at one viewport (390 × 844), one browser profile at a time, loopback static server, one 96 × 72 fixture image (19,337 B original; 1,844 B stored WebP each), headless Chromium IndexedDB-fallback storage lane (not an installed PWA or phone), two tabs in one browser context only, restore tested into empty fresh profiles only (not a non-empty workspace replace), no ZIP build long enough to overlap several commits. The loop's 80 ms pause is the chosen fixed gap; no OS-level file-system fault injection was used.
- **Artifacts:** scratch directory `/tmp/shape36` (build log, `photo.png`, `backup-1.zip`, `backup-2.zip`, `walk-log.json`, `final-workspace-truth.json`, `restore-B{1,2}-truth.json`, PNG captures) was removed at the end; the failing-file slot is empty because there was no defect. Ten 390 px screenshots at quality 80 WebP are in `docs/agent/state/SHAPE-36-BACKUP-MID-STRESS-2026-12-23/` (720 KB total).
- **Docs only:** this page, its screenshot folder, three docs index rows (`docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`) and the `chats` wire entry. No `src/`, `scripts/`, test, gate, cap, ceiling, prompt, `AGENTS.md`, work-order, staging or Pedigree change.

### Checks

| Check | Exit | Result |
| --- | --- | --- |
| `npm run build` (keeper build at start of walk) | 0 | PASS; `dist/build.json` stamp above; PWA precache 126 entries / 4,653.63 KiB |
| `node scripts/check-bundle-hash.mjs /tmp/shape36/serve` | 0 | PASS — `entry assets/index-DHvVkFeK.js sha256 1d9ba3f9890b` |
| `npm run verify:gates` | 0 | PASS — every gate in this half is green |
| `npm run verify:landing-tree` | 0 | PASS — no test-made file in the tree or this branch's commits; 21 path(s) read |
| `npm run preflight:gen -- --check` | 0 | PASS — Preflight manifest valid (31 steps); generated files in sync |
| `npm run verify:wire` | 0 | PASS — 9 author file(s), 1377 entry(s); newest 2026-12-23 05:51 CST by chats; legacy notes only |
| `npm run verify:wire-index` | 0 | PASS — `INDEX.md` matches 9 author file(s), 1377 entry(s) |
| `git diff --check` | 0 | clean |
| `npm run preflight:lint` | 0 | PASS — `PREFLIGHT_LINT_OK` |
| `npm run verify:decisions` | 0 | PASS — 137 decision(s) valid; every active gated invariant holds on disk |
| Unit tests / typecheck / browser suite | — | Not run: no source, test, gate, cap, ceiling or deploy file changed; the walk used the keeper build above |
