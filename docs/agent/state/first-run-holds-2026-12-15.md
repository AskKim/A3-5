SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — first run holds every screen

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**Author:** Casey. **Branch:** `fix/first-run-holds-everywhere-2026-12-15`, cut from fresh
`origin/main` `ee4666dc1`. **Code commit:** `f7fe64a24`. **Status:** branch work and proof done;
landing is recorded on `docs/agent/team/LANDED.md` by the merge train. No ceiling, budget, gate or
deploy file changed.

### What Kim saw

On 2026-12-15 at 13:23–13:26 CST, Kim cleared the site data from Chrome on Android's address bar
while sitting on the Breeding tab. The clear removed the animals and set the first-run state, but
Getting Started blocked only Home. On Breeding (and any other route) the keeper could keep using an
empty workspace and see `This workspace is empty`, with no word that the records had just been
cleared. Kim's report came from a **Cricket Icon 5** screenshot; the screenshots below are headless
Chromium at 390 × 844 and 1280 × 900 and are **not phone proof**.

### The gate rule and where it lives

- `shouldShowFirstRunWizard(_route, needsGettingStarted)` in
  `src/hooks/workspaceStore/workspaceRoutes.ts` now returns `needsGettingStarted` for **every** route.
  It is the one rule the shell already calls; no screen has its own first-run check.
- `firstRunLandingRoute(route, needsGettingStarted)` in the same file returns `home` while setup is
  unfinished and otherwise returns the requested route.
- `resolveStartupLanding` in `src/hooks/workspaceStore/useStartupHydration.ts` applies that rule on
  boot, so a reload straight onto `/breeding/`, `/herd/` or `/pedigree/` lands on `/` with Getting
  Started instead of mounting that screen.
- `src/App.tsx` is boot-locked and was not edited, so no boot relock was needed.

### The sentence the keeper sees after a clear

Exported as `FIRST_RUN_CLEAR_NOTICE` from `src/components/GettingStartedScreen.tsx` and shown once in
a sage-tinted paragraph on the Getting Started header (the first screen a keeper lands on):

> If the browser cleared this site's data, your records on this device are gone, and you can load
> them back only from a backup you exported and saved outside this browser.

It starts with **If** so a fresh installer is not told their records were wiped, and it says only an
exported backup kept outside the browser can bring records back. It does not claim a backup exists
and does not promise recovery the app cannot do.

### Proof — what survives a browser clear

Method: keeper build from this branch (`assets/index-Drz0C5B3.js`, base `/`) served locally and opened
in headless Chromium (Playwright) at 390 × 844 and 1280 × 900, one fresh browser context per width.
The keeper selected the default Rabbit sample: **293 animals, 1 photo, 327 sample records**
(`SAMPLE · 327`). In **Import / Export Hub → Backup**, pressing **Save Snapshot Now** produced
`Saved backup snapshot (293 animals, 1 photo · 15.3 KB).`, `Local Backups (4)`, and
`1 saved locally · 3 rolling`. The keeper then opened **Breeding** (`/breeding/`) and cleared the
whole origin with Chromium's browser-level clear,
`Storage.clearDataForOrigin({origin, storageTypes:'all'})` through the DevTools Protocol. This is
the engine's whole-origin clear, not the Android Chrome address-bar UI, and not the app's nuclear
clear. After the clear the controlled tab auto-booted a fresh empty workspace once (the worker was
removed); an explicit reload then booted fresh again. The after figures below are from that explicit
reload.

| What | Before clear (both widths) | After clear (both widths) |
| --- | --- | --- |
| Animals / records | 293 animals, 327 sample records (`SAMPLE · 327`), header sentinel `{workspaceName:"Clear Proof",animalCount:293,nonTestingCount:0}` | **None.** Boot log reset to `boot-1` and `boot-2`, both `workspaceEmpty:true,rowCount:0`; no sentinel; no `This workspace is empty` notice |
| Photos | 1 sample photo, recorded as `1 photo` in the backup card | **None.** The sample photo was in the database and vault only; OPFS held only a fresh empty database |
| In-browser backups | OPFS `db/pedigree_master.sqlite` 520,192 B; `backups/manual-vault-*.vault.zip` 15,716 B (390) / 15,721 B (1280); `backups/vault-index.json` 571 B; IndexedDB `pedigree_rolling_backups.snapshots` 3; `pedigree_local_db.sqlite_files` 2; `pedigree_sync_v1.sync_outbox` 2 | **None.** OPFS held only `db/pedigree_master.sqlite` 323,584 B and no `backups`, `cold` or `tmp`; IndexedDB `snapshots` 0, `sqlite_files` 1, `sync_outbox` 0; fresh diagnostics had 6 logs; `pedigree-share-inbox` cache gone |
| Saved state | localStorage `pedigree:lastRoute` = `breeding`; `pedigree.lastBackupMeta.v1` = manual-vault zip; `pedigree_logical_counter_v1` = `2`; device id `dev-d7cee7fc` (390) / `dev-71500d7b` (1280); boot log had a row count of 297 | **None of the old state.** URL `/`, heading `Welcome to The Free Pedigree Project`; old route, backup meta and logical counter absent; device id new (`dev-cb5e329c` 390 / `dev-d3ce3fec` 1280); boot log reset; 0 dialogs; 0 recovery-dialog words; exact sentence visible once |
| Update / last-used stamp | Prior-use sentinel `lastSeenIso` `2026-12-15T19:42:03.136Z` (390) / `19:42:17.101Z` (1280); `pedigree.dbWriteEpoch.v1` epoch 3 `committedAtIso` `19:42:03.047Z` (390) / `19:42:14.969Z` (1280) | **Reset.** Sentinel absent; fresh `dbWriteEpoch` epoch 1, reason `initializeFreshEmptyShell`, `committedAtIso` `19:42:07.085Z` (390) / `19:42:19.039Z` (1280); fresh cache `workbox-precache-v2-<origin>` and service worker re-registered for the same build `index-Drz0C5B3.js` |

