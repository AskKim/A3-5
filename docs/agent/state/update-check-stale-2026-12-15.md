SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — update check stale skew, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15
**Branch:** `fix/update-check-stale-2026-12-15`, cut from fresh `origin/main` `e50f9cc38` (2026-12-15).
**Code commits:** `d8b561a9b` (`fix(update): re-measure clock skew on check load and foreground`)
and `848378b93` (`fix(update): import storageProtection through the app port`); the latest code
commit is `848378b93`.

## PART 1 — FOR HUMANS

### The request

The owner reported that **“Check for update” said she was up to date on an old build**. The job
asked for the update-check path end to end, a before-change reproduction, a cheap re-measure of
the device-versus-server clock skew on reload and return to the foreground, wording that does not
say “up to date” when the skew is too large to trust, red-first tests, before/after console
evidence, a line on the findings page, and proof the keeper entry did not grow.

### What the code does today

**The clock-skew reading did not decide whether the build was up to date.** The update check on
the Settings/About screen is `AdminBuildStamp.tsx`. It compares the deployed build manifest
(`/build.json`) against the running copy by **commit and entry file name**
(`src/components/AdminBuildStamp.tsx:81-96`, baseline lines 80-96):

```ts
if (!deployedEntry || !known(deployedCommit) || !known(runningCommit)) return 'could-not-check';
if (deployedCommit !== runningCommit) return 'outdated';
if (!runningEntry) return 'could-not-check';
if (deployedEntry !== runningEntry) return 'outdated';
return 'current';
```

It fetches `build.json` with a unique query string and `cache: 'no-store'`
(`AdminBuildStamp.tsx:102-108` and `:218-221`; the service worker answers `/build.json` from the
network only, `src/sw.ts:160-172`). No clock reading enters that comparison. The separate release
manifest check (`pwaUpdateManager.ts:316-381`) compares `appVersion` and `schemaVersion` through
`evaluateUpgradeGate` (`src/domain/upgradeGate.ts:107-203`); it also does not compare timestamps.
Its only clock use is the display timestamp `lastCheckedAtIso: getAdjustedNowIsoUtc()`
(`pwaUpdateManager.ts:349,381`).

What the clock skew **did** affect was stamps, adjusted “now”, backup age and reminder snooze
(`src/domain/models/helpers.ts:136-145`, `storageProtection.ts:662-674`). On baseline `main`, the
skew was read from localStorage once at module load and trusted (`storageProtection.ts:653-654`):

```ts
let clockSkewMsState: number | null = readPersistedClockSkewMs();
setCoreClockSkewMs(clockSkewMsState);
```

and re-saved on every new server `Date` header (`storageProtection.ts:705-724`). A stale saved
value therefore **did survive a reload** until some network response carried a fresh `Date`.
Other refresh paths were:

- `pwaUpdateManager.ts:301-303` — when `version.json`/`status.json` are fetched by an update check;
- `pwaUpdateManager.ts:423-432` — focus/visibility re-check **only when policy is `auto`** (returns
  early at `:427` otherwise); there was no foreground listener on the build stamp;
- `storageProtection.ts:826` — a manual connectivity probe;
- `cloudAppFolderSync.ts:313` and `pedigreeAppWiring.ts:177` — cloud sync and Google Calendar
  responses.

**Exact places a stale skew lived:**

- **Reload:** baseline `storageProtection.ts:653-654` read `pedigree_clock_skew_ms_v1` from
  localStorage and applied it before any request. Unless a manifest fetch or other response with
  a `Date` header arrived, the old skew stayed. On the Admin screen the build-stamp fetch did not
  even read the response `Date` header, so pressing “Check for update” could not refresh it.
- **Long sleep / background return:** the skew stayed in the module variable from line 653; the
  generic foreground handler in `pwaUpdateManager.ts:423-432` skipped non-`auto` policies, and
  `AdminBuildStamp.tsx` had no `visibilitychange` or `focus` handler, so nothing re-measured on
  the Admin screen. If the phone clock moved during sleep, the adjusted clock added the old skew
  to the new device time.
