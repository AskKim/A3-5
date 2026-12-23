SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# RESTORE-KEEPS-OFFLOADED-1 — the restored offloaded animal stays offloaded — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `RESTORE-KEEPS-OFFLOADED-1`, from shape 41 (`SHAPE-41-FIRE-DRILL-2026-12-22.md`), work order `AskKim/staging` `plans/workorder-restore-keeps-offloaded.yaml`.
**Base:** `AskKim/A3-5` `origin/main` `af27f8112`, merged with `origin/main` `c954138d6`.
**Build stamp (walk):** keeper build (`npm run build`, base `/`): entry `assets/index-CGwD_aQz.js`, `builtAt` `2026-12-22T19:30:54.489Z`, `commit` `28d27c59`, `appVersion` `0.1.0-alpha.4`, `dev` `false`, PWA precache 125 entries / 4639.75 KiB; `verify:chunks` measured 4642 KiB (under the unchanged 133 entries / 4643 KiB keeper ceiling). The walk ran on commit `28d27c59` before merge `ea31285fd`.
**Date of every reading below:** 2026-12-22.
**Devices:** Playwright 1.65.2, headless Chromium **159.0.8154.6**, local keeper build served on loopback `http://127.0.0.1:3011/` (not a phone or installed PWA). At **390 × 844**: Android 14 Pixel 8 user agent, mobile and touch on, DPR 2. At **1280 × 900**: desktop viewport, DPR 1. Fresh persistent browser profile per width. App console errors and page errors: **0** at both widths.

## PART 1 — FOR HUMANS

### Result in one line

**The offloaded animal now comes back offloaded on every round.** After ZIP or JSON restore, warm or cold, at 390 × 844 or 1280 × 900, the Hub shows `Offloaded animals (1 · 1 animal)` and `1 cold-store animal`, Herd shows `Active (1)` and `Archived (1)` (the one archived animal that was archived before the backup), and `Restore Drill Retired` (`RB-003`) keeps its original cold-store key, offload time and `needsFixLater: false`. Every other count matches before and after.

### The writer that dropped the fields

`src/domain/backupStatus.ts` had `releaseRestoredColdStoreFlags(snapshot)`. Every JSON and ZIP replace/merge install runs through `installImportedSnapshot` in `src/hooks/workspaceStore/backupImportController.ts`, which called it and set `offloadedColdKey: undefined` and `offloadedAtIso: undefined` on every restored animal. That is why the ZIP and JSON doors both lost the state. The restored animal then sat in the ordinary herd as a Sold/Archived record, Herd Archived rose by one, and nothing in the OPFS `/cold` store existed for the Offloaded animals modal to list. The `.SQLITE` door does not use this path; it does not merge cold-store animals into a SQLite file either.

### The fix

- `src/hooks/workspaceStore/backupImportController.ts:97` — `installImportedSnapshot` no longer calls `releaseRestoredColdStoreFlags`; the offloaded fields stay on the record. The field-dropping function is deleted from `src/domain/backupStatus.ts`.
- `src/domain/backupVaultMerge.ts:921` — new `rebuildColdStoreBundlesFromRestoredSnapshot(snapshot)`: groups restored animals by their original `offloadedColdKey` and rebuilds one cold-store bundle per key with the **original cold key and original `offloadedAtIso`**, carrying the animal, its photos and its care logs. Animals another animal's pedigree points at stay behind as the usual lightweight pedigree stubs. `buildColdStoreBundle` (`src/domain/backupVaultMerge.ts:257`) now accepts an optional `{ coldKey }` so the original key survives. Re-exported from `src/domain/backupVault.ts:152`.
- `src/hooks/workspaceStore/collectionBackupImportActions.ts:67` — `restoreOffloadedColdBundles(snapshot)` runs before `installImportedSnapshot` on both the JSON door (`:117`) and the ZIP/archive door (`:200`), saves each rebuilt bundle with `saveOpfsColdBundle`, refreshes the Local Backups and Offloaded animals lists, and hands the install the snapshot with those records back in the cold store (and their photos and care logs out of the herd). `refreshVaultAndColdStore` is now passed into the collection action deps (`src/hooks/useWorkspaceStore.ts`).
- `src/domain/archiveInspector.ts:53,144,148,254` and `src/components/hub/useHubBackupActions.ts:122` — the restore result card counts offloaded records separately, so it now reads `3 animals (1 active, 1 archived, 1 offloaded) and 3 photos` instead of counting the offloaded Sold animal as Archived.
- Tests updated, none added: `src/domain/__tests__/backupColdStoreExport.test.ts` now asserts the rebuilt bundle keeps the original key, time, ARBA number, photo and care log and leaves the active herd; `src/hooks/__tests__/backupImportController.test.ts` now asserts the offloaded fields stay on the restored record.