**Which of these can the app's own crash recovery still find?** **None.** After the clear there is
no prior-use marker, no OPFS `/backups`, no `/cold`, no rolling IndexedDB snapshot and no previous
database copy. `detectReturningUserWipedStorage()` returns `false` because the marker is gone; the
recovery card (`Browser Storage Cleared`, `Could Not Find Your Herd` or `Local Database Corrupted`)
never appeared and none of its words were on screen. The app's crash recovery helps when the main
database is missing or damaged **while** a marker or backup survives; a full browser clear removes all
of those together. The sample workspace's sentinel also had `nonTestingCount: 0` because sample
records are testing records, but that does not change this result: after a clear the sentinel itself
is gone. Only a backup exported outside the browser can bring the records back.

Console errors: 0; page errors: 0; dialogs after clear: 0; empty-workspace notice after clear: 0;
recovery-dialog words after clear: 0; exact clear sentence visible: true at both widths.

Screenshots under `docs/agent/state/first-run-holds-2026-12-15/`:

- [`390x844-before-clear-breeding.png`](./first-run-holds-2026-12-15/390x844-before-clear-breeding.png)
  — Breeding usable with the sample herd before the clear.
- [`390x844-after-clear-getting-started.png`](./first-run-holds-2026-12-15/390x844-after-clear-getting-started.png)
  — Home with Getting Started step 1 and the one clear sentence.
- [`1280x900-before-clear-breeding.png`](./first-run-holds-2026-12-15/1280x900-before-clear-breeding.png)
  — the same before state at desktop width.
- [`1280x900-after-clear-getting-started.png`](./first-run-holds-2026-12-15/1280x900-after-clear-getting-started.png)
  — the same after state at desktop width.

### Open question — real Chrome on Android

A real Chrome-on-Android site-data clear was **not reproduced** in the cloud browser, so no phone
result is claimed. A person on the **Cricket Icon 5** should:

1. Open the app in Chrome on Android, load a workspace with real animals and photos, open **Breeding**
   (so the saved route is Breeding), and optionally export a `.ZIP` backup and keep it in Files.
2. Tap the address-bar site controls (lock/tune icon) → **Site settings** → **Delete data** /
   **Clear site data**, or Chrome **Settings → Site settings → All sites → this site → Delete data**.
   Stay on or return to the Breeding tab.
3. Reload or reopen the tab and record what appears: URL, whether the app lands on Home and shows
   Getting Started, whether the clear sentence is readable and shown once, whether any animals or
   photos remain, whether any local backup is still listed under **Import / Export Hub → Backup**,
   and whether any recovery dialog appears after closing and reopening Chrome.
4. Try importing the exported `.ZIP`/`.JSON` from **Import / Export Hub** and record whether all
   animals and photos come back.

### Tests and checks

- Red-first run on the edited tree before the fix: **5 files failed; 14 failed / 50 passed (64)**.
  Failures included `/breeding/` opening Breeding, deep links opening their own screens, `/breeding/`
  staying `breeding` on mount, and the clear sentence missing.
- After the fix, focused Vitest run: **5 files passed; 64 tests passed**:
  - `src/hooks/__tests__/startupHydration.test.ts` (10)
  - `src/hooks/__tests__/firstRunWizard.test.ts` (3)
  - `src/components/__tests__/gettingStarted.render.test.tsx` (11)
  - `src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx` (19)
  - `src/components/__tests__/firstRunDeepLinks.render.test.tsx` (21)
  - Also updated `src/hooks/__tests__/startupHydrationRemainder.test.ts` for the setup-complete
    fixture; that file was not in the focused run.