- **A phone whose clock moved:** `getAdjustedNowMs` (`storageProtection.ts:662-667`) and
  `nowEpochMs` (`models/helpers.ts:136-138`) add the stale skew to the new `Date.now()`, so
  stamped times and backup ages drift. The build up-to-date comparison does **not** use them.

**The actual old-build “up to date” cause on this tree was already fixed earlier.** Commit
`95fcd6048` (`UPDATE-CHECK-STALE-1`) found the stamp fetched `build.json` without cache-busting
(`AdminBuildStamp.tsx` before that commit fetched `${BASE_URL}build.json` plainly) and compared
only the entry file name, so a cached old manifest matched an old page and read as current. The
current main already has the cache-busted, network-only manifest and the commit+entry comparison.

### Was it reproduced?

**The claimed cause — stale skew making an old build read current — was not reproduced, because
the current code does not use skew for that decision.** A new test records a 26-minute skew and
serves a newer manifest (commit `DEPLOYED_COMMIT`); the stamp still says
`A new version is ready. Reload to update.` and never “up to date”
(`adminBuildStamp.updateCheck.test.tsx`, “still calls a newer deployed build outdated even when a
large skew was recorded”). That test passed against the old code too.

What reproduced before the fix was the **stale reading surviving a reload and the missing
foreground re-measure** (console evidence in
`docs/agent/state/update-check-stale-2026-12-15/before-red-tests.txt`):

- After setting `pedigree_clock_skew_ms_v1` to `1560000` and re-importing the module:
  `expected 1560000 to be null`.
- After recording a 26-minute skew and loading a fresh manifest with a fresh server `Date`:
  `expected 1559884 to be less than 5000` (the stale value stayed).
- With a large measured skew and a matching manifest, the old DOM read
  `v0.1.0-alpha.3·build BgdWjW-J·89d99461·built 2026-12-15 18:02· up to dateCheck for update`.
- Returning to the foreground produced one fetch, not two:
  `expected "vi.fn()" to be called 2 times, but got 1 times`.

**Smallest test that would prove or disprove the original report on a real phone:** open the
old installed build, deploy a new commit on the server, put the phone to sleep for an hour,
change the phone clock by 26 minutes, return to the app, open Admin → Settings, and press
**Check for update**. If the stamp shows `A new version is ready. Reload to update.` with the
new server build id, the old build does not read as current; if it shows `up to date` while
`/build.json` carries a different commit or entry, capture the phone clock, the `build.json`
response headers and the stamp text. That real-phone run and the deployed Pages build were not
available in this box; the cloud browser and jsdom tests are the evidence here.

### What changed

0. **Layer boundary kept.** `AdminBuildStamp.tsx:49` imports the clock-skew helpers through the app
   port `src/app/ports/storageProtection` (a thin re-export), not directly from `src/storage`, so
   `verify:layers` stays green.
1. **Reload never trusts a saved skew.** `src/storage/storageProtection.ts` now starts with
   `let clockSkewMsState: number | null = null; setCoreClockSkewMs(clockSkewMsState);` (current
   lines 638-641). The persisted read helper, the localStorage write in
   `recordServerDateHeaderSkew`, and the reset removal of `pedigree_clock_skew_ms_v1` are gone.
   A fresh server `Date` header is still recorded by `recordServerDateHeaderSkew`
   (current lines 692-703) and forwarded to the domain clock.
2. **The check re-measures the skew from its own response.** `AdminBuildStamp.tsx:223-225` now
   calls `recordServerDateHeaderSkew(response.headers?.get?.('date'))` on every build-manifest
   request — load, manual “Check for update”, and foreground return. No extra request is made
   for measurement.
