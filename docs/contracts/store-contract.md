# `useWorkspaceStore` Public Contract

## PART 1 — FOR HUMANS

Every screen in the app reads its data through one shared object. Renaming or removing a field there
breaks screens silently, so this page records the current set of fields, a fingerprint of that set,
and the written reason for every change.

## PART 2 — FOR AI / DEVELOPERS

Every screen reaches the store through one context value, so a dropped or renamed key is a silent
runtime break. `src/hooks/__tests__/storeContract.test.ts` freezes the key set;
`src/hooks/__tests__/storeContract.keys.json` is the snapshot it compares against.

## Rules

- Adding a key is allowed. Removing or renaming one is a breaking change for consumers.
- **Any change to the snapshot needs a changelog line below, plus an updated key count and hash.**
  The newest line for a given snapshot must end with `sha256:<first 12 hex of the snapshot hash>` —
  `verify:contract` requires the live fingerprint to appear in a changelog line, so a snapshot edit
  cannot pass by updating the two declared lines alone.
  `npm run verify:contract` fails when the snapshot and this file disagree, so a key change cannot
  land without a recorded reason.
- The hash is SHA-256 of the snapshot file's exact bytes, computed in the repo root with
  `node -e "const fs=require('fs'),c=require('crypto');console.log(c.createHash('sha256').update(fs.readFileSync('src/hooks/__tests__/storeContract.keys.json')).digest('hex'))"`.

## Current

- Keys: 212
- SHA-256: 7b6b3d91f9db365f49cba42f4ef9b9675b7a66075c10ae476e214d0cae7dc7b9

## Changelog

- 2026-12-24 · 212 keys · `setPendingCalendarSync` joins the surface so the Home Week Ahead Google Calendar button opens the existing CalendarSyncConfirmModal (task list, sign-in area, offline .ICS fallback and per-task Google Calendar Web links) through the same store path as every other caller. Nothing removed. · sha256:7b6b3d91f9db

- 2026-12-21 · 211 keys · `deleteTasks` joins the surface with the bulk task deletion work (ICS-IMPORT-FIXES-1 RT-10): one store key that clears overdue and outdated tasks in a single bulk write instead of a per-task loop, passed as onDeleteTasks to TasksScreen and CalendarImportModal. Nothing removed. · sha256:cf0a9f1ff5f1

- 2026-12-20 · 210 keys · `updateCareLog` joins the surface so a keeper can edit an existing care journal entry in place through `HerdScreenStore`; the entry keeps its id and place, and the edit is diffed into the outbox like every other write. Nothing removed. · sha256:708384642285
- 2026-12-18 · 209 keys · `memoScope` and `openAllSpeciesMemo` join the surface with MEMO-ALL-SPECIES-1: the memo pad scope dropdown switches to the shared All species pad, the Home button opens it directly, and the shared notes persist in workspace settings separate from species pads. Nothing removed. · sha256:2a4bb5d36138
- 2026-12-14 · 207 keys · `forgetPhoto` joins the surface with the photo release landing (`55f0fd6a1`): when the keeper leaves a profile, the herd screen drops that animal's photo payloads, and the cache lives inside the store hook, so the screen reaches the key through `HerdScreenStore` — a `Pick` of this surface, and the only door that carries it. Bea's ruling of 2026-12-14 05:47 CST allows it there. Nothing removed, and the snapshot was left behind until this line. · sha256:09ac1ca94509
- 2026-12-13 · 206 keys · `storageStressAdapter` leaves the surface again: the Admin Storage Stress page reads the open adapter through `src/storage/activeWorkspaceAdapter` from its own port, so boot pays one handle instead of a store key. The count returns to `main`'s 206 and the hash above is that key set · sha256:2befc16170ca
- 2026-12-13 · 207 keys · `storageStressAdapter` from the Admin Storage Stress tool and `saveImportedBreedings` plus the `coldStoreBundles` rename from `main` meet in one key set after merging `main` into that branch: both sides kept, nothing removed, and the snapshot, the count and this hash move together · sha256:6f86fc332ebd
- 2026-12-13 · 206 keys · `storageStressAdapter` joins the surface for the Admin Storage Stress tool: a getter for the one open adapter, so the page writes and clears its own marked rows with no second database connection and no generator code in boot. No key removed. · sha256:76e4da342cb1
- 2026-12-13 · 206 keys · The cold-store rename (`coldStoreBundles`) and `saveImportedBreedings` meet in the same key set: the count is unchanged and the hash above is the snapshot with both · sha256:2befc16170ca
- 2026-12-13 · 206 keys · `saveImportedBreedings` joins the surface with the kindling CSV import (`ae5225ac6`, 2026-12-12); nothing removed, and the snapshot, the count and this hash move together · sha256:b0b864fed8d1
- 2026-12-02 · 205 keys · `verify:contract` now requires the live fingerprint in a changelog line, so this line records the present key set; no key changed · sha256:b77e6b7be59f
- 2026-12-02 · 205 keys · `addSampleData`, `completeGettingStarted`, `removeAllSampleData` and `startOverEmptyAfterWipedRecovery` join the surface with the sample-data and wiped-recovery work on `main`; the snapshot was left behind again, so this line brings the count, the hash and the file back in step (found while landing IMP-476, no key removed).
- 2026-11-27 · 200 keys · Initial freeze of the return surface before the facade refactor (IMP-101).
- 2026-11-28 · 200 keys · Key set unchanged. `resolveSyncConflict` now also accepts a list of ids so the Field Collision Review Log can clear a whole queue in one merge (IMP-111, IMP-113); recorded because the consumer-facing signature widened.
- 2026-11-28 · 200 keys · `commitBarnBenchEntry` is renamed `commitBenchEntry` as the bench engine and screen drop the barn prefix; the key count is unchanged and every consumer moves in the same change (IMP-221).
- 2026-12-01 · 201 keys · `goBack` joins the surface with the Settings back fix on `main`; the snapshot was left behind, so the suite has been failing on the tip until this line and the two fields above were brought back in step (found while landing IMP-421, no key removed).
- 2026-12-13 · 205 keys · The store key that listed offloaded herds is renamed `coldStoreBundles` as the storage side becomes the cold store; the count is unchanged and every consumer moves in the same change · sha256:b40b5f8a9971
- 2026-12-02 · 205 keys · The wiped-recovery pass adds `addSampleData`, `completeGettingStarted`, `removeAllSampleData` and `startOverEmptyAfterWipedRecovery`; nothing removed, and the snapshot, the count and this hash move together.
