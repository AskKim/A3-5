SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The "Browser Storage Cleared — Restore Your Herd?" dialog

**Last-Edited Timestamp:** 2026-12-15
**Branch:** original finding on `finding-storage-cleared`; 2026-12-15 fix on `fix/first-run-holds-everywhere-2026-12-15`, commit `f7fe64a24`
**Answer:** **No, the dialog does not lose a keeper's herd.** It is a recovery screen that opens only after the main local database is already empty, missing or unreadable. It deletes nothing. A restore from the OPFS vault backup worked in a real browser and brought back all five rabbits exactly. A full browser storage clear loses every browser-held copy and shows **no recovery dialog**. **Fixed 2026-12-15:** the app now lands on Home and shows Getting Started on every screen after a clear, and that first screen carries one honest sentence saying the records on this device are gone and only an exported backup kept outside the browser can bring them back. The same first screen now carries a quiet `Been here before?` door with three answers, an honest backup line, the existing backup-file loader, and a way back to setup that changes nothing.

## PART 1 — FOR HUMANS

### The short answer

The dialog is not what took the five rabbits. It is what the app shows **after** the main local database was already emptied or damaged. The app's own code never clears the herd on a reload, update, restart, crash or full disk.

We built the app, made a herd of five real rabbits, deleted the main database the way a browser clear would, and reloaded. The dialog appeared and said `(5 prior records)`. We pressed **Restore Latest OPFS Backup (5 animals)**. All five rabbits came back, with the same names and ear tags (`Flint NZR-501`, `Juniper NZR-502`, `Clover NZR-503`, `Kit 1 NZR-504`, `Kit 2 NZR-505`). The app said: `Restored 5 animals & 0 photos from OPFS Vault.`

### 2026-12-15 finding — first run holds every screen and says what a clear means (commit `f7fe64a24`)

Kim found this trap on Chrome on Android at 13:23–13:26 CST: clearing site data from the address
bar while sitting on Breeding removed the animals, but Getting Started blocked only Home, so the
keeper could keep using an empty workspace and see `This workspace is empty` instead of a word about
the clear. Her report came from a **Cricket Icon 5** screenshot; the screenshots linked below are
headless Chromium at 390 × 844 and 1280 × 900 and are **not phone proof**.

**The gate rule.** `shouldShowFirstRunWizard(_route, needsGettingStarted)` in
`src/hooks/workspaceStore/workspaceRoutes.ts` returns `needsGettingStarted` for every route;
`firstRunLandingRoute` returns `home`; `resolveStartupLanding` in
`src/hooks/workspaceStore/useStartupHydration.ts` applies it on boot. One rule, no per-screen checks.
A reload straight onto `/breeding/`, `/herd/` or `/pedigree/` with an empty, uncleared first-run
workspace lands on `/` and shows Getting Started. `src/App.tsx` was not edited.

**The sentence.** `FIRST_RUN_CLEAR_NOTICE` in `src/components/GettingStartedScreen.tsx` is shown
once on the Getting Started header:

> If the browser cleared this site's data, your records on this device are gone, and you can load
> them back only from a backup you exported and saved outside this browser.

It begins with **If** so a fresh installer is not told their data was wiped, and it never claims a
backup exists or promises recovery the app cannot do.

