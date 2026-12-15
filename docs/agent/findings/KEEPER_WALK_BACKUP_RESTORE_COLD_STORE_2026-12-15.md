SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk, 2026-12-15: backup, restore on a new device, and the cold store

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

This is a walk as a keeper through export, restore on a new phone, repeated restores, the restore
prompt states, and the cold store. The walk used the dev build (`repo 6b74200a3 · page 6b74200a`)
in Chromium 158 at **390 × 844** and **1280 × 900**.

All screenshots are under
[`docs/agent/state/walk-backup-2026-12-15/`](../state/walk-backup-2026-12-15/).

### The workspace I started with

I made a workspace named **Willow Walk Rabbitry** and added three rabbits through the real Herd
form: **Flint** (`NZR-501`, Buck) with one photo (`docs/agent/memory-map/photo.jpg`, 1.69 MB,
optimised to a 1024 × 1024 WebP, 121.0 KB), **Juniper** (`NZR-502`, Doe) and **Clover**
(`NZR-503`, Doe). I logged one breeding, **Flint × Juniper**, `Bred Dec 15, 2026 · Due Jan 15,
2027`, which cascaded six dated chores. The app's **Shows & Events** screen is hidden on this build:
visiting `/shows/` showed

> `A link asked for Shows & Events, which is switched off on this device, so the app opened its usual first screen.`

so I added a show through the app's own **Merge (.JSON / .ZIP)** door using the repository fixture
`scripts/fixtures/reflow-seed.json`. The merge preview said

> `Will add 2 new animal(s) & 0 new photo(s), while matching 0 existing animal(s) and 0 photo(s).`

and after confirming the app said

> `Imported 13 records: 2 animals, 1 breeding, 1 chore, 9 other records.`

The workspace then held **5 animals · 2 breedings · 1 species · 7 chores · 1 photo**, with the show
**Reflow Open Show** (`2026-12-20`, entered `reflow-sire`) in the stored snapshot.

### 1. Export from the keeper's own door

I opened **Import / Export Hub** (`/import-export/`), **01 · System Backup**. Before I pressed any
export button, the screen said:

> `Download self-contained system archives (.ZIP, .JSON, .CSV, or raw .SQLITE) and manage redundant local snapshots across OPFS, IndexedDB, and connected backup folders. Only the .JSON and .ZIP archives can be restored; the .CSV is the same records in a spreadsheet.`

The empty-backup banner said:

> `No external backup exported yet`
> `Download a complete .ZIP backup (Import / Export Hub → Complete Archive (.ZIP)) to safeguard your records, database, and images.`

The buttons sit under the heading `Downloadable System Archives (Off-Device Storage)`.

**Complete Archive (.ZIP).** I pressed **Complete Archive (.ZIP)**. The file that landed in the
browser's downloads was `pedigree-archive-2026-12-15-020851.zip`, **143,944 bytes** (140.6 KB,
SHA-256 `3ae7aac2c3e2088a5f1b6bc76cb0c522887704a1d6863a5256ac3ea65db0d471`). The app's sentence was:

> `Saved pedigree-archive-2026-12-15-020851.zip (5 animals · 1 photo files · 140.6 KB).`

`Backup Status` changed to `Protected & Current`, `Last: Dec 15, 2026, 2:08 AM (.ZIP)`. The ZIP
held `pedigree-backup.json`, `records/animals.csv`, `photos/manifest.json`, `README.txt`, and
`photos/Rabbit/NZR-501_Flint/01-cover-photo.webp`. The JSON inside the ZIP held **5 animals, 2
breedings, 1 show, 7 tasks, 1 species profile** and **0 embedded `animalPhotos`** (the photo is the
separate WebP file plus manifest entry). Its README calls it

> `The Free Pedigree Project — Complete Portable Backup Archive (.ZIP)`

and says `To restore or merge everything back into The Free Pedigree Project on any phone or PC:`
then points to the hub's restore door. The README's contents list says `Complete herd, lineage,
breeding, chore, care log, and species memo pad database`; it does not mention shows.

**Timestamped Full Backup (.JSON).** I also pressed **Timestamped Full Backup (.JSON)**. The file
`pedigree-full-backup-2026-12-15-020913.json`, **205,086 bytes**, SHA-256
`dcb5146a2560b333ec1c2fca53426c11e66a7d2f674557f9aecb4c4b8a9c7716`, landed. The app said:

> `Downloaded pedigree-full-backup-2026-12-15-020913.json (5 animals, 1 embedded photos).`

`Backup Status` read `Protected & Current`, `Last: Dec 15, 2026, 2:09 AM (.JSON)`. The JSON held
**5 animals, 1 embedded WebP photo, 2 breedings, 1 show, 7 tasks, 1 species profile**.

**Where the phone puts the file.** The screen never says where the file goes. In this browser it
went to the browser's downloads; on a phone that is normally Downloads or Files. The only hint is
the section heading `Downloadable System Archives (Off-Device Storage)`. The app does not say
"Downloads", does not say to copy the file to another device or drive, and uses two verbs
(`Saved` for ZIP, `Downloaded` for JSON).

### 2. Restore into an empty workspace on a new phone

