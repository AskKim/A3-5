SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk, 2026-12-15: backup, restore on a new device, and the cold store

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

This is a walk as a keeper through export, restore on a new phone, repeated restores, the restore
prompt states, and the cold store. The walk used the dev build in Chromium 158 at **390 × 844**
and **1280 × 900**. Steps 1–3 and the cold-store walk ran on `main` at `6b74200a3`; during the
walk another chat landed the marker-only restore prompt on `main` (`c16b1073b`), which this branch
merged (`dd7bc99b3`) and the marker-only state was re-walked on the merged build. Screenshots are
under [`docs/agent/state/walk-backup-2026-12-15/`](../state/walk-backup-2026-12-15/).

### The workspace I started with

I made a workspace named **Willow Walk Rabbitry** and added three rabbits through the real Herd
form: **Flint** (`NZR-501`, Buck) with one photo (`docs/agent/memory-map/photo.jpg`, 1.69 MB,
optimised to a 1024 × 1024 WebP, 121.0 KB), **Juniper** (`NZR-502`, Doe) and **Clover**
(`NZR-503`, Doe). I logged one breeding, **Flint × Juniper**, `Bred Dec 15, 2026 · Due Jan 15,
2027`, which cascaded six dated chores.

The app's **Shows & Events** screen is hidden on this build: visiting `/shows/` showed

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

**Fixed (copy landing, 2026-12-15).** The heading is now `Downloadable System Archives`, with one
plain line: `Each file goes to your browser's Downloads folder. On a phone, open Files → Downloads
to find it. Copy the file to another device or drive for a copy off this phone.` Every hub export
toast now starts `Saved <file> to your browser's Downloads folder (...)` for the complete ZIP,
timestamped JSON, records-only JSON, photos ZIP, raw SQLite and CSV. Screenshots `01`–`04` in
[`docs/agent/state/backup-destination-and-cold-store-2026-12-15/`](../state/backup-destination-and-cold-store-2026-12-15/).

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
  After confirming: `Restored 5 animals & 1 photo from ZIP backup.` and the herd went back to **5 animals**. Willow was dropped as warned, but the preview gave only the count `1 existing local animal(s)` and did not name Willow. Vault went from 6 to 7 snapshots on this replace (4 → 5 → 6 → 7 total).
- **Merge the same ZIP on top of existing records:** I chose **Merge (.JSON / .ZIP)**. The preview said:
  > `Willow Walk Rabbitry · Mode: Merge Into Current Workspace`
  > `Will add 0 new animal(s) & 0 new photo(s), while matching 5 existing animal(s) and 1 photo(s). A matched record is replaced only when the file copy is newer; otherwise the copy already here stays.`
  After confirming, the result card said `No new records — these were already here.` and `Skipped 5 duplicate ids.` Counts stayed **5 animals · 2 breedings · 1 species · 7 chores · 1 photo**. No duplicate herd, no half-merged herd, and no silently dropped records.

### 4. The restore prompt in its states

**Marker-only empty browser** (localStorage prior-use marker only; no database, no OPFS backup,
no rolling snapshot; screenshot `19-prompt-marker-only-390.png` / `20-prompt-marker-only-1280.png`):

> `Could Not Find Your Herd`
> `No herd records or backup were found in this browser. Upload an exported backup file, or choose how to start below.`
> `No OPFS /backups or rolling IndexedDB snapshot was found in this browser origin. Upload an exported .JSON, .ZIP, or .SQLITE backup file below, or explicitly choose Start Fresh.`
> Buttons: `Upload Backup File (.JSON / .ZIP / .SQLITE)`, `Start Over with an Empty Workspace`, `Reload Sample Data`

