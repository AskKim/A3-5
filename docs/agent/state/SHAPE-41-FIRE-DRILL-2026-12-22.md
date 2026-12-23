SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 41 — The fire drill: back up, wipe, restore, compare counts — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `SHAPE-41-FIRE-DRILL-1`, idle work shape 41 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "The fire drill: back up, wipe, restore, compare counts. Done when the counts and the device are named." Look-only job: no app code, test or ceiling change.
**Base:** fresh `AskKim/A3-5` `origin/main` `0deee8e66d7f544cb3e5740107630ef146aaf644` (`0deee8e66`), branch `freebuff/shape-41-fire-drill-1`.
**Build stamp (walk):** local keeper build (`npm run build`, base `/`): entry `assets/index-Oi6p9E3C.js`, `builtAt` `2026-12-22T17:27:03.643Z`, `commit` `0deee8e6`, `appVersion` `0.1.0-alpha.4`, `dev` `false`, PWA precache 125 entries / 4637.60 KiB. The walk ran on commit `0deee8e6` before merge `6bbc4ead0`.
**Date of every reading below:** 2026-12-22.
**Devices:** Playwright 1.65.2, headless Chromium **159.0.8154.6**, local keeper build served on loopback `http://127.0.0.1:3011/` (not a phone or installed PWA). At **390 × 844**: Android 14 Pixel 8 user agent, mobile and touch on, DPR 2. At **1280 × 900**: desktop viewport, DPR 1. Fresh persistent browser profile per width. App console errors and page errors: **0** at both widths.

## PART 1 — FOR HUMANS

### Result in one line

**Every count came back right except the offloaded state: `Offloaded animals (1 · 1 animal)` before the wipe became `Offloaded animals (0)` after both the ZIP and the JSON restore, at both widths, from both a warm wipe and a cold start. `Fire Drill Retired (FD-004)` did not come back offloaded. It came back whole as an ordinary Archived animal (`Herd Archived 0 → 1`), with its photo and care log. No record was lost: all 17 records came back by id.**

**Counts beside the device, build stamp and date:** 390 × 844 and 1280 × 900, keeper build `assets/index-Oi6p9E3C.js` (`builtAt` `2026-12-22T17:27:03.643Z`, `commit` `0deee8e6`), 2026-12-22.

### The herd seeded (same real controls at both widths)

Fresh empty Rabbit workspace, then:

1. **4 animals**, each with a weight and one photo: `Fire Drill Buck` (`FD-001`, Buck, Active, 9.5 lb → 4,252 g), `Fire Drill Doe` (`FD-002`, Doe, Active, 8.5 lb → 3,799 g), `Fire Drill Kit` (`FD-003`, Doe, Active, 2.1 lb → 964 g), `Fire Drill Retired` (`FD-004`, Doe, Active at first, 8.0 lb → 3,657 g).
2. **4 care entries** (type Weight Check, one per animal): 2026-12-01 `Fire drill weight check` 9.6; 2026-12-02 `Fire drill weight check` 8.6; 2026-12-03 `Fire drill weight check` 2.2; 2026-12-04 `Fire drill retired care` 8.1.
3. **1 breeding**: `Fire Drill Doe × Fire Drill Buck`, 2026-12-01, status Bred, notes `Fire drill breeding`, tasks not scheduled.
4. **3 tasks**: `Fire drill open task` due 2026-12-30 (open); `Fire drill done task` due 2026-12-20 (completed); `Tidy app data` due 2027-04-22 (open, created by the app's Tidy block when Import / Export opened).
5. **One photo in both states:** `Fire Drill Retired` was saved as Sold and then `Offload photos and logs` was pressed. The Offloaded animals modal then read `Offloaded animals (1 · 1 animal)`, `Rabbit · 1 animal`, `Offloaded 12/22/2026, 5:47:26 PM · 1 photo · 1 care log · 90.4 KB`, `Fire Drill Retired (FD-004) · Sold · New Zealand — Red`. The other 3 photos stayed in the active workspace.
6. The app's Tidy block created the `Tidy app data` task when Import / Export first opened. It was in the baseline backup and list.

### The two backups taken (both widths)

| Width | Backup | Downloaded file | Bytes | App's saved line |
| --- | --- | --- | ---: | --- |
| 390 × 844 | JSON | `pedigree-full-backup-2026-12-22-174748.json` | 314,821 | `Saved pedigree-full-backup-2026-12-22-174748.json to your browser's Downloads folder (4 animals, 4 embedded photos).` |
| 390 × 844 | ZIP | `pedigree-archive-2026-12-22-174752.zip` | 229,148 | `Saved pedigree-archive-2026-12-22-174752.zip to your browser's Downloads folder (4 animals · 4 photo files · 223.8 KB).` |
| 1280 × 900 | JSON | `pedigree-full-backup-2026-12-22-175142.json` | 164,181 | `Saved pedigree-full-backup-2026-12-22-175142.json to your browser's Downloads folder (4 animals, 4 embedded photos).` |
| 1280 × 900 | ZIP | `pedigree-archive-2026-12-22-175145.zip` | 115,387 | `Saved pedigree-archive-2026-12-22-175145.zip to your browser's Downloads folder (4 animals · 4 photo files · 112.7 KB).` |

The JSON held all 4 animals (including the offloaded `Fire Drill Retired` with `offloadedColdKey`), 4 photos, 1 breeding, 3 tasks, 4 care logs and 1 species profile. The ZIP held `pedigree-backup.json`, 4 WebP photos, `photos/manifest.json`, `records/animals.csv` and `README.txt`. Photo bytes differ by width because the app's auto-optimizer uses the device profile (180.0 KB total at 390, 92.9 KB at 1280).

### The wipe, in the app's own words

Settings → `Start over: erase everything in this browser` → `Erase everything in this browser` → confirm panel `Erase every trace of this app in this browser?` → typed `erase everything` → `Erase everything, permanently`. The app then showed `The app is reset. This browser now holds no data from this app. It is opening the first-run screen.` and opened Getting Started step 1 of 3. Every wipe in the drill landed on Getting Started with no workspace data.

### Counts before and after — ZIP and JSON, both widths, every round

Before counts were read from the seed backup JSON and the screens. After counts were read from the app screens and a fresh JSON backup downloaded after each restore. Each backup was restored in turn from a wiped workspace, then the whole drill was repeated from a cold start after the wipe (browser closed and reopened on the same profile).

| Count | Before wipe (both widths) | After ZIP restore (390, 1280) | After JSON restore (390, 1280) |
| --- | --- | --- | --- |
| Animals in backup / workspace | 4 | 4 | 4 |
| Herd Active | 3 | 3 | 3 |
| Herd Archived | 0 | **1** | **1** |
| Herd Bucks / Does | 1 / 2 | 1 / 2 | 1 / 2 |
| Herd hidden line | none | `Active hides 1 archived.` | `Active hides 1 archived.` |
| Stored Photos | 4 photos | 4 photos | 4 photos |
| Photo size (390 / 1280) | 180.0 KB / 92.9 KB | 180.0 KB / 92.9 KB | 180.0 KB / 92.9 KB |
| Offloaded animals | `Offloaded animals (1 · 1 animal)` | **`Offloaded animals (0)`** | **`Offloaded animals (0)`** |
| Breedings | 1 | 1 | 1 |
| Breeding ledger heading | `Rabbit Breeding & Kindling Ledger (1)` (read at 1280; same list JSON at 390) | `Rabbit Breeding & Kindling Ledger (1)` | `Rabbit Breeding & Kindling Ledger (1)` |
| Tasks (open · done) | 3 total: 2 open · 1 done | 3 total: 2 open · 1 done | 3 total: 2 open · 1 done |
| Care logs (from backup JSON) | 4 | 4 | 4 |
| Species profiles | 1 | 1 | 1 |
| Import / Export summary | `4 animals · 1 breeding` / `1 species · 3 tasks · 1 cold-store animal` | `4 animals · 1 breeding` / `1 species · 3 tasks` | `4 animals · 1 breeding` / `1 species · 3 tasks` |

This table held for all eight restores: ZIP warm, JSON warm, ZIP cold, JSON cold at 390 × 844, and ZIP warm, JSON warm, ZIP cold, JSON cold at 1280 × 900.

The app's restore result card named the same totals every time (file name is the uploaded file kept in the drill scratch folder):

- ZIP, 390 and 1280: `Restored archive "backup-390.zip" — 4 animals (3 active, 1 archived) and 4 photos.` and `Restored archive "backup-1280.zip" — 4 animals (3 active, 1 archived) and 4 photos.`
- JSON, 390 and 1280: `Restored JSON backup "backup-390.json" — 4 animals (3 active, 1 archived) and 4 photos.` and `Restored JSON backup "backup-1280.json" — 4 animals (3 active, 1 archived) and 4 photos.`

The result card's `1 archived` is the Sold `Fire Drill Retired` counted as archived; the state before the wipe called that same animal offloaded and showed Herd Archived 0.

### What came back different

**Counts that came back different:**

1. **`Offloaded animals (1 · 1 animal)` → `Offloaded animals (0)`.** This is the one count that changed. It happened after ZIP and JSON, warm and cold start, at 390 × 844 and 1280 × 900. The Offloaded animals button disappeared because no cold-store bundle came back.
2. **`Herd Archived` `0` → `1`** with `Active hides 1 archived.` The Sold animal that was offloaded came back in the Archived tab instead of the offloaded store. This is the same change seen from the Herd screen.

**Record that did not come back as it was:**

- **`Fire Drill Retired` (`FD-004`, id `afc64151…` at 390 / `83508d1a…` at 1280):** its offloaded state did not come back. Fields `offloadedColdKey` (for example `cold-20261222174726-rabbit-fd-004-601907`) and `offloadedAtIso` were absent after restore of both ZIP and JSON, all four warm/cold rounds at both widths. Field `needsFixLater: false` was also written back as absent (no effect on any count). The animal record itself, its `Sold` status, sold date, weight, photo and care log all came back.
- **One photo byte count changed after ZIP restore at 390 × 844 only:** `Fire Drill Buck`'s photo id `711b8ff1…` had `storedBytes` 17,382 before and 17,380 after the ZIP restore (2 B smaller). The same photo id, count and 180.0 KB total stayed; JSON restore at 390 and all restores at 1280 left `storedBytes` unchanged.
- **Restore metadata only (not a record):** settings gained `lastRestoreMeta` (`restoredAtIso`, `fileName`, `format`) and `updatedAt` moved; the backup `exportedAtIsoUtc`/`exportedAtLocal` changed because every check took a fresh backup.

**No record went missing.** Every record matched by the same id after every restore: 4 animals, 4 photos, 1 breeding, 3 tasks, 4 care logs, 1 species profile. Field-by-field comparison found no other difference. The full record list is in PART 2.

### Screenshots — 390 × 844

![390: seeded Herd with Fire Drill Buck, Doe and Kit active and 3 animals](./shape41-fire-drill-2026-12-22-01-seeded-herd-390.webp)

![390: Offloaded animals modal with Fire Drill Retired (FD-004), 1 photo and 1 care log](./shape41-fire-drill-2026-12-22-02-offloaded-animal-modal-390.webp)

![390: Import/Export seeded counts with 4 animals, 1 breeding, 1 species, 3 tasks, 4 photos and 1 cold-store animal](./shape41-fire-drill-2026-12-22-03-seeded-counts-ie-390.webp)

![390: JSON backup saved confirmation naming 4 animals and 4 embedded photos](./shape41-fire-drill-2026-12-22-04-json-backup-saved-390.webp)

![390: ZIP backup saved confirmation naming 4 animals, 4 photo files and 223.8 KB](./shape41-fire-drill-2026-12-22-05-zip-backup-saved-390.webp)

![390: Settings wipe confirm panel with erase everything typed](./shape41-fire-drill-2026-12-22-06-wipe-confirm-390.webp)

![390: Getting Started first-run screen after the wipe](./shape41-fire-drill-2026-12-22-07-after-wipe-first-run-390.webp)

![390: restore result card after ZIP restore — 4 animals (3 active, 1 archived) and 4 photos](./shape41-fire-drill-2026-12-22-08-restore-zip-warm-result-390.webp)

![390: Herd after ZIP restore — Active (3), Archived (1), Active hides 1 archived](./shape41-fire-drill-2026-12-22-09-after-restore-zip-warm-herd-390.webp)

![390: restore result card after JSON restore — 4 animals (3 active, 1 archived) and 4 photos](./shape41-fire-drill-2026-12-22-10-restore-json-warm-result-390.webp)

![390: Getting Started first-run screen after a cold start following the wipe, before ZIP restore](./shape41-fire-drill-2026-12-22-11-cold-start-after-wipe-zip-390.webp)

![390: restore result card after the cold-start ZIP restore](./shape41-fire-drill-2026-12-22-12-restore-zip-cold-result-390.webp)

![390: Herd after the cold-start ZIP restore — Active (3), Archived (1)](./shape41-fire-drill-2026-12-22-13-after-restore-zip-cold-herd-390.webp)

![390: Getting Started first-run screen after a cold start following the wipe, before JSON restore](./shape41-fire-drill-2026-12-22-14-cold-start-after-wipe-json-390.webp)

![390: restore result card after the cold-start JSON restore](./shape41-fire-drill-2026-12-22-15-restore-json-cold-result-390.webp)

![390: Herd after the cold-start JSON restore — Active (3), Archived (1)](./shape41-fire-drill-2026-12-22-16-after-restore-json-cold-herd-390.webp)

### Screenshots — 1280 × 900

![1280: seeded Herd with Fire Drill Buck, Doe and Kit active and 3 animals](./shape41-fire-drill-2026-12-22-01-seeded-herd-1280.webp)

![1280: Offloaded animals modal with Fire Drill Retired (FD-004), 1 photo and 1 care log](./shape41-fire-drill-2026-12-22-02-offloaded-animal-modal-1280.webp)

![1280: Import/Export seeded counts with 4 animals, 1 breeding, 1 species, 3 tasks, 4 photos and 1 cold-store animal](./shape41-fire-drill-2026-12-22-03-seeded-counts-ie-1280.webp)

![1280: JSON backup saved confirmation naming 4 animals and 4 embedded photos](./shape41-fire-drill-2026-12-22-04-json-backup-saved-1280.webp)

![1280: ZIP backup saved confirmation naming 4 animals, 4 photo files and 112.7 KB](./shape41-fire-drill-2026-12-22-05-zip-backup-saved-1280.webp)

![1280: Settings wipe confirm panel with erase everything typed](./shape41-fire-drill-2026-12-22-06-wipe-confirm-1280.webp)

![1280: Getting Started first-run screen after the wipe](./shape41-fire-drill-2026-12-22-07-after-wipe-first-run-1280.webp)

![1280: restore result card after ZIP restore — 4 animals (3 active, 1 archived) and 4 photos](./shape41-fire-drill-2026-12-22-08-restore-zip-warm-result-1280.webp)

![1280: Herd after ZIP restore — Active (3), Archived (1), Active hides 1 archived](./shape41-fire-drill-2026-12-22-09-after-restore-zip-warm-herd-1280.webp)

![1280: restore result card after JSON restore — 4 animals (3 active, 1 archived) and 4 photos](./shape41-fire-drill-2026-12-22-10-restore-json-warm-result-1280.webp)

![1280: Getting Started first-run screen after a cold start following the wipe, before ZIP restore](./shape41-fire-drill-2026-12-22-11-cold-start-after-wipe-zip-1280.webp)

![1280: restore result card after the cold-start ZIP restore](./shape41-fire-drill-2026-12-22-12-restore-zip-cold-result-1280.webp)

![1280: Herd after the cold-start ZIP restore — Active (3), Archived (1)](./shape41-fire-drill-2026-12-22-13-after-restore-zip-cold-herd-1280.webp)

![1280: Getting Started first-run screen after a cold start following the wipe, before JSON restore](./shape41-fire-drill-2026-12-22-14-cold-start-after-wipe-json-1280.webp)

![1280: restore result card after the cold-start JSON restore](./shape41-fire-drill-2026-12-22-15-restore-json-cold-result-1280.webp)

![1280: Herd after the cold-start JSON restore — Active (3), Archived (1)](./shape41-fire-drill-2026-12-22-16-after-restore-json-cold-herd-1280.webp)

**Next job:** make restore keep offloaded animals in the Offloaded animals store (or say on the restore card that they come back as Archived animals), so the offloaded count survives a backup and restore.

## PART 2 — FOR AI / DEVELOPERS

- **Walk harness (scratch, not committed):** Playwright persistent Chromium profiles, `serveDist(undefined, { port: 3011 })` on the built `dist/` (base `/`), fresh profile per width, `installPageIdentityHelper`. Every record was created through visible controls: Herd `Add Rabbit` (fields Name, Ear Number, sex button, status, More details optional Breed/Variety/Birth date/Weight, photo file input), record `Log weight or care` → `Save Entry`, Breeding sire/dam selects + `Log Rabbit Breeding` with Schedule tasks unchecked, Tasks `Add Task`/`Save Task` and `Complete Fire drill done task`, record `Edit` → status Sold → `Save Rabbit` → `Offload photos and logs`, and Import/Export first open created `Tidy app data`. No app state was injected.
- **Backups:** Import/Export `Timestamped Full Backup (.JSON)` and `Complete Backup (.ZIP)`, downloaded with Playwright `download` events. JSON top-level arrays: `animals` 4, `animalPhotos` 4, `breedings` 1, `tasks` 3, `careLogs` 4, `speciesProfiles` 1 (all other arrays 0). ZIP entries: `pedigree-backup.json`, 4 `photos/Rabbit/...webp` files, `photos/manifest.json`, `records/animals.csv`, `README.txt`. Backup files were saved under `/tmp/firedrill.8zMy4w/backup-390.*` and `backup-1280.*`; uploaded file names in the restore cards are those scratch names.
- **Wipe path:** Settings `/settings/`, `[data-testid="settings-factory-reset"]`, `Erase everything in this browser` → alertdialog → input filled `erase everything` → `Erase everything, permanently`. App calls `wipeEverythingInThisBrowser()` (`src/components/FactoryResetPanel.tsx`) and reloads to base `/` where Getting Started shows. Wipe confirmed visually and by Getting Started heading at both widths.
- **Restore path:** Getting Started step 1 Continue → step 2 Continue → step 3 radio `Import my records` → `Finish and open Import` → `/import-export/` → `Restore / Replace (.JSON / .ZIP)` file chooser → preview → `Confirm & Replace App Data` → `RestoreResultCard` (`[aria-label="Restore result"]`). Cold start: `wipe` then persistent browser context closed and relaunched on the same profile before opening base `/`; Getting Started showed before restore.
- **Truth list and comparison:** baseline list was taken from the baseline JSON backup file; after every restore a fresh `Timestamped Full Backup (.JSON)` was downloaded and compared by exact `id` for arrays `animals`, `animalPhotos`, `breedings`, `tasks`, `careLogs`, `speciesProfiles`, field by field (presence and value). Missing records 0, extra records 0 in all 8 rounds. All diffs:
  - `animals` `Fire Drill Retired` (`afc64151-e2b0-43f8-863b-fb8d7e4efe37` at 390; `83508d1a-cee7-417b-a581-0373012700b4` at 1280): `needsFixLater: false` → field absent, `offloadedColdKey` → field absent, `offloadedAtIso` → field absent, in every ZIP/JSON, warm/cold round at both widths.
  - `animalPhotos` `711b8ff1-43fe-49d0-bbd3-8b526082e86a` (Fire Drill Buck's photo): `storedBytes` 17382 → 17380 in 390 ZIP warm and 390 ZIP cold only. No other field diff in any photo.
  - `settings`: `lastRestoreMeta` added (fileName/format/restoredAtIso), `updatedAt` changed; backup top-level `exportedAtIsoUtc` / `exportedAtLocal` differ per fresh export. No other settings field differed.
- **Every record in the list** (exact ids; ids differ per width because the seed ran fresh per profile):

| Type | Record | 390 × 844 id | 1280 × 900 id |
| --- | --- | --- | --- |
| Animal | Fire Drill Buck (FD-001, Active, 4252 g) | `4a0cdeaf-ee06-48bb-b3ed-99c4893022cf` | `03b4c125-af57-4c20-b640-1b6c12d1405a` |
| Animal | Fire Drill Doe (FD-002, Active, 3799 g) | `1561e967-f095-41fa-a239-fbd352521d43` | `1fab2c4b-60f8-4891-ae95-ef4d55a235ef` |
| Animal | Fire Drill Kit (FD-003, Active, 964 g) | `d390ed9b-b7ab-4eee-b0cb-46cda2cf7867` | `5921f601-ecea-4d96-a040-52a8848a4bfa` |
| Animal | Fire Drill Retired (FD-004, Sold, 3657 g, offloaded) | `afc64151-e2b0-43f8-863b-fb8d7e4efe37` | `83508d1a-cee7-417b-a581-0373012700b4` |
| Photo | Fire Drill Buck photo (17382 B / 10416 B) | `711b8ff1-43fe-49d0-bbd3-8b526082e86a` | `05e126f0-8202-4cfb-bce2-1cc318a4386b` |
| Photo | Fire Drill Doe photo (19812 B / 11910 B) | `25f8a932-5b12-4e6b-b380-dca0f09b2811` | `2ad14df7-1cfa-4cac-b829-694c313bda3a` |
| Photo | Fire Drill Kit photo (70392 B / 35280 B) | `c432447f-7368-4739-b8a6-808719f5a7a9` | `bb2e954a-869d-48db-a5b9-78c5ee686fcd` |
| Photo | Fire Drill Retired photo (76752 B / 37520 B, offloaded) | `128c7845-084b-44f8-a5b3-7bc1f36ec435` | `cc52bbf3-c909-412c-826b-149101e9a2f8` |
| Care log | Fire Drill Kit `Fire drill weight check` 2026-12-03 964 g | `03ab95ca-11cf-4cdc-9300-5baf15cb0580` | `6cd4640c-d2d4-476f-a6fe-9db113d56f60` |
| Care log | Fire Drill Doe `Fire drill weight check` 2026-12-02 3799 g | `500ce768-76c4-499d-a381-0abc150b0a19` | `5f6c3f56-2e4d-4048-b2ca-2b1ca2bf941d` |
| Care log | Fire Drill Buck `Fire drill weight check` 2026-12-01 4252 g | `00431439-0c2e-4b14-b959-30af37a982df` | `3d7f646b-9a23-4fe1-a4af-adaa0a148393` |
| Care log | Fire Drill Retired `Fire drill retired care` 2026-12-04 3657 g | `0351d734-b85a-478f-9011-91de6970727e` | `4683a086-67e0-4397-94c0-06d6f1ae6163` |
| Breeding | Fire Drill Buck × Fire Drill Doe, 2026-12-01, Bred | `054e48a3-63d5-43b3-9269-c2ae523bc505` | `51bc25fd-03c4-4042-85fa-4238698cc0d1` |
| Task | Fire drill open task, due 2026-12-30, open | `7f552a34-0b72-4476-a35a-496e8019a31e` | `b5e9ec52-9c97-442d-b61f-952291f4dd89` |
| Task | Tidy app data, due 2027-04-22, open | `4f957917-0d3a-48bc-a1fb-b1f9baf95dbd` | `d96a0d90-e3c9-423b-9b99-4e71a725a6b1` |
| Task | Fire drill done task, due 2026-12-20, completed | `23acdea3-c30f-4745-81b0-ce2d7b94ce4d` | `73d82125-0706-4d51-82ee-78c00e8fad06` |
| Species profile | Rabbit | same profile record, 1 profile | same profile record, 1 profile |

- **Source anchors for the finding:** `Fire Drill Retired` is in the backup JSON with `offloadedColdKey` and an `animals` record alongside active animals, because exports merge cold-store bundles into the snapshot (`src/domain/backupVaultMerge.ts`, `useHubBackupActions.ts` `mergeColdStoreBundlesIntoExportSnapshot`). Replace-restore imports that snapshot into the normal workspace arrays; the restored animal has no cold-store bundle in `/cold` and no `offloadedColdKey`, so Herd lists it in Archived (`isAnimalArchived`) and the Offloaded animals button has count 0. The restore inspector's result card counts it as archived: `4 animals (3 active, 1 archived)`. This is one finding for the owner; no fix was made in this look-only job.
- **Not touched:** no app source, test, gate, ceiling, boot lock, module wiring, prompt, release file, staging file or `AskKim/Pedigree` change. Scratch walk scripts and downloaded backups lived in `/tmp` and the ignored `.walk-scratch/` folder was removed before commit.

### Checks on the final branch tip

| Check | Exit | Result |
| --- | --- | --- |
| `npm run rules:load` | 0 | PASS |
| `npm run knowledge:write` | 0 | PASS |
| `npm run verify:gates` | 0 | PASS |
| `npm run preflight:lint` | 0 | PASS |
| `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` | 0 | PASS |
| `npm run verify:landing-tree` | 0 | PASS |
| `npm run verify:wire` | 0 | PASS |
| `npm run verify:wire-index` | 0 | PASS |
| `npm run verify:agent-doc-links` | 0 | PASS |
| `npm run audit:docs -- --check` | 0 | PASS |
| `git diff --check` | 0 | PASS |
| Browser walk | 0 | PASS: 8 restores (ZIP/JSON × warm/cold × 390/1280), 0 app console or page errors, 32 screenshots |
| `verify:coverage` | — | Not run: docs-only change, CI-owned outer gate |