I opened a second browser profile (a clean Playwright context with the same preview sign-in cookie
but none of the first profile's IndexedDB, OPFS or localStorage). It showed the fresh **Getting
Started** wizard with `0 records`. I named it **New Phone**, chose `Add your first animal` and
finished setup, then opened `/import-export/` and chose the exported ZIP at
**Restore / Replace (.JSON / .ZIP)**.

The Pre-Restore Inspector said, in full for the data lines:

> `Pre-Restore Inspector: exported-archive.zip`
> `ZIP`
> `Willow Walk Rabbitry · Mode: Replace Current Workspace`
> `Animals` `5 (5 active / 0 arch)`
> `Photos` `1 · 121.0 KB`
> `Breedings / Chores` `2 / 7`
> `Integrity Checks` `0 dup · 0 sex · 0 health`
> `Feed Lots: 1`
> `Feed Logs: 1`
> `Species Breakdown in Archive` — `Rabbit: 5 animals, 1 photos (121.0 KB)`
> `Replace Impact Summary`
> `Current workspace (0 animals) → Incoming (5 animals, net +5). A safety backup of your current workspace is saved first.`
> `Confirm & Replace Workspace Data`

The inspector did **not** list shows as a separate item or warn that anything might be missing. It
also promised `A safety backup of your current workspace is saved first.` with 0 animals in the
current workspace.

After I pressed **Confirm & Replace Workspace Data**, the app said:

> `Restored 5 animals & 1 photo from ZIP backup.`
> `5 animals · 2 breedings`
> `1 species · 7 chores`
> `1 photo · 121.0 KB`
> `Backup Status` / `Protected & Current`
> `Last: Restored from exported-archive.zip`

I exported a fresh full JSON from the new profile and compared it with the original. **Everything
came back:**

- **Animals:** 5 of 5, same names, ear tags, sexes and breeds: `Flint NZR-501`, `Juniper NZR-502`,
  `Clover NZR-503`, `Reflow Buck RFLOW01`, `Reflow Doe RFLOW02`.
- **Photo:** 1 of 1, same animal id, same WebP data URL (165,243 characters), `image/webp`.
- **Breedings:** 2 of 2, same sire/dam ids and `Bred` status.
- **Show:** 1 of 1, `Reflow Open Show`, same `enteredAnimalIds` (`reflow-sire`), dates and notes.
- **Tasks:** 7 of 7, same titles, including the six `Juniper (× Flint)` chores.
- **Species list:** the selected species profile `Rabbit` came back as 1 of 1. The other ten
  species were never added.

Nothing was missing from the restored file. The only thing the keeper cannot see in the UI is the
show itself, because Shows & Events is switched off on this build.

### 3. Restore twice, and restore on top of existing records

I returned to the first profile and restored the same ZIP with **Restore / Replace**:

- **First restore onto the 5-animal workspace:** preview `Current workspace (5 animals) → Incoming (5 animals, net +0). A safety backup of your current workspace is saved first.` Result: `Restored 5 animals & 1 photo from ZIP backup.`, counts stayed **5 animals · 2 breedings · 1 species · 7 chores · 1 photo**. Local Backup Vault went from 4 to 5 snapshots.
- **Second restore of the same ZIP:** exact same counts and message; vault went from 5 to 6 snapshots. **No duplicate herd:** 5 animals before, 5 after.
- **Restore on top of a changed workspace:** I added a local-only rabbit **Willow** (`NZR-504`, Doe), so the herd was `Active (6)`. The Replace preview then said:
  > `Current workspace (6 animals) → Incoming (5 animals, net -1). 1 existing local animal(s) are not in this backup. A safety backup of your current workspace is saved first.`
  After confirming: `Restored 5 animals & 1 photo from ZIP backup.` and the herd went back to **5 animals**. Willow was dropped as warned, but the preview gave only the count `1 existing local animal(s)` and did not name Willow. Vault went from 6 to 7 snapshots.
- **Merge the same ZIP on top of existing records:** I chose **Merge (.JSON / .ZIP)**. The preview said:
  > `Willow Walk Rabbitry · Mode: Merge Into Current Workspace`
  > `Will add 0 new animal(s) & 0 new photo(s), while matching 5 existing animal(s) and 1 photo(s). A matched record is replaced only when the file copy is newer; otherwise the copy already here stays.`
  After confirming, the result card said `No new records — these were already here.` and `Skipped 5 duplicate ids.` Counts stayed **5 animals · 2 breedings · 1 species · 7 chores · 1 photo**. No duplicate herd, no half-merged herd, and no silently dropped records.

### 4. Restore prompt states

To be walked.

### 5. Cold store

To be walked.

### 6. Promises the app does not keep

Findings in order are collected at the end of the walk.

## PART 2 — FOR AI / DEVELOPERS

Environment: worktree `/workspace/chats/24f845e9c2bb266b34a7ce70`, branch
`freebuff/24f845e9c2bb266b34a7ce70`, dev server `vite --host 0.0.0.0 --port 3004` on base `HEAD`
`6b74200a3`. Viewports set with Playwright `setViewportSize` at 390 × 844 and 1280 × 900. The second
profile was `browser.newContext({ viewport: { width: 390, height: 844 } })` with only the two
preview cookies copied from the first context.

Evidence files: `exported-archive.zip` (143,944 B), `exported-full-backup.json` (205,086 B),
`new-phone-restored-export.json` (204,954 B) and screenshots `01`–`17` in
`docs/agent/state/walk-backup-2026-12-15/`.

The show came from `scripts/fixtures/reflow-seed.json` through the real Merge path; Shows & Events
is hidden in `src/app/moduleHiderIds.ts` (`shows: 'hidden'`), so `/shows/` redirects to the landing
page with the switched-off notice. Module status was not changed.

Restore code paths walked: `HubImportsPanel` merge/replace inputs →
`handleBackupArchiveUpload` → `inspectBackupArchiveOffThread` → `handleConfirmPendingRestore` →
`installImportedSnapshot`.
