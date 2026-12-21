SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Dev — What the V3 Tag Means Now

**Kim's decision:** 2026-12-14 · **Last-Edited Timestamp:** 2026-12-21
**Status:** The V3 tag `v0.1.0-alpha.3` was cut and published on 2026-12-21, on `AskKim/Pedigree`
`release` at `baadeb2` (pre-release published 2026-12-21 01:27 CST with the PWA zip, APKs and Windows
installers). Rows that waited for the tag can start.

## PART 1 — FOR HUMANS

The V3 tag is a much narrower MVP than V3 was planned to be. Several things will not be near it,
including the Evans and Everbreed importers, which move to after V3 and before V4. CSV import and CSV
export are in it and must work fully. That is Kim's decision of 2026-12-14, and this page is the one the
team works from.
This tag is `v0.1.0-alpha.3`, and the plan rows that waited for `0.1.0-alpha.3` were this same gate.
The tag is cut and published (2026-12-21, `AskKim/Pedigree` `release` at `baadeb2`), so those rows
can start and run before V4; the engine-extraction plans sit in that gap.

Each fact below says where it came from: **Kim's word**, a **measurement**, or **team history**. Team
history means the team's own record — the chat box and the reports of the run. The tree may not hold a
page for it yet, and this page says so where that is true.

### The Evans and Everbreed importers are out of this release

Kim has backed off the Evans and Everbreed importers for this release, because they cannot be tested far
enough in time. That is her call and it is settled. *Kim's word.*

The live row is `2026-12-14-v3-gate-csv-in-and-out-imports-after-v3` in
[`decisions.json`](../decisions/decisions.json): the two imports move to after V3 and before V4, in a gap
to be kept short, and no such import is claimed until a real export file from that service proves it.

**The tag does not include the Evans or Everbreed importers. Nobody may promise them for this release.**

### What must work for the tag

Kim's gate is the live row `2026-12-14-v3-gate-csv-in-and-out-imports-after-v3`: **CSV import works
fully, a friend imports their own herd through the CSV path, uses the app for a day without a dead end,
and gets their data out and in whole.** CSV in and CSV out work fully at V3. *Kim's word.*

Reading records back out of the Breeding page's month grid is one of the keeper actions inside that
day-without-a-dead-end test, not a separate bar. The Calendar screen is not part of it and stays hidden
and off (last item below).

**Her own files are not a bar for this tag, and they moved.** A third must-work stood here — her real
records loading into a very basic subset of the data. Kim corrected it herself at 14:44 on 2026-12-14:
her own records are Evans files, and Evans is not in this tag, so they load in the next one, with the
Evans work. Her words that put the line there are kept because they are why it existed: "I have some
records in my files." The live row is `2026-12-14-v3-gate-csv-in-and-out-imports-after-v3`, which
already puts the Evans and Everbreed imports after V3. Nothing waits on her files, and no run may say
that it does.

### The tag bar line (2026-12-17): Admin, Developer and a durable backup

Kim's tag bar line on 2026-12-17: we do not tag without Admin, Developer and at least one way to run
a backup fully durable. In her words: "if I can't run a backup then we don't deliver on our
promise." *Kim's word.*

Admin and Developer durability landed under `ADMIN-DEV-BULLETPROOF-1`, which precached their rescue
chunks. Bea ruled at 2026-12-17 18:04 CST, on Kim's tag bar line, that the one durable action before
the V3 tag is **Back Up Now**, landed under `DURABLE-BACKUP-NOW-1` / `BACKUP-NOW-1` on 2026-12-18:
one press on the Admin rescue screen writes a full workspace backup file from local data with no
network, through the existing full-backup builder and local save, reachable offline from Herd and
Settings after a failed refresh. It adds no new backup format. Import/restore waits after the tag.
The boot ceilings stay unchanged: 1,213 KiB keeper, and 1,217 KiB dev preview (the same 1,213 KiB
plus the recorded 4 KiB allowance in `scripts/lib/chunk-budget-dev-preview.ts`). Back Up Now raised
only the dev-preview precache ceiling, by the measured +4 KiB from 4,935 to 4,939 KiB, with the ruling
recorded in both build blocks; later landings have taken that ceiling to 4,957 KiB in
`scripts/chunk-budget.json`. The keeper precache ceiling stays 4,639 KiB. The plan row D1 of
`AskKim/staging/plans/workorder-durable-backup-now-1.yaml` is DONE; D2 can start now that the tag is cut (2026-12-21). Kim's note
that the future Admin installer-builds page may link the rescue entry and the backup is recorded, not
built in this job.