The background was `GETTING STARTED · STEP 1 OF 3`, `Welcome to The Free Pedigree Project`.
Before merging `main`'s marker-only change, the same state showed `Browser Storage Cleared — Restore
Your Herd?`; the re-walk on the merged build shows the words above.

**Real backup present** (marker `Willow Walk Rabbitry`, `animalCount: 5`, OPFS
`backups/monthly-2026-12-202612150716497-4983cb.vault.zip` kept, primary database deleted;
screenshot `21-prompt-real-backup-390.png` / `22-prompt-real-backup-1280.png`):

> `Browser Storage Cleared — Restore Your Herd?`
> `The primary local database appears empty, but evidence of prior use was detected for Willow Walk Rabbitry (5 prior records). Sample herds were paused so nothing is overwritten.`
> `Latest OPFS Vault Backup Available`
> `Monthly Auto · 12/15/2026, 2:16:49 AM · 5 animals · 1 photos · 142.5 KB`
> Button: `Restore Latest OPFS Backup (5 animals)`
> `This restores a vault this build wrote. A backup from an earlier build is not imported by design — restore its JSON or ZIP export below, or pick a snapshot.`
> Other buttons: `Upload Backup File (.JSON / .ZIP / .SQLITE)`, `Start Over with an Empty Workspace`, `Reload Sample Data`

**Corrupted database** (34 bytes of text in `db/pedigree_master.sqlite`, no backups; screenshot
`23-prompt-corrupted-db-390.png` / `24-prompt-corrupted-db-1280.png`):

> `Local Database Corrupted — Choose a Recovery Option`
> `The primary local SQLite database failed integrity checks (File "pedigree_master.sqlite" is too small (34 bytes) to be a valid SQLite database.). Automatic starter seeding was paused so your stored backups or recovery options are not silently overwritten.`
> `No OPFS /backups or rolling IndexedDB snapshot was found in this browser origin. Upload an exported .JSON, .ZIP, or .SQLITE backup file below, or explicitly choose Start Fresh.`
> Buttons: `Upload Backup File (.JSON / .ZIP / .SQLITE)`, `Start Over with an Empty Workspace`, `Reload Sample Data`

**Fresh install with no marker** (screenshot `18-prompt-fresh-install-390.png`): no dialog. The
screen was `GETTING STARTED · STEP 1 OF 3`, `Welcome to The Free Pedigree Project`,
`Everything stays on this device. Nothing is uploaded, and no account is needed. Three short steps
and your workspace is ready.`, `Step 1 of 3. 0 done.`, workspace name prompt, and `0 records`.

### 5. The cold store: offload, find it, bring it back

On Flint's profile I pressed **Edit**, changed **Herd Status** to `Sold` and pressed **Save
Rabbit**. The app opened the offload prompt (`25-offload-prompt-390.png` /
`26-offload-prompt-1280.png`):

> `Archive Flint to OPFS`
> `Offload full photos & logs to OPFS /cold?`
> `Flint was saved as Sold. You can keep its record in the local Archived tab, or compress its full-resolution photos and care logs into an .cold.zip bundle in OPFS /cold (any sire/dam pedigree lineage links stay intact as a lightweight Pedigree Reference stub).`
> `Always auto-offload Sold/Deceased records`
> Buttons: `Keep in Archived Tab`, `Offload to cold store`

I pressed **Offload to cold store**. The app said:

> `Offloaded 1 animal to the cold store (0 retained as Pedigree Reference stubs).`

The Herd screen then showed `Active (4)`, `Archived (0)`; Flint was gone from the Herd list. In the
browser's OPFS, `/cold` held `cold-index.json` and
`cold-20261215071845-rabbit-nzr-501-a46e96.cold.zip`.

The Hub's summary now read `4 animals · 2 breedings`, `1 species · 7 chores`,
`0 photos · 0 B`, and a button `Cold store (1 · 1 animals)`. Pressing it opened the Cold store
dialog (`31-cold-store-modal-390.png` / `32-cold-store-modal-1280.png`):

> `Cold store (OPFS)`
> `Full animal records, high-resolution photos, and care logs offloaded from active SQLite memory. Ancestor-linked records keep lightweight Pedigree Reference stubs.`
> `Automatically offload Sold & Deceased animals to OPFS cold store on save`
> `All Species (1)` · `Rabbit · 1 animal`
> `Archived 12/15/2026, 2:18:45 AM · 1 photo · 0 care logs · 135.9 KB`
> Buttons: `Restore to Active`, `Restore as Archived`, and two icon-only buttons (download, delete)
> `Flint (NZR-501) · Sold · New Zealand Red Red`

**Can the keeper tell where it went and how to get it back?** Only partly. The prompt and modal
name `OPFS /cold` and `.cold.zip`, and the modal title says `Cold store (OPFS)`. That is technical
and does not say the bundle is in this browser's storage and goes with a browser site-data clear.
Once offloaded, there was no Herd row or Pedigree Reference stub to open (0 retained), so the only
door back was knowing to open **Import / Export Hub → Cold store**. The modal's restore buttons
(`Restore to Active` / `Restore as Archived`) are clear once found; the per-bundle download is an
icon with no visible text. The prompt's `Any sire/dam pedigree lineage links stay intact as a
lightweight Pedigree Reference stub` was not true for this case: the toast said `0 retained` even
though Flint was the sire in the `Flint × Juniper` breeding.

**Fixed (copy landing, 2026-12-15).** The keeper copy now names the place in plain words. The
offload dialog title is `Offload Flint?`, the card heading is `Offload full photos and care logs?`,
and the paragraph says offloaded animals leave the active herd and gives the way back: `To bring
one back, open Import / Export Hub → Offloaded animals, then press Restore to Active.` The toast
says `Offloaded 1 animal from your herd. To get it back, open Import / Export Hub → Offloaded
animals, then press Restore to Active.` The hub button is `Offloaded animals (1 · 1 animal)`. The
modal title is `Offloaded animals`; its subtitle says the cold store holds animals you offloaded
from your herd, that their photos and care logs stay in this browser, to press Restore to Active
to bring one back, and that clearing site data removes them. `Download` is now visible text. The
stale stub claim and the `OPFS /cold` / `.cold.zip` words are gone from this copy. Screenshots
`05`–`12` in the same folder.

I pressed **Restore to Active**. The app said:

> `Restored 1 animal(s), 1 photo(s), and 0 care log(s) from the cold store.`

The Hub returned to `5 animals · 2 breedings`, `1 species · 7 chores`, `1 photo · 121.0 KB`,
`Cold store (0)`. The Herd screen showed `Active (5)`, `Archived (0)`, and Flint (`NZR-501`,
Buck, `Active`) with his photo back.

**What happened when I exported while Flint was in the cold store.** This is the biggest finding.
The Hub's summary was `4 animals · 2 breedings`, `0 photos · 0 B`, `Cold store (1 · 1 animals)`.
Pressing **Complete Archive (.ZIP)** produced `pedigree-archive-2026-12-15-021930.zip` of **5,807
bytes** (5.7 KB) with the sentence

> `Saved pedigree-archive-2026-12-15-021930.zip (4 animals · 0 photo files · 5.7 KB).`

The ZIP had no `photos/` image and its JSON held **4 animals, 0 photos** (`Clover`, `Juniper`,
`Reflow Buck`, `Reflow Doe`); Flint and his photo were absent. The README still called itself
`The Free Pedigree Project — Complete Portable Backup Archive (.ZIP)` and said `To restore or merge
everything back`. **Timestamped Full Backup (.JSON)** likewise said
`Downloaded pedigree-full-backup-2026-12-15-021947.json (4 animals, 0 embedded photos).` and was
20,231 bytes; `Backup Status` still read `Protected & Current` / `Last: Dec 15, 2026, 2:19 AM (.JSON)`.
I restored that ZIP into another clean profile (as a new phone): the Pre-Restore Inspector said
`Animals 4 (4 active / 0 arch)`, `Photos 0 · 0 B`, `Integrity Checks 0 dup · 0 sex · 1 health`
with no warning about the cold store; after confirming the app said
`Restored 4 animals & 0 photos from ZIP backup.` and `Cold store (0)`. The new phone had neither
Flint nor his photo.

### 6. Promises the app does not keep, most important first

1. **Cold-store animals and photos are missing from every exported backup, with no warning.**
   Screen: **Import / Export Hub → 01 · System Backup** while the Cold store button reads
   `Cold store (1 · 1 animals)`. Counts: workspace UI says `4 animals` and `0 photos · 0 B`; the
   ZIP says `4 animals · 0 photo files · 5.7 KB`; a pre-offload export had `5 animals · 1 photo
   files · 140.6 KB`. Words still shown: `Complete Portable Backup Archive (.ZIP)`, `To restore or
   merge everything back`, `Download a complete .ZIP backup ... to safeguard your records, database,
   and images`, and `Protected & Current / Last: Dec 15, 2026, 2:19 AM (.JSON)`. The new-phone
   restore gives `4 animals`, `0 photos`, `Cold store (0)` with no warning. This is the promise the
   whole app rests on and it is not kept for offloaded records. **Fixed 2026-12-15 on main** by the
   cold-store export landing (commits `a0772bace` and `90d2e8040`; state page
   [`docs/agent/state/backup-cold-store-export-2026-12-15.md`](../state/backup-cold-store-export-2026-12-15.md)):
   ZIP and JSON exports now carry cold-store animals, photos and care logs, and a restore releases
   the cold-store flag so they land in the active herd.

2. **"Off-Device Storage" and the export messages do not say where the file is or that it must be
   copied off the phone.** Screen: Hub `Downloadable System Archives (Off-Device Storage)`. Words:
   `Saved pedigree-archive-2026-12-15-020851.zip (5 animals · 1 photo files · 140.6 KB).` and
   `Downloaded pedigree-full-backup-2026-12-15-020913.json (5 animals, 1 embedded photos).` The
   file lands in the browser's downloads (Downloads/Files on a phone); the screen never says
   `Downloads`, never says to copy it to another device or drive, and counts 5 animals/1 photo.
   The only safety copy the app makes on a replace is    the local vault snapshot (`A safety backup of
   your current workspace is saved first.`), which lives in the same browser storage this app's
   own pages say can be cleared; it is not an exported file. **Copy fixed 2026-12-15 (commit
   `31ab4995c`):** the hub now names the browser's Downloads folder and the phone path Files →
   Downloads, asks the keeper to copy the file to another device or drive, and every export toast
   names the browser's Downloads folder. The safety-backup wording and the counts above are
   unchanged.

3. **Offloading a sire with a breeding retained 0 Pedigree Reference stubs and left a dangling
   reference.** Screen: Herd after offload; word `Offloaded 1 animal to the cold store (0 retained
   as Pedigree Reference stubs).`, `Active (4)`, `Archived (0)`. Count: 1 breeding still referenced
   Flint, and the new-phone inspector for a backup taken while offloaded reported
   `Integrity Checks 0 dup · 0 sex · 1 health`. The prompt promised `any sire/dam pedigree lineage
   links stay intact as a lightweight Pedigree Reference stub`. Not fixed.

4. **The cold store's location and way back use technical words and only one non-Herd door.**
   Screen: offload prompt and **Import / Export Hub → Cold store** dialog. Words: `Offload full
   photos & logs to OPFS /cold?`, `an .cold.zip bundle in OPFS /cold`, `Cold store (OPFS)`. Count:
   1 bundle, 1 animal, 1 photo, 0 care logs; after offload `0 retained` stubs meant Flint could
   not be opened from Herd; the only path back was Hub → `Cold store (1 · 1 animals)` → `Restore
   to Active`. The per-bundle download is an icon with only an aria-label; nothing says a browser
   site-data clear takes the cold store with it. **Copy fixed 2026-12-15 (commit `31ab4995c`):**
   the prompt, toast, hub button (`Offloaded animals (1 · 1 animal)`) and modal now use plain
   offloaded-animal words, give the path back, say the bundles stay in this browser and why a
   site-data clear removes them, and show `Download` text on the download button. The stub-count
   defect in finding 3 is unchanged.

5. **Shows are hidden from the keeper and absent from the restore preview's own counts.** Screen:
   `/shows/` shows `A link asked for Shows & Events, which is switched off on this device, so the
   app opened its usual first screen.` The archive held 1 show (`Reflow Open Show`) and it
   returned on the new phone (1 of 1), but the Pre-Restore Inspector listed Animals, Photos,
   Breedings/Chores and species only; it never named shows. Not fixed (module status left alone).

6. **The Replace warning counts the local animals it will drop but does not name them.** Screen:
   Pre-Restore Inspector after adding Willow (`NZR-504`). Words: `1 existing local animal(s) are
   not in this backup.` Count: 1; after confirming, Willow was gone and the herd was 5. The word
   `animal(s)` and `net -1` are also technical. Not fixed.

7. **The ZIP README says "Complete" and "everything" but its contents list omits shows.** Screen:
   the ZIP's `README.txt`. Words: `The Free Pedigree Project — Complete Portable Backup Archive
   (.ZIP)`, `To restore or merge everything back`, contents `Complete herd, lineage, breeding,
   chore, care log, and species memo pad database.` Count: the archive held 1 show (`Reflow Open
   Show`) and 7 tasks; shows are not in the contents list. Not fixed.

8. **Both recovery cards tell the keeper to "explicitly choose Start Fresh" when no button says
   that.** Screen: `Could Not Find Your Herd` and `Local Database Corrupted — Choose a Recovery
   Option`. Words: `... or explicitly choose Start Fresh.` Buttons: `Start Over with an Empty
   Workspace`, `Reload Sample Data`. Count: 0 buttons named `Start Fresh`. Not fixed.

9. **Technical restore/merge words remain.** Screen: Pre-Restore Inspector and merge result.
   Words: `0 arch`, `0 dup · 0 sex · 0 health`, `net +5`, `Skipped 5 duplicate ids.` Counts: 0
   archived, 0 duplicates, 0 sex or health issues in the clean backup; 5 duplicate ids skipped.
   Not fixed (already listed in the 2026-12-14 walk).

### Old-format backup fixture

There is no old-format backup fixture in the repository to walk: every JSON fixture under
`scripts/fixtures/` and `docs/fixtures/edge-cases/` has `format: pedigree-backup`,
`package: Pedigree`, `version: 5`, `_schemaVersion: 6` (24 files checked). The fields without a
screen are listed in
`ANIMAL_FIELDS_WITH_NO_SCREEN_2026-12-15.md` — retired 2026-12-18; carried by owner register row decision-import-show-fields;
`purchaseCostCents`, `importShowName` and `importShowAward` remain stored invisibly.

### What I fixed in this walk

**A replace preview promised a safety backup on an empty workspace where no backup is written.**
The replace path calls `hasWorkspaceDataToProtect(currentSnapshot)` and skips the safety
backup when the workspace is empty, but `HubImportsPanel` printed

> `A safety backup of your current workspace is saved first.`

unconditionally. On the new-phone restore preview with `Current workspace (0 animals)` the
sentence was false. I added a failing-first render test
(`does not promise a safety backup when the workspace is empty` in
`src/components/__tests__/importExportHubBackupRestore.render.test.tsx`) and made the sentence
appear only when `hasWorkspaceDataToProtect(snapshot)` is true in
`src/components/hub/HubImportsPanel.tsx`. The cleaned 390 px and 1280 px previews are
`38-empty-preview-fixed-390.png` and `39-empty-preview-fixed-1280.png`; the existing 18-animal
replace test still sees the sentence. Branch commit: see the wire entry for this job.

## PART 2 — FOR AI / DEVELOPERS

Copy landing 2026-12-15 (commit `31ab4995c`, branch `freebuff/d22dbb5a3ea1db88b1d9cc19`): fixed
walk sections 1 and 5 (export destination and cold-store keeper wording) with tests updated in the
same landing; state page
`docs/agent/state/backup-destination-and-cold-store-2026-12-15.md` and screenshots `01`–`12` under
`docs/agent/state/backup-destination-and-cold-store-2026-12-15/`. Finding 3 (dangling pedigree
reference) was not changed; finding 1 (cold-store animals missing from exports) is fixed on main
by the cold-store export landing named above. On the merged tree the 13 touched test files plus
main's two cold-store export suites passed 15 files / 331 tests.

Environment: worktree `/workspace/chats/24f845e9c2bb266b34a7ce70`, branch
`freebuff/24f845e9c2bb266b34a7ce70`, dev server `vite --host 0.0.0.0 --port 3004` on base `HEAD`
`6b74200a3`, then merged `main` `c16b1073b` into the branch. Viewports set with Playwright
`setViewportSize` at 390 × 844 and 1280 × 900. The second profile was
`browser.newContext({ viewport: { width: 390, height: 844 } })` with only the two preview cookies
copied from the first context. Clean-origin prompt states used the same cookie copy on fresh
contexts and a static `/404.html` stop to edit storage without the app running.

Evidence: the exported files were checked on disk during the walk and then moved out of the tree
because `verify:landing-tree` rejects download-like files: `exported-archive.zip` (143,944 B,
SHA-256 `3ae7aac2...b0d471`), `exported-full-backup.json` (205,086 B, SHA-256 `dcb5146a...c7716`),
`new-phone-restored-export.json` (204,954 B), `exported-with-cold-store.zip` (5,807 B),
`exported-with-cold-store.json` (20,231 B). Screenshots `01`–`39` remain under
`docs/agent/state/walk-backup-2026-12-15/`.

Restore code paths walked: `HubImportsPanel` merge/replace inputs → `handleBackupArchiveUpload` →
`inspectBackupArchiveOffThread` → `handleConfirmPendingRestore` → `installImportedSnapshot`.
Cold store code: `AnimalEditorModal` offload prompt → `offloadAnimalsToColdStoreAction` →
`offloadAnimalsToColdStoreUnqueued` → `opfsStorage.saveOpfsColdBundle` /
`restoreColdStoreBundle` (`useSyncActions.ts`). Backup export code: `HubBackupPanel` /
`useHubBackupActions` → `syncExportBuilders` / `backupArchive` / `buildColdStoreBundle`; cold
store bundles live in OPFS `/cold` and are not read by the ZIP or JSON export builders.

The show came from `scripts/fixtures/reflow-seed.json` through the real Merge path; Shows & Events
is hidden in `src/app/moduleHiderIds.ts` (`shows: 'hidden'`), so `/shows/` redirects to the landing
page with the switched-off notice. Module status was not changed. The `reflow-seed.json` merge
also brought `Reflow Buck`, `Reflow Doe`, a second breeding, a chore, 1 feed lot, 1 feed log, 1
care log and 1 show into the workspace; the restored counts above include them.

The fixed preview condition uses `hasWorkspaceDataToProtect(snapshot)` from
`src/domain/backupStatus.ts`, the same predicate `backupImportController.ts` uses before
`saveSafetyRollingBackup`, so the preview now agrees with the write path for empty workspaces and
for a workspace holding only non-animal records (`tasks`, `shows`, `breedings`, photos).