No offloading rule, control, Herd dropdown, gate, cap, ceiling, chunk budget, boot lock or deploy file changed.

### The herd seeded (same real controls at both widths)

Fresh empty Rabbit workspace, then:

1. **3 animals**, each with a photo and a weight: `Restore Drill Buck` (`RB-001`, Buck, Active, 9.5 lb), `Restore Drill Doe` (`RB-002`, Doe, Archived, 8.5 lb), `Restore Drill Retired` (`RB-003`, Doe, Active at first, 8.0 lb).
2. **3 care entries** (type Weight Check, one per animal): 2026-12-01 `Restore drill weight check` 9.6; 2026-12-02 `Restore drill weight check` 8.6; 2026-12-03 `Restore drill retired care` 8.1.
3. **1 breeding**: `Restore Drill Buck × Restore Drill Doe`, 2026-12-01, notes `Restore drill breeding`, tasks not scheduled.
4. **1 task**: `Restore drill task` due 2026-12-30 (open); the app added `Tidy app data` when Import / Export opened, so the backup held 2 tasks.
5. **One offloaded animal with its photo and care log:** `Restore Drill Retired` was saved as Sold and `Offload photos and logs` was pressed. The Offloaded animals modal then read `Offloaded animals (1 · 1 animal)`, `Rabbit · 1 animal`, `Offloaded 12/22/2026, 7:31:43 PM · 1 photo · 1 care log · 15.5 KB` at 390 (7:31:43 PM · 9.3 KB at 1280), `Restore Drill Retired (RB-003) · Sold`.

### Backups taken (both widths)

| Width | JSON | ZIP | JSON counts before |
| --- | --- | --- | --- |
| 390 × 844 | `seeded.json` | `seeded.zip` | 3 animals, 3 photos, 1 breeding, 2 tasks, 3 care logs, 1 species profile |
| 1280 × 900 | `seeded.json` | `seeded.zip` | 3 animals, 3 photos, 1 breeding, 2 tasks, 3 care logs, 1 species profile |

Each backup held `Restore Drill Retired` with `offloadedColdKey`, `offloadedAtIso` and `needsFixLater: false`.

### Wipe and restore

Settings → `Erase everything in this browser` → alertdialog `Erase every trace of this app in this browser?` → typed `erase everything` → `Erase everything, permanently` → Getting Started step 1 of 3. Each restore went Getting Started → Continue → Continue → radio `Import my records` → `Finish and open Import` → `/import-export/` → `Restore / Replace (.JSON / .ZIP)` → preview → `Confirm & Replace App Data`. Cold rounds closed the persistent browser context after the wipe and reopened it on the same profile before restoring.

### Counts before and after — ZIP and JSON, both widths, warm and cold

All eight restores (ZIP warm, JSON warm, ZIP cold, JSON cold at 390 × 844 and at 1280 × 900) gave this table.

| Count / value | Before wipe (both widths) | After ZIP restore (390, 1280) | After JSON restore (390, 1280) |
| --- | --- | --- | --- |
| Animals in workspace + offloaded | 3 (1 active, 1 archived, 1 offloaded) | 3 (1 active, 1 archived, 1 offloaded) | 3 (1 active, 1 archived, 1 offloaded) |
| Herd Active | 1 | 1 | 1 |
| Herd Archived | 1 | 1 | 1 |
| Herd hidden line | `Active hides 1 archived.` | `Active hides 1 archived.` | `Active hides 1 archived.` |
| Hub `Offloaded animals` | `Offloaded animals (1 · 1 animal)` | `Offloaded animals (1 · 1 animal)` | `Offloaded animals (1 · 1 animal)` |
| Hub All Records | `3 animals · 1 breeding`, `1 species · 2 tasks · 1 cold-store animal` | `3 animals · 1 breeding`, `1 species · 2 tasks · 1 cold-store animal` | `3 animals · 1 breeding`, `1 species · 2 tasks · 1 cold-store animal` |
| Hub Stored Photos | 3 photos, `1 cold-store photo` | 3 photos, `1 cold-store photo` | 3 photos, `1 cold-store photo` |
| Offloaded modal | `Rabbit · 1 animal`, 1 photo, 1 care log, `Restore Drill Retired (RB-003) · Sold` | same | same |
| Fresh backup JSON counts | 3 animals, 3 photos, 1 breeding, 2 tasks, 3 care logs, 1 species | same | same |
| `RB-003` `needsFixLater` | `false` | `false` | `false` |
| `RB-003` `offloadedColdKey` at 390 | `cold-20261222193143-rabbit-rb-003-8a5f6d` | same | same |
| `RB-003` `offloadedAtIso` at 390 | `2026-12-22T19:31:43.041Z` | same | same |
| `RB-003` `offloadedColdKey` at 1280 | `cold-20261222193143-rabbit-rb-003-18a62c` | same | same |
| `RB-003` `offloadedAtIso` at 1280 | `2026-12-22T19:31:43.103Z` | same | same |
| Restore result card | — | `Restored archive "seeded.zip" — 3 animals (1 active, 1 archived, 1 offloaded) and 3 photos.` | `Restored JSON backup "seeded.json" — 3 animals (1 active, 1 archived, 1 offloaded) and 3 photos.` |