**What survives a browser clear (measured).** Keeper build `assets/index-Drz0C5B3.js` (base `/`) in
headless Chromium, one fresh context per width. Loaded the Rabbit sample (293 animals, 1 photo, 327
sample records), saved a manual vault snapshot via **Import / Export Hub → Backup → Save Snapshot
Now** (`Saved backup snapshot (293 animals, 1 photo · 15.3 KB).`, `Local Backups (4)`), opened
Breeding (`/breeding/`), and cleared the whole origin with CDP
`Storage.clearDataForOrigin({origin, storageTypes:'all'})` (the browser engine's whole-origin clear,
not the Android Chrome UI and not the app's nuclear clear), then reloaded. Before: OPFS held the
database 520,192 B, manual vault zip 15,716 B (390) / 15,721 B (1280) and vault index 571 B;
IndexedDB held 3 rolling snapshots and 2 local sqlite files; localStorage held the `breeding` route,
the manual backup meta, the sentinel and the old update/device stamps. After: **animals none** (boot
log reset to two fresh empty boots, `rowCount:0`), **photos none**, **in-browser backups none** (OPFS
only a fresh 323,584 B empty database; rolling snapshots 0; local sqlite files 1; sync outbox 0),
**saved state none** (old route, backup meta, logical counter and device id gone; URL `/`, heading
`Welcome to The Free Pedigree Project`), **update stamp reset** (prior-use sentinel gone; fresh
`initializeFreshEmptyShell` epoch 1). The exact sentence was visible once; 0 dialogs, 0
empty-workspace notice, 0 recovery-dialog words, 0 console/page errors. **Crash recovery can find
none of it:** with the sentinel, OPFS `/backups`, `/cold` and rolling snapshots all gone,
`detectReturningUserWipedStorage()` returns false and no recovery card appears. Only a backup
exported outside the browser can restore the herd. The sample sentinel also had `nonTestingCount: 0`
(sample-only records), but it is gone after the clear regardless.

**Real Chrome on Android is still open.** That clear was not reproduced on a phone; a person on the
Cricket Icon 5 should clear site data from Chrome while on Breeding, reload/reopen, record what
lands, whether the sentence shows once, whether any animals/photos/local backups remain, whether a
recovery dialog appears, and whether importing an exported `.ZIP`/`.JSON` restores the herd. Do not
claim a phone result until someone does that.

Screenshots (headless Chromium, not phone proof):
[`390x844-before-clear-breeding.png`](../state/first-run-holds-2026-12-15/390x844-before-clear-breeding.png),
[`390x844-after-clear-getting-started.png`](../state/first-run-holds-2026-12-15/390x844-after-clear-getting-started.png),
[`1280x900-before-clear-breeding.png`](../state/first-run-holds-2026-12-15/1280x900-before-clear-breeding.png),
[`1280x900-after-clear-getting-started.png`](../state/first-run-holds-2026-12-15/1280x900-after-clear-getting-started.png).
Full record: [`docs/agent/state/first-run-holds-2026-12-15.md`](../state/first-run-holds-2026-12-15.md).

### 2026-12-15 follow-up — the welcome-back door (commit `c49f0b36e`)

Kim asked at **13:28–13:30 CST on 2026-12-15**, straight after the clear test, for a way back for a
keeper whose records vanished that is not `start over`. The first Getting Started screen now has a
small, quiet, underlined `Been here before?` button in the header, below the intro and above the
clear notice and wizard card. A keeper who ignores it can set up exactly as before. Measured on the
keeper build in headless Chromium: at **390 × 844** the button box is `x 12`, `y 212.5`, `height 44`
(bottom `256.5`); at **1280 × 900** it is `x 251`, `y 168.5`, `height 44` (bottom `212.5`). Both are
above the fold.

Pressing it opens one calm step headed `Welcome back` with the honest line up front:

> If the browser cleared this site's data, the only copy left is a backup you saved outside the
> browser.

It asks `What happened?` and offers exactly three answers:

- `I cleared or reset my data by accident` opens `Your browser's backups`. It reads the backups this
  browser still holds (named OPFS vault files, non-empty rolling IndexedDB snapshots, OPFS
  cold-store bundles). With copies it says `This browser still holds these backups.` and lists them;
  with none it says `This browser has no backup to list.` and invents nothing. It offers
  `Open backup file`.
- `I have a backup file` opens `Load a backup file` with `Open the backup file you saved. It can be a
  .ZIP, .JSON or .SQLITE file.` and the existing `Open backup file` loader.
- `I moved to a new phone` opens `Move to a new phone`, says `A new phone can bring your records
  across with a backup file. Save the file on the new phone, then open it here.`, and offers the
  same loader.

Every view carries `I'm new — set me up`. Pressing it returns to the first Getting Started screen
with the wizard state untouched: nothing saved, wiped, imported or completed. Browser proof at both
widths typed `Copper Creek` in the name field, opened the door, returned by that exact way back, and
found `Copper Creek` still in the field with setup incomplete. The first answer showed
`This browser has no backup to list.` The file answer's `Open backup file` moved to
`/import-export/`, where the main area read
`Workspace ready. Choose a file or platform to import your records.` The phone answer and the
existing backup list are covered by render tests.

Cost: the panel ships inside the existing `GettingStartedScreen` route chunk, which grew from
**14,295 B to 21,382 B** (**+7,087 B**); the entry chunk is `assets/index-eugvFPx2.js` at
**380,037 B**, **891 B** under the unchanged **380,928 B (372 KiB)** ceiling; the panel adds 0 B of
entry code (it rides in the Getting Started route chunk). Chunk count stays **108**, static edges
measure **630**, boot stays **25 chunks / 1,212 KiB**, precache stays **128 entries / 4,370 KiB**.
The all-modules audit build is **137 chunks** (5,309 KiB against the 5,650 KiB derived ceiling,
340.6 KiB spare). No ceiling, budget, gate or deploy file changed;
`verify:bundle-budget` passes for both keeper and dev preview. Screenshots (headless Chromium, not phone
proof):
[`390x844-first-screen.png`](../state/welcome-back-2026-12-15/390x844-first-screen.png),
[`390x844-welcome-back.png`](../state/welcome-back-2026-12-15/390x844-welcome-back.png),
[`390x844-accident-no-backup.png`](../state/welcome-back-2026-12-15/390x844-accident-no-backup.png),
[`1280x900-first-screen.png`](../state/welcome-back-2026-12-15/1280x900-first-screen.png),
[`1280x900-welcome-back.png`](../state/welcome-back-2026-12-15/1280x900-welcome-back.png),
[`1280x900-accident-no-backup.png`](../state/welcome-back-2026-12-15/1280x900-accident-no-backup.png).
Full record: [`docs/agent/state/welcome-back-2026-12-15.md`](../state/welcome-back-2026-12-15.md).

### 2026-12-15 follow-up — accept each Getting Started card's default (commit `57622b115`)

Kim asked on **2026-12-15** that each Getting Started card offer a way to accept its default from
above the fold, preferably at the top right of the card, so a keeper who is happy with the defaults
does not have to read and scroll the whole list while optional choices stay visible below.

Before: at 390 × 844 the bottom `Continue` on `Choose your species` sat at **y 1232.5** and the
bottom `Finish setup` on `Choose how to start` sat at **y 844.28**, both below the 844 fold; at
1280 × 900 the Species `Continue` sat at **y 1161**, below the 900 fold. The Farm `Continue` was
above the fold at both widths (y 611 and y 539.5).

After: each card has a top-right 44 px control, measured at **y 402.5** at 390 × 844 and **y 347**
at 1280 × 900, before every optional input:

- `Name your farm` → `Use My Workspace`: sets the name to the default `My Workspace` (clears a typed
  name) and moves to Species; species and start mode stay as they were.
- `Choose your species` → `Use Rabbit`: resets to the default Rabbit only and moves to Records; farm
  name and start mode stay as they were.
- `Choose how to start` → `Use sample herd`: sets the sample-herd default and finishes setup; farm
  name and species stay as they were. When the sample cannot fit this device, the control reads
  `Use empty workspace`; while the sample count is pending it is disabled.

Every optional choice stays: the name field, all 11 species checkboxes, and all three start-mode
radios. Browser proof at both widths typed `Copper Creek`, pressed `Use My Workspace`, went Back and
found the name field empty; chose Goat only, pressed `Use Rabbit`, went Back and found Rabbit checked
and Goat unchecked; chose the empty mode, pressed `Use sample herd`, and landed on `/` with
`My Workspace — All Species` and `Workspace ready — sample herds loaded for Rabbit.` Render tests
were red first (6 failed / 14 passed) then green (20/20); tsc, build, `verify:chunks`,
`verify:bundle-budget`, `verify:gates`, `verify:audit-budget -- --build` and `audit:docs -- --check`
pass. On the final merged tree the entry chunk is **379,718 B** (`index-D1OLEa5Q.js`), 1,210 B under
the unchanged 380,928 B ceiling, 0 B added by this fix (it was 380,092 B on the branch base before
fresh main's own changes); the Getting Started route chunk grows from **21,382 B** on the branch base
to **22,171 B** on the final merged tree (our accept-default code adds 710 B; fresh main's
SETUP-HEADING-STACK-1 change accounts for the rest). No ceiling, budget, gate or deploy file
changed. The after layout keeps main's one page heading on step 1, with `Use My Workspace` beside the
step 1 explanation sentence rather than under a second `Name your farm` heading. Headless Chromium at
390 × 844 and 1280 × 900, **not phone proof**:
[`390x844-farm.png`](../state/getting-started-defaults-2026-12-15/390x844-farm.png),
[`390x844-species.png`](../state/getting-started-defaults-2026-12-15/390x844-species.png),
[`390x844-records.png`](../state/getting-started-defaults-2026-12-15/390x844-records.png),
[`1280x900-farm.png`](../state/getting-started-defaults-2026-12-15/1280x900-farm.png),
[`1280x900-species.png`](../state/getting-started-defaults-2026-12-15/1280x900-species.png),
[`1280x900-records.png`](../state/getting-started-defaults-2026-12-15/1280x900-records.png).
Full record: [`docs/agent/state/getting-started-defaults-2026-12-15.md`](../state/getting-started-defaults-2026-12-15.md).

### What each button does

- **Restore Latest OPFS Backup (N animals)** puts the saved vault copy back over the empty database. It is a real restore; we saw it work.
- **Restore Rolling Backup** and **Restore cold-store bundle** put back an IndexedDB copy or a bundle from the cold store. They only show when such a copy exists.
- **Upload Backup File** replaces the records with a `.JSON`, `.ZIP` or `.SQLITE` file the keeper saved elsewhere.
- **Start Over with an Empty Workspace** clears the marker and the main database and opens an empty workspace. Existing OPFS backups stay.
- **Reload Sample Data** clears the marker and the main database and loads the sample herds (3,440 sample animals in our run). Existing OPFS backups stay.

### Can this happen without the keeper doing anything wrong?

- **Normal browser "clear site data" / delete site data:** the browser clears the database, the backups and the little "prior use" marker together. The dialog does **not** appear. The app opens on the first-run **Getting Started** screen with 0 records. Before the 2026-12-15 fix it showed no message and Getting Started held only Home; the fix now holds every screen and shows one plain clear sentence on that first screen (above). Only a backup export kept outside the browser can recover the records.
- **Browser eviction on a phone (iOS 7-day rule, low storage):** WebKit deletes all of the site's storage together. On iOS, an installed Home Screen app escapes the 7-day rule but not storage-pressure eviction. If everything goes together, no dialog, silent first-run. If the main database goes while the marker survives, the dialog appears.
- **Phone restart:** no. Storage survives a restart.
- **Full disk:** no automatic wipe. The save fails and says the quota was reached; only scratch files in `/tmp` are cleared, then one retry. The old database image is kept.
- **Private window:** the app starts empty and keeps nothing after the window closes. No prior marker exists, so the dialog does not appear. It is not a way to keep a herd, but it does not delete one either.
- **Crash / damaged database:** a damaged database can open the same dialog with a different heading, **Local Database Corrupted — Choose a Recovery Option**. A normal crash is protected by save verification and the `.previous` database copy.

### If no backup survived

We deleted all browser storage except the marker and reloaded. The same dialog appeared, **with no count** and no restore button. It said no OPFS or rolling backup was found, and offered upload, empty start or sample data. That is the plain truth: the records are gone from the device and the keeper must upload an exported file or start over. The dialog does not say "your records are gone" in those words; it says the database appears empty and no backup was found.

### Should the tag care?

**The dialog does not block the tag.** It deletes nothing, and restore from a surviving vault backup worked. **The tag should know about two limits:**

1. A full browser storage clear loses every browser-held copy and opens a fresh **Getting Started** screen on Home; since 2026-12-15 that screen says once that records on this device are gone and shows on every route. The only copy that survives a full clear is an exported backup file the keeper keeps outside the browser.
   **What a keeper should do:** download a backup and keep it outside the browser. Open **Import / Export Hub → Backup** and press **Complete Archive (.ZIP)** or **Timestamped Full Backup (.JSON)**, then save the file in Files, Drive or another app. **Save to Vault** and **Save Snapshot to Vault Now** save only inside this browser, so they do not survive a full browser clear. If the Getting Started screen appears after a browser clear, open **Import / Export Hub** and import that backup file to bring the herd back. Installing the app to the Home Screen (**Install App**, or **Install on iOS**) also helps the phone keep its storage, but it is not a backup.
2. The automatic OPFS vault backup is monthly. In our test it ran right after the first rabbit was saved and held **1 animal** while the herd had **5**. The rolling IndexedDB copy kept up, but it lives in the same browser storage as the database. A restore from the monthly OPFS copy alone can therefore bring back fewer animals than the keeper had.
   **What a keeper should do:** do not rely on the automatic monthly copy alone. After a big change, press **Save to Vault** on the banner or open **Import / Export Hub → Backup** and press **Save Snapshot to Vault Now** to make a fresh copy in this browser. For a copy that also survives a full browser clear, press **Complete Archive (.ZIP)** or **Timestamped Full Backup (.JSON)** and keep that file outside the browser.

Screenshots: [`01-herd-of-5-before.png`](../../screenshots/storage-cleared-2026-12-14/01-herd-of-5-before.png),
[`02-dialog-opfs-backup-desktop.png`](../../screenshots/storage-cleared-2026-12-14/02-dialog-opfs-backup-desktop.png),
[`03-dialog-opfs-backup-phone.png`](../../screenshots/storage-cleared-2026-12-14/03-dialog-opfs-backup-phone.png),
[`04-restored-herd-5.png`](../../screenshots/storage-cleared-2026-12-14/04-restored-herd-5.png),
[`05-after-full-clear-no-dialog.png`](../../screenshots/storage-cleared-2026-12-14/05-after-full-clear-no-dialog.png),
[`06-dialog-sentinel-only-no-backup.png`](../../screenshots/storage-cleared-2026-12-14/06-dialog-sentinel-only-no-backup.png),
[`07-dialog-start-over-confirm.png`](../../screenshots/storage-cleared-2026-12-14/07-dialog-start-over-confirm.png),
[`08-dialog-corrupted-sqlite.png`](../../screenshots/storage-cleared-2026-12-14/08-dialog-corrupted-sqlite.png).

## PART 2 — FOR AI / DEVELOPERS

### 1. What can empty the app's storage

The web app keeps the live database in OPFS `/db/pedigree_master.sqlite` (with `.previous`) when OPFS is available, otherwise in IndexedDB `pedigree_local_db` → `sqlite_files` → `pedigree_master.sqlite`; OPFS `/backups`, `/cold`, `/tmp`, IndexedDB `pedigree_rolling_backups`, the JSON fallback mirror, and the localStorage prior-use marker sit beside it. Lane choice and one-time migration: `src/storage/databaseStore.ts:172-238`.

| Path | What it clears | Trigger | Code |
| --- | --- | --- | --- |
| Factory reset (Settings; also Storage Stress) | **Everything on the origin:** every IndexedDB database, every service worker, every cache, localStorage (including the marker), sessionStorage, every OPFS entry (`/db`, `/backups`, `/cold`, `/tmp`). | Keeper opens the panel, then types the exact phrase `ERASE EVERYTHING` and presses **Erase everything, permanently**. Shows "The app is reset." then reloads to first-run. | `src/components/FactoryResetPanel.tsx:88,124-130,220-245` → `src/app/ports/factoryWipe.ts:31` → `src/storage/factoryWipe.ts:282-355` |
| Wiped-storage dialog **Start Over** / **Reload Sample Data** | Primary database file(s) (`/db/pedigree_master.sqlite`, `.previous`, migration marker; or the IDB primary key), IDB fallback JSON mirror, prior-use marker, local sync/reminder metadata. **Keeps** OPFS `/backups` and `/cold`. Writes an empty or sample snapshot. | Keeper presses one of the two reset buttons and then its Confirm button. | `src/hooks/workspaceStore/useSyncActions.ts:606-645`; `src/storage/webSqliteAdapter.ts:1397-1422`; `src/storage/databaseStore.ts:366-390` |
| Diagnostics **Purge & Rebuild Local DB (Auto-Backup First)** | Same primary database clear + fallback JSON + caches + service workers. Downloads a timestamped ZIP first when quota allows. | Typed phrase `REBUILD DB`. | `src/components/diagnostics/DiagnosticsCacheRecoveryCard.tsx:164-215`; `src/hooks/workspaceStore/useDiagnosticsMaintenance.ts:303-365`; `src/storage/sqliteIdbPersistence.ts:257-296` |
| Diagnostics **Purge Stale Caches + Retain Backup** | Fallback JSON mirror (`pedigree_fallback_json`), all Cache Storage, service workers. **Keeps the primary database and rolling snapshots.** | Button press. | Same as above (`rebuildLocalDb: false`). |
| Development console **Wipe All Records** / **Factory Restore** | Records only, not a storage wipe. **Wipe All Records** replaces the snapshot with an empty one (species and settings kept); **Factory Restore** loads sample herds. A safety rolling + OPFS backup is taken first. | Safety Arm + typed `WIPE RECORDS` / `FACTORY RESET`. | `src/components/DevelopmentScreen.tsx:498-542`; `src/hooks/workspaceStore/useSpeciesDataActions.ts:399-494` |
| Admin **Storage Stress → Clear** | Only the rows the stress tool wrote; also deletes the duplicate JSON mirror. Not keeper records. Admin is hidden in a release build unless the dev-preview flag is on. | Button press. | `src/components/StorageStressPage.tsx:921`; `src/app/storageStressRun.ts:103-140`; `src/app/moduleHiderIds.ts:138-163` |
| Boot guard `?emergency_reset=true` or crash-loop (3 interrupted startups within 60 s) | Service workers and Cache Storage only. **Explicitly preserves IndexedDB/OPFS records.** | URL param, or 3 interrupted starts in 60 s. | `public/boot/guard.js:72-112,171-213,226-246` ("Your IndexedDB / SQLite herd records and animal photos were NOT deleted." line 198) |
| PWA update / stale shell / crash boundary | Build and precache caches and service workers only. `purgeStaleBrowserCaches` (crash boundary) also deletes the IDB **fallback JSON mirror**, not the primary image or rolling snapshots. | Update card, rebuild, route chunk failure. | `src/storage/pwaUpdateManager.ts:393-399,510-528`; `src/components/AdminBuildStamp.tsx:108-118`; `src/components/CrashErrorBoundary.tsx:371`; `src/storage/sqliteIdbPersistence.ts:257-296`; `src/sw.ts:177,353-395` |
| Version change | Nothing is deleted. IDB is opened at fixed version 1; a `VersionError` dumps the raw database to OPFS, then recovery runs. A newer SQLite schema opens with a notice; an older schema gets a pre-upgrade OPFS backup before migration; a failed migration dumps raw records to OPFS. The engine's `resetOnVersionError` option is not set by any app call site. | Schema or browser IDB version mismatch. | `src/storage/sqliteIdbPersistence.ts:52-100`; `src/storage/webSqliteAdapter.ts:557-580,641-690`; `src/engine/storage/browserStorageAdapters.ts:244-252` |
| Full disk / quota | Nothing is deleted by policy. On `QuotaExceededError` the IDB write purges OPFS `/tmp` and retries once; if it still fails the save is refused with "Browser storage quota reached (QuotaExceededError). Export a backup and clear older photos or install to Home Screen to elevate storage." A failed OPFS save restores the previous image; a truncated image falls back to `.previous`. | Browser quota refusal. | `src/storage/sqliteIdbPersistence.ts:136-166`; `src/storage/webSqliteAdapter.ts:167-169,843-870`; `src/storage/databaseStore.ts:242-265,330-360` |
| Startup fatal error (outside the dialog) | Nothing is deleted. The catch path recovers the newest rolling snapshot, else shows an empty shell with the recovery sentence. | `adapter.initialize` throws. | `src/hooks/workspaceStore/useStartupHydration.ts:215-290` |
| **Browser itself** | Full "clear site data", site data removal, iOS WebKit 7-day purge, storage-pressure eviction, or a private window clearing on close. | Outside the app. | Observed in the browser; iOS policy in `docs/agent/rules/OLD_DEVICE_AND_BROWSER_FLOOR.md` §4 and `docs/agent/rules/IOS_STORAGE_ROUTING.md`. |

### 2. Exactly what the dialog says and when it appears

**Mount.** `src/components/ShellModals.tsx:152-186` renders `WipedStorageRecoveryModal` over everything when `store.wipedRecoveryContext?.detected` is true. It is a blocking overlay (`fixed inset-0 z-50`), `closeOnEscape: false` and `onClose: () => {}` (`src/components/WipedStorageRecoveryModal.tsx:85-89, 227-234`), so there is no X, backdrop close or Escape.

**Heading** (`WipedStorageRecoveryModal.tsx:245-248`):

- Marker-only (stale marker, no backup): `Could Not Find Your Herd` (2026-12-15 follow-up).
- Normal (recoverable backup or snapshot exists): `Browser Storage Cleared — Restore Your Herd?`.
- Corruption: `Local Database Corrupted — Choose a Recovery Option`, selected by `isCorruptedSqlite = context.reason === 'corrupted_sqlite' || Boolean(context.corruptionError)`.

**Body** (`WipedStorageRecoveryModal.tsx`):

- Marker-only: `No herd records or backup were found in this browser. Upload an exported backup file, or choose how to start below.` No prior-use claim, no workspace name from the marker and no count.
- Normal: `The primary local database appears empty, but evidence of prior use was detected for {priorWorkspaceName}{priorAnimalCount > 0 ? ' (${priorAnimalCount} prior records)' : ''}. Sample herds were paused so nothing is overwritten.` (count is rendered only when `priorAnimalCount > 0`).
- Corrupted: `The primary local SQLite database failed integrity checks{context.corruptionError ? ' (${context.corruptionError})' : ''}. Automatic starter seeding was paused so your stored backups or recovery options are not silently overwritten.` (lines 250-256).

`priorWorkspaceName = context.sentinel?.workspaceName || latest?.workspaceName || 'Your Workspace'` (lines 99-100). `priorAnimalCount = latest?.animalCount ?? nonEmptyRollingBackups[0]?.animalCount ?? 0` (line 106) — the prior-use marker never supplies the number (the 2026-12-14 stale-count fix).

**Evidence panel** (`WipedStorageRecoveryModal.tsx:270-304`):

- OPFS latest exists: `Latest OPFS Vault Backup Available` (line 274), then `{kind} · {date} · {animalCount} animals · {photoCount} photos · {size}` (lines 280-283).
- Else non-empty rolling exists: `{N} Rolling IndexedDB Snapshot{s} Found` (lines 290-291), then `Latest: {date} · {animalCount} animals · {photoCount} photos` (lines 294-297).
- Else cold bundles exist: `Found {context.opfsColdCount} cold-store bundle(s) in OPFS, or upload an exported backup file below.` (lines 299-300).
- Else: `No OPFS /backups or rolling IndexedDB snapshot was found in this browser origin. Upload an exported .JSON, .ZIP, or .SQLITE backup file below, or explicitly choose Start Fresh.` (line 301).

**When it appears** (`src/storage/opfsStorage.ts:568-670`, `src/storage/webSqliteAdapter.ts:480-493,597-640,698-730`, `src/hooks/workspaceStore/useStartupHydration.ts:215-243,505`):

The adapter calls `tryDetectWipedStorage()` when the primary SQLite image is missing, reads as 0 rows/species, or fails to load, and no fallback/rolling recovery (`findRecoveredBackupSnapshot`, lines 346-419) was available. Detection runs `detectReturningUserWipedStorage()`:

- If localStorage has no marker, or the marker's `nonTestingCount <= 0` (sample-only records), it returns `detected: false` (lines 575-583). A fresh install therefore gets no prompt.
- With a real marker (`nonTestingCount > 0`), it returns `detected: true` with reason `opfs_backups` (line 607), `opfs_cold_store` (line 618), `rolling_backups` (line 629) or `sentinel` (line 643) — the last when only the marker survived.
- `corrupted_sqlite` is set when primary bytes existed, failed the header check or load, no recovery source was found, and `allowSeedFresh` is false (`webSqliteAdapter.ts:711-724`). If a marker/backup was also found, `corruptionError` is still attached (`lines 700-706`) and the corruption heading wins (`isCorruptedSqlite`).

The marker is `pedigree.priorUseSentinel.v1` (scoped by base path; `opfsStorage.ts:184`), written by `markPriorUseSentinelFromSnapshot` (`opfsStorage.ts:537-565`, called at `webSqliteAdapter.ts:855` and `useStartupHydration.ts:237`). It records `workspaceName`, `animalCount`, `nonTestingCount` (non-sample animal count) and `lastSeenIso`. On a detected wipe the startup path skips the sentinel rewrite and sweeps (`useStartupHydration.ts:236-241`).

The dialog does not change records while it is shown. The background app has loaded the empty shell or is still behind the first-run wizard; it pauses sample seeding (`tryDetectWipedStorage` returns `buildEmptyShellSnapshot()`).

**Buttons and what each does** (`src/components/WipedStorageRecoveryModal.tsx`):

| Button (exact text) | Line | What it does to records |
| --- | --- | --- |
| `Restore Latest OPFS Backup ({latest.animalCount} animals)` / busy `Restoring OPFS Backup...` | 322-335 | Only shown when `latest` exists. Calls `onRestoreLatestOpfs` → `restoreLatestOpfsOnWipedRecovery` (`useSyncActions.ts:591-604`) → `restoreOpfsVaultBackupUnqueued` (`useOpfsVaultActions.ts:157-212`) → `runDestructiveRestore` (`restoreOrchestrator.ts:110-190`). Loads the OPFS vault backup, **replaces** the live workspace with it, verifies row counts and checksum against what was committed, clears the recovery context, reloads. Keeps the backup file. No safety backup is taken because `wipedRecoveryDetected` is true (`restoreOrchestrator.ts:129-134`). Failure text: `The latest vault backup could not be restored. Nothing was changed. Try it again, or pick another backup.` (line 117). Notice: `This restores a vault this build wrote. A backup from an earlier build is not imported by design — restore its JSON or ZIP export below, or pick a snapshot.` (lines 337-341). |
| `Restore Rolling Backup ({date} · {rb.animalCount} animals)` | 344-361 | Up to 3 non-empty rolling snapshots. `restoreRollingBackupByKey` → `useRollingBackupActions.ts:56-96` → same destructive-restore orchestrator; replaces the live workspace and verifies it. Success toast `Restored rolling snapshot (N animals).` Failure text at line 134. |
| `Restore cold-store bundle ({species} · {bundle.animalCount} animals)` | 363-380 | Only when there is no `latest` OPFS backup. `restoreColdStoreBundle` (`useSyncActions.ts:503-555`) merges the bundle into the current snapshot, deletes the cold bundle after a clean restore unless there were conflicts, clears the recovery context, reloads. Failure text at line 151. |
| `Upload Backup File (.JSON / .ZIP / .SQLITE)` | 382-403 | Opens a hidden file input (`,.json,.zip,.sqlite,.db,.sqlite3`). Checks size limits; `.json` → `onImportJsonReplace` (replace mode), `.zip` → `onImportArchiveReplace` (replace mode), `.sqlite/.db/.sqlite3` → `onImportSqlite`. Import replaces the workspace and clears the recovery context (`backupImportController.ts:152`; `useBackupFileTransfers.ts:177`; `useSyncActions.ts:533`). Unknown extension: `Please choose a .JSON, .ZIP, or .SQLITE backup file.` (line 193). Unreadable file: `describeUnreadableBackup` sentence (line 198). |
| `Start Over with an Empty Workspace` → confirm `Confirm Start Over Empty` | 437-446, 404-433 | Opens the confirm panel with `This clears the corrupted/prior-use flag and starts again with an empty workspace: the preset species stay, no records are added. Any existing OPFS backups/cold stay untouched.` (line 410). Confirm → `runWipedRecoveryReset('empty')` (`useSyncActions.ts:606-645`): `clearPriorUseSentinel()`, `rebuildCleanDatabase({ initialSeed: 'empty' })` (clears primary `/db` file(s) + IDB fallback JSON, writes an empty workspace), clears sync/reminder state, closes the dialog, toasts `Started over with an empty workspace — your preset species are ready.` `Cancel` (line 432) only closes the confirm panel. Failure text lines 221-224: `The workspace could not be rebuilt. Nothing was changed. Try again.` |
| `Reload Sample Data` → confirm `Confirm Reload Sample Data` | 447-456, 404-433 | Same reset with `initialSeed: 'sample'`. Confirm text: `This clears the corrupted/prior-use flag and reloads the sample starter herds. Any existing OPFS backups/cold stay untouched until overwritten.` (line 409). Writes the sample starter herds and toasts `Reloaded the sample herds (N sample animals).` Failure text lines 220-223: `The sample herds could not be reloaded. Nothing was changed. Try again.` |

Busy note during every restore/import: `Restoring this device’s backup. This can take a few seconds on a phone — keep this screen open.` (`WipedStorageRecoveryModal.tsx:41-42`). Shared refusal sentence: `Nothing was changed. Try it again, or pick another backup.` (line 45).

### 3. Can a keeper reach it without doing anything wrong?

Answered from code plus the browser run below:

- **Normal browser cleanup / "clear site data":** full site-data clear removes the marker together with the database and backups, so `detectReturningUserWipedStorage` returns `detected: false` (no marker) and the app opens first-run. **Cannot produce the dialog; can lose the herd silently.** Observed: no dialog, `Welcome to The Free Pedigree Project`, Getting Started step 1 of 3, 0 records. Chrome DevTools' selective clear (clear IndexedDB/OPFS but keep local storage) does reach the dialog; a keeper would normally have to uncheck "Local and session storage" or use a tool.
- **Phone restart:** no storage clear path; nothing in boot touches records. The boot guard only touches service workers and caches (`public/boot/guard.js`).
- **Running out of disk:** no wipe path. Quota handling purges only OPFS `/tmp`, retries once, then refuses the save with the quota sentence; the previous database image is restored on a failed write (`databaseStore.ts:267-360`) and `.previous` is read if the primary image is cut short (`databaseStore.ts:242-265`).
- **Private window:** if IndexedDB is unavailable, the adapter runs in ephemeral mode (`webSqliteAdapter.ts:501-521`) and skips wiped detection (`tryDetectWipedStorage` returns null when `ephemeralMode`, line 481). If a private window keeps storage until close, closing it removes everything including the marker. In both cases: no dialog, no durable data; the next normal window is a clean first-run.
- **iOS Safari/WebKit:** ITP deletes all script-writable storage (IndexedDB, localStorage, Cache Storage, service workers) after 7 days of browser use without a visit; a Home Screen app is exempt from the 7-day rule but storage pressure/full disk still evicts, and deleting the icon deletes the data (`docs/agent/rules/OLD_DEVICE_AND_BROWSER_FLOOR.md` §4; `docs/agent/rules/IOS_STORAGE_ROUTING.md`). If all stores go together: no dialog, silent first-run. If the database goes and the marker survives: dialog, with whatever backup survived in the same storage — normally none after a full eviction.
- **Corruption / crash:** a damaged SQLite file with a prior marker and no recoverable rolling/fallback copy opens the same modal with the `Local Database Corrupted — Choose a Recovery Option` heading; without a marker it still opens when `primarySqliteCorruptedError` is set (`webSqliteAdapter.ts:711-724`). A normal crash is covered by verified writes and the `.previous` image.

### 4. Browser proof: build, herd, empty, restore

**Environment.** Worktree `/workspace/chats/6af4f898310872bb4f864c07`, branch `finding-storage-cleared` at base `7e8735e6a`. `npm ci` (lockfile, no upgrades), `npm run build` (`vite build`, exit 0, `dist/` entry `assets/index-U9Bvr5wu.js`, base `/`, OPFS lane `/db` active). Served `dist/` with `python3 -m http.server 3007 --directory dist --bind 0.0.0.0` and opened the Cloud browser at the chat's preview hostname (`Chrome 158`, desktop window 1280x960; phone screenshot set to 390x844). The `static.cloudflareinsights.com` console error belongs to the preview tunnel (`FREEBUFF.md` §4.1).

**Herd created through the UI.** Onboarded workspace `Willow Warrening`, Rabbit, "Add your first animal", then added five rabbits through **Add Rabbit**: `Flint` (`NZR-501`, Buck), `Juniper` (`NZR-502`, Doe), `Clover` (`NZR-503`, Doe), `Kit 1` (`NZR-504`, Doe), `Kit 2` (`NZR-505`, Buck). After the herd existed, storage held:

- OPFS `db/pedigree_master.sqlite` (323,584 B)
- IDB `pedigree_local_db`: `pedigree_fallback_json`, `pedigree_write_epoch`
- IDB `pedigree_rolling_backups`: `rolling-1797294735985`
- localStorage `pedigree.priorUseSentinel.v1` = `{"workspaceName":"Willow Warrening","animalCount":5,"nonTestingCount":5,...}`
- OPFS automatic monthly backup `monthly-2026-12-202612150032160-53a104.vault.zip` with **`animalCount: 1`** — the idle monthly backup ran right after the first rabbit was saved and does not run again for 30 days (`useIdleMaintenance.ts:106-118`; `opfsStorage.ts:shouldCreateMonthlyOpfsBackup`). The rolling IDB snapshot had 5.

We then pressed **Save to Vault** (`saveManualOpfsVaultBackupAction`, `useOpfsVaultActions.ts:108-150`): OPFS `backups/manual-vault-202612150035038-a85bdf.vault.zip`, 5 animals, 0 photos, 2.2 KB. Screenshot `01-herd-of-5-before.png`.

**Recoverable clear — the dialog and the restore.** On the same origin we navigated to `/404.html` (static page, no app code) and, inside the page, deleted all four IndexedDB databases (`pedigree_diagnostics_v1`, `pedigree_local_db`, `pedigree_rolling_backups`, `pedigree_sync_v1`) and removed OPFS `/db` recursively. We kept OPFS `/backups` and `localStorage` (the marker) — the shape where the main database is gone but the vault backup and marker survive. Reloaded `/`:

- Dialog text exactly: `Browser Storage Cleared — Restore Your Herd?` / `The primary local database appears empty, but evidence of prior use was detected for Willow Warrening (5 prior records). Sample herds were paused so nothing is overwritten.` / `Latest OPFS Vault Backup Available` / `Manual Vault Save · 12/14/2026, 7:35:03 PM · 5 animals · 0 photos · 2.2 KB` / button `Restore Latest OPFS Backup (5 animals)` plus upload, start-over and sample buttons. Screenshots `02-dialog-opfs-backup-desktop.png` and `03-dialog-opfs-backup-phone.png`. The background was the Getting Started wizard (first-run), because the settings row had gone with the database.
- Pressed `Restore Latest OPFS Backup (5 animals)`. The dialog closed; toast: `Restored 5 animals & 0 photos from OPFS Vault.` OPFS `db/pedigree_master.sqlite` was recreated (315,392 B); `/backups` files stayed. The Herd screen showed `Active (5)`, `Bucks (2)`, `Does (3)` and the five rows `Clover NZR-503`, `Flint NZR-501`, `Juniper NZR-502`, `Kit 1 NZR-504`, `Kit 2 NZR-505` — all five came back with the same names, ear tags and sexes. Screenshot `04-restored-herd-5.png`.

**Full browser clear — no dialog, silent first-run.** From the restored state, on `/404.html`, we deleted all IndexedDB databases, removed every OPFS entry, called `localStorage.clear()` and `sessionStorage.clear()`, deleted all Cache Storage (1) and unregistered the service worker (1). Reloaded `/`:

- No `[role="dialog"]`; no text `Browser Storage Cleared`; page title `Welcome to The Free Pedigree Project`; Getting Started step 1 of 3; 0 records. Screenshot `05-after-full-clear-no-dialog.png`. No local copy of the herd remains; only a backup file exported outside the browser could restore it.

**Marker-only, no backup — not recoverable.** On `/404.html`, we deleted all IndexedDB databases and all OPFS entries (so `/backups` and `/cold` were gone too) and set `localStorage['pedigree.priorUseSentinel.v1']` to the same marker shape the app writes (`animalCount: 5`, `nonTestingCount: 5`, `workspaceName: 'Willow Warrening'`, `lastSeenIso: '2026-12-15T00:35:03.880Z'`). Reloaded `/`:

- Dialog text (2026-12-15 build): `Could Not Find Your Herd` / `No herd records or backup were found in this browser. Upload an exported backup file, or choose how to start below.` / `No OPFS /backups or rolling IndexedDB snapshot was found in this browser origin. Upload an exported .JSON, .ZIP, or .SQLITE backup file below, or explicitly choose Start Fresh.` Buttons: `Upload Backup File (.JSON / .ZIP / .SQLITE)`, `Start Over with an Empty Workspace`, `Reload Sample Data`. No heading `Browser Storage Cleared`, no `prior use` claim and no count. Screenshots `docs/screenshots/wiped-prompt-stale-marker-before.png` and `docs/screenshots/wiped-prompt-stale-marker-after.png`; earlier screenshot `06-dialog-sentinel-only-no-backup.png` holds the pre-follow-up wording.
- Pressed `Start Over with an Empty Workspace`. Confirm text: `This clears the corrupted/prior-use flag and starts again with an empty workspace: the preset species stay, no records are added. Any existing OPFS backups/cold stay untouched.` Screenshot `07-dialog-start-over-confirm.png`. Pressed `Confirm Start Over Empty`: dialog closed, marker was `null`, Getting Started wizard shown, no `Browser Storage Cleared` text.

**Corrupted database.** Wrote 34 bytes (`this is not a sqlite database file`) into OPFS `db/pedigree_master.sqlite`, removed `db/pedigree_master.sqlite.previous`, reloaded. The first reload hit the boot guard's crash-loop card (`Crash-Loop Protection Activated`; it unregistered the worker, deleted caches and said records were intact) because the `/404.html` stops had left a pending-boot marker; clearing the three sessionStorage boot keys and reloading reached the app. Dialog text: `Local Database Corrupted — Choose a Recovery Option` / `The primary local SQLite database failed integrity checks (File "pedigree_master.sqlite" is too small (34 bytes) to be a valid SQLite database.). Automatic starter seeding was paused so your stored backups or recovery options are not silently overwritten.` / no-backup sentence as above. Screenshot `08-dialog-corrupted-sqlite.png`. Pressed `Reload Sample Data` → `Confirm Reload Sample Data`: dialog closed, toast `Reloaded the sample herds (3440 sample animals).`

**What was reproduced from the dev-session sighting.** The exact dialog `Browser Storage Cleared — Restore Your Herd?` with `(5 prior records)` appears only after the primary database is emptied while the marker and a 5-animal backup survive. No ordinary reload in the code clears the database, so the dev-session sighting points at the sandbox/browser clearing storage (or a pre-2026-12-14 build, when the marker itself supplied the count — the current line 106 reads the count only from a backup). The restore path behind that dialog is real and worked in the browser.

### 5. Welcome-back door (2026-12-15 follow-up, commit `c49f0b36e`)

- **Trigger:** `GettingStartedScreen.tsx` renders the quiet `Been here before?` button in its header
  between the intro and `FIRST_RUN_CLEAR_NOTICE`; `src/App.tsx` was not edited. `welcomeBackOpen`
  replaces the wizard card with `WelcomeBackPanel` and returns focus to the trigger on close.
- **Panel:** `src/components/WelcomeBackPanel.tsx` gets its backup summary from the new `@app` port
  `src/app/ports/welcomeBackBackups.ts`, which reads the OPFS vault and cold-store index JSON files
  directly and calls `listRollingSnapshotBackups()` through `app/ports/storageProtection`. It never
  imports a storage singleton, catches every read to an empty list, and falls back to naming the
  `.vault.zip` / `.cold.zip` files when an index is missing. `onOpenBackupLoader` is
  `finish('import')`, which calls `onComplete({mode:'import'})` and `onOpenImport()` for the existing
  `/import-export/` loader.
- **Way back:** `WayBack` calls `setView('question')` and `onBackToSetup()`. No store action, reset or
  completion runs; `gettingStarted.render.test.tsx` proves typed input survives and `onComplete` is
  not called.
- **Room:** the panel is a static import of the already lazy `GettingStartedScreen` route chunk, so
  it adds 0 B to the entry chunk itself and keeps the all-modules audit build at 137 chunks under
  its ceiling. Entry is
  `index-eugvFPx2.js` at 380,037 B, 891 B under 380,928 B; Getting Started chunk 14,295 → 21,382 B;
  108 chunks, 630 edges, boot 25 / 1,212 KiB unchanged.
- **Tests:** red-first 3 failed / 11 passed across the two focused files; final focused run 20/20,
  wider focused run 70/70 across 5 files; tsc, build, `verify:chunks`, `verify:audit-budget --build`,
  `verify:gates` and `audit:docs -- --check` pass.

### 6. Bounds kept (earlier finding)

No app code, test, config, budget, ceiling, gate or deploy file changed. Nothing was written to `docs/agent/team/wire/` or `docs/agent/team/ask/`. The change is this page, two index rows, and eight screenshots under `docs/screenshots/storage-cleared-2026-12-14/`. Not landed.