3. **Foreground re-checks once, cheaply.** `AdminBuildStamp.tsx:280-297` listens to
   `visibilitychange` and `focus`, ignores hidden tabs, and allows at most one check per 10
   seconds (so the two events on one return make one small `build.json` request). There is no
   polling loop and no keystroke listener; no per-keystroke traffic is added.
4. **Large skew no longer proves “up to date”.** When the measured skew is at least
   `CLOCK_DRIFT_WARNING_THRESHOLD_MS` (5 minutes, `storageProtection.ts:601`), a matching
   manifest settles as `could-not-check` with this one keeper sentence instead of the green
   “up to date” line (`AdminBuildStamp.tsx:190-191,223-225,258,380-384`). A different manifest
   still shows the normal “A new version is ready. Reload to update.” message, because a
   commit/entry mismatch is still evidence of a newer deploy.

### The sentence

> **The phone clock is off, so this check cannot confirm the app is current.**

### Evidence

- Before red log: [`update-check-stale-2026-12-15/before-red-tests.txt`](./update-check-stale-2026-12-15/before-red-tests.txt)
  — fresh `main` code plus the new tests: **5 failed, 48 passed**.
- After green log: [`update-check-stale-2026-12-15/after-green-tests.txt`](./update-check-stale-2026-12-15/after-green-tests.txt)
  — code commit `848378b93`: **54 passed** in the two changed test files.
- Summary: [`update-check-stale-2026-12-15/console-evidence.txt`](./update-check-stale-2026-12-15/console-evidence.txt).

### Room

Ceiling unchanged: keeper entry **372 KiB = 380,928 B**; no budget, ceiling, gate or deploy file
was touched.

| Build | Keeper entry | Bytes | Room under 380,928 B | Delta |
| --- | --- | --- | --- | --- |
| Fresh `origin/main` `e50f9cc38` (before) | `index-jSv5SkYg.js` | 379,713 B | 1,215 B | — |
| This branch `848378b93` (after fix) | `index-C0nOqbbb.js` | 379,713 B | **1,215 B** | **0 B** |
| Merged tree after fresh main `a14ae2276` at `122cc9060` (docs `656e2414b`) | `index-BOawKVM8.js` | 379,636 B | **1,292 B** | −77 B vs the older main baseline; other chats' landed commits also reduced the entry |
| Merged push tree after fresh main `b10af78f6` at `4b0555bb7` (docs `d30d596c5`) | `index-D_b1cRVs.js` | 379,337 B | **1,591 B** | −376 B vs the job baseline; other chats' landed commits also reduced the entry |

`verify:bundle-budget` passes both directions. The new sentence and foreground listener sit in
the lazy `SettingsRouteView-*.js` chunk (134,180 B at `848378b93`; 133,868 B on the merged tree),
not in the keeper entry; the entry hash changed only because it names the changed shared
`storageProtection` chunk, and its byte size did not grow against the job's baseline. Keeper boot
remains 25 chunks / 1212 KiB; dev preview boot remains 1217 KiB under its unchanged 1213 + 4 KiB
ceiling. Merged-tree `verify:chunks`: keeper 107 chunks, 626 static edges, boot 25 / 1212 KiB;
dev preview 114 chunks, 669 edges, boot 25 / 1217 KiB.

### Tests and checks

- `src/storage/__tests__/storageProtection.test.ts` — added “does not trust a persisted skew
  after a reload”; updated the existing persistence check in place to expect no stored stale
  reading (`pedigree_clock_skew_ms_v1` is `null` after recording).
- `src/components/__tests__/adminBuildStamp.updateCheck.test.tsx` — added tests for:
  replacing a stale recorded skew with the fresh server date on load; not saying up to date on a
  matching build with a large measured skew; still reading a matching build as current near
  server time; re-measuring and re-checking on foreground return; and still calling a newer
  deployed build outdated even when a large skew is recorded.
- Focused run: two changed files **54 passed**; broader related run (admin build stamp render +
  update check, storage protection, passphrase/clock skew, PWA update manager, remainder and
  final seams) **7 files, 110 passed**.