Before the fix, shape 41 saw `Offloaded animals (1 · 1 animal)` become `Offloaded animals (0)` and Herd Archived `0` become `1`; this walk sees the same counts before and after on every round.

### Screenshots — 390 × 844

![390: seeded Herd — Active (1), Archived (1), Active hides 1 archived](./RESTORE-KEEPS-OFFLOADED-2026-12-22-01-seeded-herd-390.webp)

![390: seeded Hub — Offloaded animals (1 · 1 animal)](./RESTORE-KEEPS-OFFLOADED-2026-12-22-02-seeded-hub-390.webp)

![390: seeded Offloaded animals modal with Restore Drill Retired (RB-003), 1 photo and 1 care log](./RESTORE-KEEPS-OFFLOADED-2026-12-22-03-seeded-offloaded-modal-390.webp)

![390: ZIP warm restore result — 3 animals (1 active, 1 archived, 1 offloaded) and 3 photos](./RESTORE-KEEPS-OFFLOADED-2026-12-22-04-zip-warm-result-390.webp)

![390: Herd after ZIP warm restore — Active (1), Archived (1)](./RESTORE-KEEPS-OFFLOADED-2026-12-22-05-zip-warm-herd-390.webp)

![390: Hub after ZIP warm restore — Offloaded animals (1 · 1 animal)](./RESTORE-KEEPS-OFFLOADED-2026-12-22-06-zip-warm-hub-390.webp)

![390: Offloaded animals modal after ZIP warm restore — same animal, photo and care log](./RESTORE-KEEPS-OFFLOADED-2026-12-22-07-zip-warm-offloaded-modal-390.webp)

![390: JSON warm restore result](./RESTORE-KEEPS-OFFLOADED-2026-12-22-08-json-warm-result-390.webp)

![390: Offloaded animals modal after JSON warm restore](./RESTORE-KEEPS-OFFLOADED-2026-12-22-09-json-warm-offloaded-modal-390.webp)

![390: ZIP cold restore result](./RESTORE-KEEPS-OFFLOADED-2026-12-22-10-zip-cold-result-390.webp)

![390: Offloaded animals modal after ZIP cold restore](./RESTORE-KEEPS-OFFLOADED-2026-12-22-11-zip-cold-offloaded-modal-390.webp)

![390: JSON cold restore result](./RESTORE-KEEPS-OFFLOADED-2026-12-22-12-json-cold-result-390.webp)

![390: Offloaded animals modal after JSON cold restore](./RESTORE-KEEPS-OFFLOADED-2026-12-22-13-json-cold-offloaded-modal-390.webp)

### Screenshots — 1280 × 900

![1280: seeded Herd — Active (1), Archived (1)](./RESTORE-KEEPS-OFFLOADED-2026-12-22-01-seeded-herd-1280.webp)

![1280: seeded Hub — Offloaded animals (1 · 1 animal)](./RESTORE-KEEPS-OFFLOADED-2026-12-22-02-seeded-hub-1280.webp)

![1280: seeded Offloaded animals modal with Restore Drill Retired (RB-003)](./RESTORE-KEEPS-OFFLOADED-2026-12-22-03-seeded-offloaded-modal-1280.webp)

![1280: ZIP warm restore result — 3 animals (1 active, 1 archived, 1 offloaded) and 3 photos](./RESTORE-KEEPS-OFFLOADED-2026-12-22-04-zip-warm-result-1280.webp)

![1280: Herd after ZIP warm restore — Active (1), Archived (1)](./RESTORE-KEEPS-OFFLOADED-2026-12-22-05-zip-warm-herd-1280.webp)