### The device bar: not perfect on every device

The PWA has run on a Samsung Galaxy A16 and an iPhone 15 since 2026-12-13. *Team history; the tree holds
no dated page for that run.*

The data loss and the database failures seen then must be gone. The bar is unchanged.

**Offline handling fixes were a firm tag block.** At the 2026-12-19 record, Kim planned one phone
check covering them and the OAuth callback row (`OAUTH-CALLBACK-CROSSTALK-1`, the quick check in
`AskKim/buffy` `agent/PHONE_TEST_LIST.md`); that phone check had not happened yet, and this page does
not claim it has. The tag was cut and published on 2026-12-21. *Kim's word, 2026-12-19.*

On 2026-12-15 Kim ran the short chain on the Galaxy A16 and reported it fully done: open the app, add
a sire and a dam, log a breeding, read Bred and Due on the calendar, add kits with both parents, check
a kit's pedigree, close and reopen the app, and confirm it all survived. *Kim's word.* Separately, a
different set of checks ran on the iPhone 15 on 2026-12-15 after the overnight patch made it stable.
Kim gave one detail at 12:44 CST on 2026-12-15: the most recent iPhone 15 crash was a failed
automatic backup, and that is now fixed. She handed the rest of those checks to Bea, so the rest of
the iPhone 15 detail lives in Bea's record and is not in the repo yet. One fixed crash alone is not
a proven data-loss pass on the iPhone 15; the 2026-12-16 report below is the proof that was missing.
*Kim's word for the run, the fixed crash and the handoff; detail from Bea not in the tree.*

On 2026-12-16 Kim reported that her test rabbits from the iPhone 15 walkthrough were all still
present and accounted for after time, after an app update and after closing the tab: data written on
the installed iPhone copy survives time, an update and a tab close. *Kim's word, relayed by Bea in
the desk box.*

Where the bar stood on 2026-12-19: the Galaxy A16 short chain proves the app opened and that the chain's records
survived a close and reopen on that phone. Kim's 2026-12-16 report records that data written on the
installed iPhone copy survives time, an update and a tab close. That does not prove the database
failures seen on 2026-12-13 are gone on either phone, because the short chain did not run the
Storage Stress steps in `AskKim/buffy` `agent/PHONE_TEST_LIST.md`, and it does not prove the rest
of the iPhone 15 checks, which are detailed only in Bea's record, not in the repo. The offline handling
fixes were a firm tag block, and Kim's one phone check over them and the OAuth callback row had not
happened yet. The bar was not met on that record, a desktop run is not a phone, and the tag call
stayed Kim's. The tag was cut and published on 2026-12-21, on `AskKim/Pedigree` `release` at
`baadeb2`; rows that waited for it can start.

### The testing to the end

Device testing began on 2026-12-13. It runs through the side-by-side final edit. Then both phones again,
plus the destructive tests and the database tests. *Kim's word.*

### What is already proved, and what is not