- `npx tsc --noEmit` PASS.
- `npm run verify:bundle-budget` PASS both directions (keeper entry 379,713 B, room 1,215 B,
  delta 0; dev preview boot 1217 KiB).
- `npm run verify:chunks` PASS; `npm run verify:gates` PASS; `npm run audit:docs -- --check`
  PASS with 0 findings.
- `npm run build` (keeper) PASS; branch entry `index-C0nOqbbb.js`, 379,713 B; merged-tree
  entry `index-BOawKVM8.js`, 379,636 B (room 1,292 B).
- No real phone, deployed Pages build or cloud-browser UI walk was done in this job; the changed
  wording was exercised in jsdom tests and console evidence, not photographed.

## PART 2 — FOR AI / DEVELOPERS

**Request record:** 2026-12-15, branch `fix/update-check-stale-2026-12-15`, base fresh
`origin/main` `e50f9cc38`; code commit `848378b93`; state page
`docs/agent/state/update-check-stale-2026-12-15.md`; evidence folder
`docs/agent/state/update-check-stale-2026-12-15/`. Findings line also added to
`docs/agent/findings/DEVICE_CLOCK_AND_ZONE.md` and
`docs/agent/findings/KEEPER_WALK_SETUP_AND_FIRST_ANIMAL_2026-12-14.md`.

**Line references (current after `848378b93`; baseline line references are from `e50f9cc38`):**

Note: `AdminBuildStamp.tsx:49` imports the storage helpers through the app port
`src/app/ports/storageProtection.ts` (a thin re-export) so `verify:layers` stays green.

| Claim | Where |
| --- | --- |
| Build comparison by commit + entry, not time | `src/components/AdminBuildStamp.tsx:81-96` |
| Cache-busted manifest URL and `cache: 'no-store'` | `AdminBuildStamp.tsx:102-108`, `:218-221`; network-only SW route `src/sw.ts:160-172` |
| Fresh skew measured from build response `Date` | `AdminBuildStamp.tsx:223-225` |
| Large measured skew demotes matching result | `AdminBuildStamp.tsx:223-225,258,380-384`; threshold `storageProtection.ts:601` |
| Foreground one-check/10 s listener | `AdminBuildStamp.tsx:280-297` |
| Reload starts with null skew, no localStorage read | `storageProtection.ts:638-641` (baseline `:653-654`) |
| Old persisted skew write removed | `storageProtection.ts:692-703` (baseline `:705-724`, write at `:718`) |
| Adjusted clock reads skew | `storageProtection.ts:662-674`; `src/domain/models/helpers.ts:136-145` |
| Release manifest check uses version/schema only | `src/storage/pwaUpdateManager.ts:316-381`; `src/domain/upgradeGate.ts:107-203` |
| Existing foreground manifest check only `auto` | `src/storage/pwaUpdateManager.ts:423-432` |
| Other server-Date refresh paths | `pwaUpdateManager.ts:301-303`; `storageProtection.ts:826`; `cloudAppFolderSync.ts:313`; `pedigreeAppWiring.ts:177` |
| Previous stale-build fix (`UPDATE-CHECK-STALE-1`) | commit `95fcd6048`, `AdminBuildStamp.tsx` + `src/sw.ts` |

**Why the original clock story does not fit this tree:** the build stamp never called
`getAdjustedNowMs`, `getAdjustedNowIsoUtc` or `getCoreClockSkewMs`; its only clock use in the
update subsystem is the `lastCheckedAtIso` display value in `pwaUpdateManager.ts:349,381`. A
stale skew therefore could not turn `outdated` into `current`. The old-build “up to date” cause
was the cached/manifest comparison defect fixed in `95fcd6048`. This job still fixes the real
stale-skew persistence gap and adds a conservative guard so a large measured skew is not shown
as a factual “up to date”.