![1280: Hub after ZIP warm restore — Offloaded animals (1 · 1 animal)](./RESTORE-KEEPS-OFFLOADED-2026-12-22-06-zip-warm-hub-1280.webp)

![1280: Offloaded animals modal after ZIP warm restore](./RESTORE-KEEPS-OFFLOADED-2026-12-22-07-zip-warm-offloaded-modal-1280.webp)

![1280: JSON warm restore result](./RESTORE-KEEPS-OFFLOADED-2026-12-22-08-json-warm-result-1280.webp)

![1280: Offloaded animals modal after JSON warm restore](./RESTORE-KEEPS-OFFLOADED-2026-12-22-09-json-warm-offloaded-modal-1280.webp)

![1280: ZIP cold restore result](./RESTORE-KEEPS-OFFLOADED-2026-12-22-10-zip-cold-result-1280.webp)

![1280: Offloaded animals modal after ZIP cold restore](./RESTORE-KEEPS-OFFLOADED-2026-12-22-11-zip-cold-offloaded-modal-1280.webp)

![1280: JSON cold restore result](./RESTORE-KEEPS-OFFLOADED-2026-12-22-12-json-cold-result-1280.webp)

![1280: Offloaded animals modal after JSON cold restore](./RESTORE-KEEPS-OFFLOADED-2026-12-22-13-json-cold-offloaded-modal-1280.webp)

## PART 2 — FOR AI / DEVELOPERS

- **Walk harness (scratch, not committed):** Playwright persistent Chromium profiles, local static server over a copy of `dist/` on `127.0.0.1:3011`, fresh profile per width, `LD_LIBRARY_PATH` and `FONTCONFIG_FILE` pointing at the rootless browser libraries. Every record was created through visible controls: Getting Started empty workspace, Herd `Add Rabbit` (Animal Name, Ear Number, sex button, Herd Status select, weight, photo file input), record `Log weight or care` → `Save Entry`, Breeding `Include Archived` checkbox, sire and dam pickers, breeding date and `Log Rabbit Breeding` with Schedule tasks unchecked, Tasks `Add Task`/`Save Task`, record `Edit` → Herd Status `Sold` → `Save Rabbit` → `Offload photos and logs`. No app state was injected.
- **Backups:** Import/Export `Timestamped Full Backup (.JSON)` and `Complete Backup (.ZIP)`, downloaded with Playwright `download` events into `/tmp/walk/<width>/seeded.*`. Fresh post-restore JSON backups were downloaded after every round and compared field by field.
- **Per-round truth check:** fresh JSON after each restore: `animals` 3, `animalPhotos` 3, `breedings` 1, `tasks` 2, `careLogs` 3, `speciesProfiles` 1; `Restore Drill Retired` carries `needsFixLater: false`, the original `offloadedColdKey` and the original `offloadedAtIso` (390: `cold-20261222193143-rabbit-rb-003-8a5f6d` / `2026-12-22T19:31:43.041Z`; 1280: `cold-20261222193143-rabbit-rb-003-18a62c` / `2026-12-22T19:31:43.103Z`). App console and page errors: 0 in all rounds.
- **Rounds run:** 390 × 844 — ZIP warm, JSON warm, ZIP cold, JSON cold; 1280 × 900 — ZIP warm, JSON warm, ZIP cold, JSON cold. Cold rounds closed and relaunched the persistent context after the wipe and confirmed Getting Started before restore.
- **Not touched:** no offloading semantics, no new control, no Herd dropdown change, no gate, cap, ceiling, chunk budget, boot lock or deploy file change. Scratch scripts and backups lived in `/tmp/walk` and were removed.

### Checks on the final branch tip

| Check | Exit | Result |
| --- | --- | --- |
| `tsc --noEmit` | 0 | PASS |
| Focused tests: `backupColdStoreExport`, `backupImportController`, `backupStatus`, `backupFieldRoundTrip`, `importExportHubBackupRestore`, `importExportHubInspectionWords` | 0 | PASS — 6 files, 91 tests |
| `npm run verify:gates` | 0 | PASS — see final reply |
| `npm run build` | 0 | PASS — keeper build, base `/`, precache 125 entries / 4642.86 KiB under unchanged ceiling |
| `npm run verify:landing-tree` | 0 | PASS |
| `git diff --check` | 0 | PASS |
| Browser walk | 0 | PASS: 8 restores (ZIP/JSON × warm/cold × 390/1280), 0 app console or page errors, 26 screenshots |
| `verify:coverage` | — | Not run: CI-owned outer gate |