- **Proved, desktop only.** Bo's measurement on the rebuilt one-owner store: 23,501 rows written in
  9.0 s, heap 392 MB, where the earlier build froze the read after the same payload. *Bo's measurement.
  It is a desktop measurement, not a phone.* The build, the base and the browser are recorded in
  [`ONE_OWNER_STORE.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/ONE_OWNER_STORE.md); no `npm run` command prints the figures yet, and
  that row is still owed.

- **Closed in the animal editor and for one-click saves.** Two tabs editing the same animal in the
  editor no longer keep the later save in silence: the second save stops on a field typed in both,
  the keeper is told in one sentence, and a **Reload This Animal** button brings in the newer record
  with the typed entries still on screen. *Code, checks and [`TWO_TABS.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/TWO_TABS.md).*
  A one-click animal save from a stale tab is also guarded: the copy this tab had on screen is the
  merge base, a field only the other tab changed is kept, and a field changed in both writes nothing
  and shows `Not saved: another tab changed this record. Reload the page to retry.` *Fix commit
  `ccf92ccb7`; tests `keeps the first tab’s edit when the second tab saves a whole record in one
  click` and `refuses a one-click save that would overwrite the same field, and says so` in
  `src/hooks/__tests__/twoTabsSameAnimal.test.ts`.* The proof is two tabs in a Node test, not two
  real browser windows.

- **Landed.** The full-storage message now says "This app's storage in this browser is full." and then
  gives the way out: free some space, or export a backup first. *Team history; the sentence is in
  `src/hooks/useWorkspaceStore.ts`.*

- **Landed on 2026-12-19.** The three full-storage fixes from the offline and near-full-storage walk:
  the animal editor's save-failure alert has its own **Open Recovery & Backups** button, the editor
  alert and the backup error alert scroll into view, and the ZIP fallback names **Timestamped Full
  Backup (.JSON)**. The minor `FULL-STORAGE-CRASHLOG-1` is fixed by `203202da8`: when a full browser
  store blocks the IndexedDB diagnostic write, one plain line names the lost entry in the crash log
  the keeper can read. *Test `names a full-store history loss in the crash log the keeper can read` in
  `src/storage/__tests__/crashLoggerSelfReporting.test.ts`; `AskKim/buffy`
  `agent/archive/findings/OFFLINE_AND_FULL_STORAGE_WALK_2026-12-19.md`; fix commit `d7c68fc85`.*

- **Proved, wording settled.** The save-failure warning now shows wherever the keeper is scrolled.
  *Code; the 2026-12-18 retirement record is in `AskKim/buffy`
  `agent/archive/state/findings-retirement-landed-2026-12-18.md`.* The wording "Not saved. Open the
  warning." is settled by Bea as a team ruling on 2026-12-14; it is not Kim's approval.

