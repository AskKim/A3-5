SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A backup started during a stress run — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Idle job 36 of `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): *A backup taken in the middle of a stress run. Done when the file is whole and imports back with the same counts.*

**The short answer:** I started `Timestamped Full Backup (.JSON)` while a Detonate stress run was active, at `20,001 of 23,501 rows this run` with the heading `Writing the rows`. The downloaded file was whole: 128,171,305 bytes, valid JSON ending in `}`, holding 20,000 animals, 2,000 breedings, 1,500 photos and 2 species profiles (23,501 stress rows). I imported it through the real Import / Export Hub Restore / Replace path into a fresh workspace. After a reload the restored workspace showed the same counts. 12 checks passed and there were 0 console or page errors.

**Build walked:** fresh `origin/main` `2a5af072a` (`2a5af072adb555bad61003821ddda8b438f73e69`). This is the **audit build** made with `npm run build:audit` (`PEDIGREE_HIDDEN_AUDIT=1`), base `/`. The production keeper build omits the Admin room and with it Storage Stress, so the audit build is the one that carries this screen. `dist/build.json` reads `entry: assets/index-BFsBiI2l.js`, `appVersion: 0.1.0-alpha.3`, `builtAt: 2026-12-17T09:27:42.846Z`, `commit: 2a5af072`, `dev: false`; entry sha256 `e9965cf19d3e`; precache 152 entries, 5838.48 KiB; `dist/hidden-omitted.json` says `auditBuild: true`, 0 omitted. Admin was turned on only inside the test browser through `localStorage` key `pedigree.dev.moduleStatusOverrides.v1` = `{"admin":"active"}`. No app code, copy, gate, ceiling or budget changed.

**Machine and method:** shared cloud Linux host, Ubuntu 24.04.5 LTS, AMD Ryzen 7 3800X 8-Core Processor with 4 visible CPUs, 7.8 GiB RAM, no GPU. Node `v24.22.1`, Playwright `1.65.2`, headless Chromium `159.0.8154.6`, viewport 1280 × 900, service workers blocked. `dist/` was served by a loopback HTTP server on port 42005. Two tabs in one browser context shared the origin's storage: Tab A on Settings → Admin → Storage Stress, Tab B on `/import-export/` with the backup buttons ready. A fresh empty workspace (0 animals, 0 breedings, 0 photos; 1 default Rabbit species profile) was used.

### What ran and what came back

1. At **2026-12-17T09:34:44.275Z** I pressed `Detonate`, then `Yes, write Detonate`.
2. At **09:34:48.084Z** Tab A showed `Writing the rows`, `20,001 of 23,501 rows this run · 0 already on disk · 2.9 s`; the progress bar read 20,001 of 23,501. I pressed `Timestamped Full Backup (.JSON)` in Tab B. This was **4.875 s before the stress run finished**.
3. The Detonate run finished at **09:34:52.976Z**: `Finished: Detonate`, `23,501 rows in 7.9 seconds`, `2,979 rows per second`, `Bytes written by this run (includes rewrites): 121 MiB`, `Space this app uses in this browser: 109 MiB`.
4. The backup download event fired at **09:34:58.021Z** (9.937 s after the click) and the file finished saving 10.304 s after the click: `pedigree-full-backup-2026-12-17-093456.json`, **128,171,305 bytes**. The file's own `exportedAtIsoUtc` is **09:34:56.598Z**.
5. In a fresh browser context with another empty workspace I used the Import / Export Hub → `Restore / Replace (.JSON / .ZIP)` file picker. The Pre-Restore Inspector appeared in 1.806 s and read `Animals 20000 (20000 active / 0 arch)`, `Photos 1500 · 70.31 MB`, `Breedings / Chores 2000 / 0`, `Species Breakdown in Archive Storage Stress: 20000 animals, 1500 photos (70.31 MB)`, `Mode: Replace Current App Data`. I pressed `Confirm & Replace App Data`; it finished in 40.978 s with `Restored 20000 animals (20000 active, 0 archived) & 1500 photos from JSON backup.`

| Count | In the backup file | Inspector | Hub after reload | Restored Storage Stress page |
| --- | --- | --- | --- | --- |
| Animals | 20,000 | 20,000 (20,000 active / 0 archived) | 20,000 animals | — |
| Breedings | 2,000 | 2,000 | 2,000 breedings | — |
| Photos | 1,500 | 1,500 · 70.31 MB | 1,500 photos · 70.31 MB | — |
| Species profiles | 2 (Rabbit, Storage Stress) | Storage Stress: 20,000 animals, 1,500 photos | 2 species | — |
| Stress rows marked | 23,501 (20,000 + 2,000 + 1,500 + 1 species row) | — | — | `Keeper rows found there: 0. Rows Clear will remove now: 23501.` and `Rows now marked: 23,501` |

The Hub top cards after reload read `All Records 20000 animals · 2000 breedings`, `2 species · 0 chores`, `Stored Photos 1500 photos · 70.31 MB`. The banner read `This workspace holds 23,500 rows. Opening it took 1 seconds on this device.` (the banner counts animal, breeding and photo rows; it leaves out the species-profile row).

### What this proves, and what it does not

- **Proved:** a backup started while the stress run was active produced a whole JSON file, and importing that file into a fresh workspace gave the same animal, breeding, photo, species and marked-row counts after a reload. 12 checks passed, 0 console errors, 0 page errors.
- **The snapshot was not partial:** the backup click started while the run was active, but the file's `exportedAtIsoUtc` is 09:34:56.598Z, 3.6 s after the stress run finished, and the file holds the full Detonate set. This check does not prove a snapshot taken from a half-written stress set.
- **Not simulated:** a real phone, Android Chrome or iOS Safari, touch, installed PWA/Android wrapper, real low memory or full storage quota, actual power loss, process/browser kill during backup or restore, a torn OPFS write, slow CPU/disk, network/cloud sync, or service-worker caching (service workers were blocked and the build was served on loopback).
- **Synthetic data:** the stress photos are 48 KiB deterministic incompressible payloads inside synthetic records (`stress-` ids, `Storage Stress` species), not real keeper photos. The baseline workspace held 0 keeper animals, 0 keeper breedings and 0 keeper photos; the restored 20,000 animals and 1,500 photos are all stress rows.
- **No defect observed:** nothing failed, so no app code or check was added.

## PART 2 — FOR AI / DEVELOPERS

- **Base and branch:** fresh `origin/main` `2a5af072adb555bad61003821ddda8b438f73e69` (`2a5af072a`); local branch `freebuff/0235c0d7f343d1fc039b9708` fast-forwarded to it before work.
- **Build:** `npm run build:audit` exit 0; base `/`; `dist/build.json` as above; `node scripts/check-bundle-hash.mjs` prints `entry assets/index-BFsBiI2l.js sha256 e9965cf19d3e`; precache 152 entries, 5838.48 KiB; `hidden-omitted.json`: `auditBuild: true`, `omitted: []`, `stubs: []`.
- **Why audit build:** `Storage Stress` is a full-page view inside `AdminScreen` and is omitted whole when the `admin` module is hidden. The audit build carries it; the browser override `pedigree.dev.moduleStatusOverrides.v1` = `{"admin":"active"}` makes the Admin door live in this context only.
- **Scratch harness:** `/tmp/job36/official.mjs` (and earlier trials) drove the built app through Playwright; all scratch was removed before landing. It served `dist/` from an ephemeral loopback server, opened a fresh browser context (viewport 1280 × 900, service workers blocked, downloads accepted), finished Getting Started on the empty workspace, opened Settings → Admin → Storage Stress in Tab A, opened `/import-export/` in Tab B, started Detonate in Tab A, polled `[role="progressbar"]` aria-valuenow, and clicked `Timestamped Full Backup (.JSON)` in Tab B at 20,001.
- **Timeline (UTC, 2026-12-17):**
  - `09:34:44.275Z` — Detonate confirmed; observer start.
  - `09:34:45.029Z` — 0/23,501, `Writing the rows`.
  - `09:34:45.059Z` — 1/23,501.
  - `09:34:47.950Z` — 20,001/23,501 (`3,674 ms` after click).
  - `09:34:48.084Z` — backup button clicked (`3,809 ms`; `4,875 ms` before finish).
  - `09:34:49.742Z` — 22,001/23,501.
  - `09:34:52.904Z` — 23,501/23,501, `Reading the space used`.
  - `09:34:52.959Z` — `Finished: Detonate` in DOM; observer end `09:34:52.976Z` (`7.9 s` in page report).
  - `09:34:56.598Z` — `exportedAtIsoUtc` in the JSON file.
  - `09:34:58.021Z` — Playwright `download` event (`9,937 ms` after click); saved to disk by `09:34:58.388Z` (`10,304 ms` after click).
- **Backup file facts:** 128,171,305 bytes; JSON.parse PASS; ends with `}`; `format: "pedigree-backup"`, `package: "Pedigree"`, `version: 5`, `_schemaVersion: 6`; arrays: `speciesProfiles` 2 (`species-rabbit` Rabbit, `stress-species` Storage Stress), `animals` 20,000, `breedings` 2,000, `animalPhotos` 1,500, all other arrays 0. `workspaceSummary.counts`: animals 20,000, activeAnimals 20,000, archivedAnimals 0, speciesProfiles 2, animalPhotos 1,500, breedings 2,000. First photo `stress-p-00001` has `mimeType: image/jpeg`, data URL length 65,559, thumbnail length 2,071. Total stress rows: 20,000 + 2,000 + 1,500 + 1 = 23,501.
- **Restore path:** fresh browser context and fresh empty workspace → `/import-export/` → `Restore / Replace (.JSON / .ZIP)` → file chooser → Pre-Restore Inspector (`1.806 s`) → `Confirm & Replace App Data` (`40.978 s`) → restored line → reload → Hub and Storage Stress counts read.
- **Restored text:** `All Records 20000 animals · 2000 breedings`, `2 species · 0 chores`, `Stored Photos 1500 photos · 70.31 MB`; `Restored 20000 animals (20000 active, 0 archived) & 1500 photos from JSON backup.`; `Keeper rows found there: 0. Rows Clear will remove now: 23501.`; banner `This workspace holds 23,500 rows. Opening it took 1 seconds on this device.`
- **Checks (all true):** file parses and ends in `}`; backup click happened while stress active (20,001/23,501, `Writing the rows`); stress reached 23,501 rows; inspector animal/photo/breeding counts match file; Hub after reload animals+breedings, photos and species counts match file; restored Storage Stress marked rows equal 23,501; keeper rows 0; 0 console/page errors. Result JSON was scratch-only and deleted.
- **Limits:** headless desktop Chromium 159 on one 4-vCPU Linux host; no phone, iOS/Android, installed PWA, real quota pressure, power loss, process kill, torn write or service worker; both tabs shared one origin context; synthetic stress rows and photos only; the backup file was exported after the stress run ended, so it holds the final full set rather than a partial in-flight snapshot.
- **Cleanup:** generated browser contexts, downloaded backup, screenshots, scratch scripts and logs were removed; no generated herd or test data entered the repo; local server was closed; no app code, copy, gate, ceiling or budget changed.