- `npx tsc --noEmit`: exit 0.
- `npm run build`: exit 0.
- `npm run verify:chunks`: PASS on the merged tree — 108 chunks, 628 static edges, 0 cycles;
  largest code chunk 371 KiB (`index-93J77s75.js`), precache 128 entries / 4,347 KiB, boot 25
  chunks / 1,209 KiB. Before merging `origin/main`, the branch build was 109 chunks / 628 edges
  with entry `index-Drz0C5B3.js` at 378,227 B.
- `npm run verify:gates`, `npm run audit:docs -- --check`, `npm run verify:wire`,
  `npm run verify:wire-index`: run before landing (see landing record for results).

### Entry-chunk room

Keeper build, base `/`: before merging fresh `origin/main`, `dist/assets/index-Drz0C5B3.js` was
**378,227 B = 369.36 KiB**, with **2,701 B room** under the unchanged **380,928 B (372 KiB)**
ceiling. After merging `origin/main` `efaa6fed6`, the keeper entry is
`dist/assets/index-93J77s75.js` at **379,360 B = 370.47 KiB**, with **1,568 B room** under the same
ceiling; `verify:chunks` reports 108 chunks, 628 static edges, 0 cycles, largest code chunk 371 KiB,
precache 128 entries / 4,347 KiB, boot 25 chunks / 1,209 KiB. No ceiling was raised and no budget
file was changed.

### What waits, and next exact step

- **Phone check OPEN:** the Cricket Icon 5 steps above have not been run; do not report them as
  passed.
- **Import receipt follow-up OPEN:** not taken in this job, as instructed.
- **Pages deploy:** currently red on unrelated screen tests (another chat owns it); a new build will
  not reach the preview until that is fixed. No deploy file was touched.
- Next exact step: the merge train lands `fix/first-run-holds-everywhere-2026-12-15`; record the
  landed merge on `docs/agent/team/LANDED.md`.

### Files touched

- `src/hooks/workspaceStore/workspaceRoutes.ts`
- `src/hooks/workspaceStore/useStartupHydration.ts`
- `src/components/GettingStartedScreen.tsx`
- `src/hooks/__tests__/firstRunWizard.test.ts`
- `src/components/__tests__/firstRunDeepLinks.render.test.tsx`
- `src/components/__tests__/gettingStarted.render.test.tsx`
- `src/hooks/__tests__/startupHydration.test.ts`
- `src/hooks/__tests__/startupHydrationRemainder.test.ts`
- `src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx`
- `docs/agent/state/first-run-holds-2026-12-15.md` (this page)
- `docs/agent/state/first-run-holds-2026-12-15/*.png` (4 screenshots)
- `docs/agent/findings/STORAGE_CLEARED_DIALOG.md`
- `docs/README.md`, `docs/agent/README.md`
- `docs/agent/team/wire/casey.md`, `docs/agent/team/wire/INDEX.md`
- `KNOWLEDGE_BASE.md` (written by the commit hook / knowledge writer as needed)

## PART 2 — FOR AI / DEVELOPERS

- **One rule:** `shouldShowFirstRunWizard` in `workspaceRoutes.ts` ignores route and returns
  `needsGettingStarted`; `firstRunLandingRoute` forces `FIRST_RUN_WIZARD_ROUTE` (`home`);
  `resolveStartupLanding` wraps the previous landing logic (`resolveRequestedLanding`) so boot and
  render use the same predicate on `evaluateSetupState(initial).needsGettingStarted`.
- **Test shape:** `firstRunDeepLinks.render.test.tsx` reloads `/breeding/` with an empty uncleared
  first-run workspace and asserts `route-stub` is `Getting Started` with no Breeding heading and no
  empty-workspace heading; `sqliteRestoreAndBootRouting.test.tsx` mounts the real store at
  `/breeding/` with `makeEmptySnapshot()` and asserts `route === 'home'`, setup incomplete, pathname
  `/`. Deep-link fixtures that should honour routes now set `setupCompletedAt`.
- **Notice:** `FIRST_RUN_CLEAR_NOTICE` in `GettingStartedScreen.tsx`, rendered once with
  `data-first-run-clear-notice` in the Getting Started header. Its exact string is asserted in
  `gettingStarted.render.test.tsx`.
- **Proof harness:** `/tmp/proof-first-run.mts` (scratch, not committed) used Playwright/Chromium and
  CDP `Storage.clearDataForOrigin({origin, storageTypes:'all'})`; results in
  `/tmp/firstrun-proof-result.json` (scratch). Screenshots committed under
  `docs/agent/state/first-run-holds-2026-12-15/`.
- **No boot relock:** `src/App.tsx` was not edited.