- **Proved by a code read.** Nine recorded keeper actions were traced to the write that keeps them on
  the device, and all nine hold. *Team history.* On `origin/main`, after merge `1da22348d` ("guards
  for the offline switch"), of the five network paths named in the Development screen's Manual Offline
  Mode note, four hold and one still leaks in code, and the beyond-the-five Calendar reads also hold.
  **Held:** (2) "Every page open asks the app's server for a newer page before it uses the copy on
  this phone" — the worker serves the cached shell while the switch is on (`isManualOffline()` in
  `src/sw.ts:263`, used at `src/sw.ts:287`; `OFFLINE-NET-1`, fix `e062ac391`), and the route-open
  stale-shell check no longer fetches `/build.json` (`isOnline` gate in `src/utils/lazyRoute.tsx:336`,
  wired at `src/app/pedigreeAppWiring.ts:153`; `OFFLINE-NET-2`, fix `db9aaacf7`); (3) "The app's
  offline helper (the service worker) downloads its own files when it first installs" — registration
  is deferred while the switch is on (`getEffectiveOnlineStatus()` guard in
  `src/storage/pwaUpdateManager.ts:626`; `OFFLINE-NET-3`, fix `af5913951`); (5) "Outside links,
  sign-in pages, and shares sent to the app" — outside links now refuse while the switch is off
  (`openExternalUrl` in `src/engine/bridge/platformBridge.ts:549-550`, sentence constant
  `MANUAL_OFFLINE_LINK_MESSAGE` in `src/storage/storageProtection.ts:711`;
  `OFFLINE-EXTERNAL-LINKS-1`, merge `1da22348d`), the pending Google Calendar sign-in token exchange
  now refuses while the switch is off (`src/utils/googleCalendarClient.ts:650`;
  `OFFLINE-GCAL-TOKEN-1`, merge `1da22348d`), and shares sent to the app make no outbound request
  (`handleSharedFiles` in `src/sw.ts:131` writes to Cache Storage only); beyond the five, the four
  Google Calendar read calls now refuse while the switch is off (`assertGoogleCalendarOnline()` defined
  in `src/utils/googleCalendarClient.ts:47` and called at `:164`, `:730`, `:823`, `:872`, `:961`;
  `OFFLINE-GCAL-READ-1`, merge `1da22348d`). Tests: `src/__tests__/serviceWorker.test.ts`
  ("Manual Offline Mode navigation (OFFLINE-NET-1)"), `src/storage/__tests__/offlineNet2StaleShell.test.ts`,
  `src/storage/__tests__/offlineNet3ServiceWorkerRegistration.test.ts`,
  `src/engine/bridge/__tests__/platformBridgeOffline.test.ts`, and
  `src/utils/__tests__/googleCalendarOffline.test.ts`. **Held (1):** "The first paper pedigree or feed-tag scan downloads the scan engine if this phone does
  not have it yet" — switch check added in the `cacheFirst('ocr-engine')` route, which no longer
  fetches on a cache miss while Manual Offline Mode is on (`src/sw.ts:352`, route at `src/sw.ts:407`),
  and in the loader (`src/storage/feedTagOcr.ts:93`, `MANUAL_OFFLINE_OCR_MESSAGE` in
  `src/storage/storageProtection.ts`); it is still hidden in the keeper build because `ocr-parser` is
  `HIDDEN` (`src/app/moduleHiderIds.ts:154`) and `public/ocr` is pruned. **Still leaking and left
  open:** (4) "The app's offline helper (the service worker) can update itself in the
  background" — app-driven update checks and registration are held
  (`src/storage/pwaUpdateManager.ts:529` and `:615`), but the browser-owned `GET /sw.js` for an
  existing registration has no app hook that cancels it (`OFFLINE-SW-BROWSER-UPDATE-1`). That is a
  code read, not a seen screen.

- **No app-side hook exists for `OFFLINE-SW-BROWSER-UPDATE-1`; the row stays leaking and outside the
  tag.** The worker's fetch listener answers only the `/build.json` GET and the share-target POST and
  returns for every other non-POST (`src/sw.ts:157-186`, return at `:174`); `precacheAndRoute`
  (`src/sw.ts:188`) is also inside the worker. Registration is the generated `registerSW` call wired
  at `src/main.tsx:3` and `:29`, started from `src/storage/pwaUpdateManager.ts:594`, `:626-630` and
  `:637`, which can defer or call `registration.update()` (`:542-546`) but cannot route the browser's
  own `/sw.js` fetch. The build uses `injectManifest` with `src/sw.ts` and its precache globs at
  `vite.config.ts:711-722`; the only repo-owned host worker passes every request straight to
  `env.ASSETS.fetch` (`sites/worker.js:49-50`) and `deploy-pages.yml` has no `/sw.js` rewrite. The
  browser fetches a service-worker script outside the worker's fetch event, so there is no app hook
  to cancel or cache it.


- **Held by a decision.** The eleven modules on the keep-off list stay hidden and off. Of those eleven, five are
  the ones the live row `2026-12-14-five-hidden-modules-are-not-a-bundle` speaks for: they are not a
  bundle, and one may return on its own with its own proof. *Decision row, held by
  `npm run verify:keep-off`.* The list is in [`MODULE_KEEP_OFF.md`](./state/MODULE_KEEP_OFF.md). Do not
  reopen it here, and do not list it again.

## PART 2 — FOR AI / DEVELOPERS

A run works from this page and stops where it says unconfirmed.

- **The acceptance line is Kim's gate in the live row `2026-12-14-v3-gate-csv-in-and-out-imports-after-v3`:**
  CSV import works fully, a friend imports their own herd through the CSV path, uses the app for a day
  without a dead end, and gets their data out and in whole. CSV in and CSV out work fully at V3.
  Anything else is outside the tag, including the Evans and Everbreed imports, which move after V3 and
  before V4. Her own files are not part of it: they are Evans files, and the Evans work is after V3
  (Kim, 2026-12-14 14:44). No run waits on them.
- **The one durable action before the tag is Back Up Now.** Bea's ruling at 2026-12-17 18:04 CST, on
  Kim's tag bar line, puts one local-only full-workspace backup button in the Admin rescue screen
  (`src/components/AdminScreen.tsx`, using `src/app/backupNowAction.ts`), reachable offline from
  Herd and Settings through the always-cached rescue area. It hydrates the snapshot, merges the
    OPFS cold-store bundles when readable, blocks an empty export over a non-empty live herd, records the
  export and calls the existing full-backup builder with no new format and no network. Import
  and restore can start after the tag. D1 of `AskKim/staging/plans/workorder-durable-backup-now-1.yaml`
  is DONE; D2 can start now that the tag is cut (2026-12-21). Kim's note about a future installer-builds
  page linking the rescue entry and backup is recorded, not built.
- **No Evans and no Everbreed import is promised for this release.** The row is
  `2026-12-14-v3-gate-csv-in-and-out-imports-after-v3`, `level: rule`, `status: active`, in
  `docs/decisions/decisions.json`. The hidden `.HTM` reader was removed on 2026-12-15, so `evans-importer` is no
  longer a module id or on the keep-off list; `npm run verify:keep-off` still fails if any listed module comes
  back on, and a `.XPEDX` reader and exporter remain post-V3 work.
- **The calendar read-back is a keeper action in the day-without-a-dead-end test, not a separate bar.**
  The month grid on the Breeding page shows breedings and their due dates. The Calendar screen stays
  hidden and off by the keep-off decision.
- **A quoted figure carries its command and base** ([`MEASURING.md`](./rules/MEASURING.md)). The 392 MB
  and 9.0 s figures now carry their build, base and browser in
  [`ONE_OWNER_STORE.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/ONE_OWNER_STORE.md) — the preview build, base `/A3-5/`, one desktop
  browser — but no `npm run` prints them. Quote them as that desktop measurement, and do not use them as
  a target or compare them with another run until a command exists.
- **The wording line is not Kim's approval.** The save-failure notice shows, and that is proved. "Not
  saved. Open the warning." is settled by Bea as team wording on 2026-12-14, not Kim's approval, so no
  page may say Kim approved it.
- **The device test was not done at the 2026-12-19 record.** On 2026-12-15 Kim ran the short chain on the Galaxy A16 and reported
  it fully done, and a different set of checks ran on the iPhone 15 after the overnight patch made it
  stable. Kim said at 12:44 CST on 2026-12-15 that the most recent iPhone 15 crash was a failed
  automatic backup, now fixed, and she handed the rest of those checks to Bea; that detail is Bea's
  record and is not in the repo yet. One fixed crash is not a proven data-loss pass on the iPhone 15.
  The short chain did not run
  the database (Storage Stress) steps, and no repo record proves the 2026-12-13 data-loss or database
  failures gone on both phones. Offline handling fixes were a firm tag block, and Kim planned one
  phone check covering them and the OAuth callback row (`OAUTH-CALLBACK-CROSSTALK-1` in `AskKim/buffy`
  `agent/PHONE_TEST_LIST.md`); at that record the phone check had not happened yet, so no run could
  call the device bar met, and a desktop browser is not a phone. The tag was cut and published on
  2026-12-21, on `AskKim/Pedigree` `release` at `baadeb2`.
