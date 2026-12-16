SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Slow saves on the loaded store: range, verify, mirror and re-read

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

**Short answer:** the two slow saves were not slow because of the ledger or list redraw. Each
save rewrote the whole 252,055,552-byte database image twice, rebuilt a full snapshot in a
synchronous loop for the rolling backup between the writes, then read the whole workspace from
SQLite once before the toast and twice more in queued silent reloads after it. On the same
loaded workspace the two saves now take **3,448 ms** (`Save Entry`) and **3,237 ms**
(`Log Rabbit Breeding`) from click to the success toast, down from **8,369 ms** and
**8,374 ms**. The screen stays responsive between short main-thread chunks (largest 257 ms
after the fix, against four long tasks of 1.08–1.20 s before).

### Where this comes from

- Source walk: `docs/agent/findings/JOB_8_NETWORK_AND_FULL_STORAGE_2026-12-16.md` (idle job 8,
  branch `job-8-network-and-full-storage` commit `55d1537f5`; it has since reached `main`).
- Branch: `fix/slow-save-loaded-store`, based on `fc3e775c1` and merged with `origin/main`
  `8869994f6` (`ac7290b7c`).
- Store: one browser workspace filled by Admin -> Storage Stress -> `Find the edge` on the
  audit build, two Rabbit animals (`Bramble` doe J8-1, `Hazel` buck J8-2), farm
  `Job 8 Full Herd`. The database image was `252,055,552` bytes for both the before and after
  runs; the workspace badge read 41,075–41,083 rows and about 2.0 GiB written by the fill.

### Before and after, same loaded store, click to success toast

| Save | Before (stamp `fc3e775c`, `index-BILQDf38.js`) | After (stamp `d2107dbe`, `index-BufnD04y.js`) |
| --- | --- | --- |
| Animal record -> Weights & Care Journal -> `Save Entry` | **8,369 ms**, toast `Weight Check logged.` | **3,448 ms**, same toast |
| Breeding screen -> `Log Rabbit Breeding` | **8,374 ms**, toast `Logged Hazel × Bramble …` | **3,237 ms**, same toast wording |
| Largest main-thread long task in the save | 1,197 ms (rolling-backup snapshot loop); also 1,083, 1,171 and 1,088 ms from full re-reads | 257 ms |
| Whole-image writes per save | 2 | 1 |

The after runs were made on the same browser workspace and the same `252,055,552`-byte image.
The success words and ledger/journal result were unchanged: `Rabbit Breeding & Kindling Ledger`
went from `(1)` to `(2)` with the new pairing line, and the care journal showed
`After fix weigh · 6 lb 4 oz`. The saved row objects and SQLite writes are unchanged.

### Number for each part of the before cost

| Part | Weigh-in before | Breeding before | After |
| --- | --- | --- | --- |
| Full-image write (old image read + OPFS write + read-back verify) | Write 1 `377.5 + 1,524.7 + 384.6 = 2,286.8 ms` (962 chunks, `writeMs 1,391.4`); Write 2 `457.1 + 1,561.9 + 392.9 = 2,411.9 ms`; total **4,698.7 ms** | Write 1 about `2,320 ms`; Write 2 about `2,430 ms`; total about **4,750 ms** | One write each: breeding `1,541 ms` writable (`writeMs 1,398.6`, 962 chunks); weigh `1,641 ms` writable (`writeMs 1,492.5`, 962 chunks), both `252,055,552` bytes |
| Rolling backup + JSON mirror full-snapshot loop | gap about **2.05 s** between writes, long task **1,197 ms** | gap about **2.05 s**, long task **1,202 ms** | **0 ms** synchronous snapshot rebuild; mirror reuses the snapshot already in memory |
| Full workspace re-read before toast | explicit `loadSnapshot` long task **1,083 ms** | explicit `loadSnapshot` long task about **1,110 ms** | **0 ms**; snapshot patched with the saved rows |
| Queued silent reloads from change events after toast | two long tasks **1,171 ms** + **1,088 ms** | two long tasks about **1,160 ms** + **1,150 ms** | **0** duplicate reloads; the workspace's own save epoch is already applied |
| Ledger / list redraw, outbox and remaining UI work | about **0.4–0.5 s** (remainder to the 8.37 s toast after the measured write, mirror and reload parts) | about **0.4–0.5 s** | about **1.4 s** in short chunks of 57–257 ms after the write ends; no task over 257 ms |

For both saves the write itself and the extra full re-reads were the worst cost. The redraw was
not the multi-second cause: in the before runs the saving label stayed up while the writes and
reloads ran; after the fix the patched snapshot renders the new row and ledger count at the same
toast.

### What changed

1. **One verified write per save.** `StorageAdapter` gained optional bundle methods
   `saveCareLogWithAnimal(log, animal, mirrorSnapshot?)` and
   `saveBreedingWithTasks(breeding, animals, tasks, mirrorSnapshot?)`, implemented in
   `WebSqliteEntityWrites` as one locked write and one SQLite transaction using the same row
   writers (`upsertCareLogRow`, `upsertAnimalRow`, `upsertBreedingRow`, `upsertTaskRow`). The two
   actions use the bundle when present and keep the old calls as fallback for test adapters.
2. **Snapshot patch instead of full re-read.** The two actions pass the rows they just saved to
   `reloadFromAdapter(patch)`. `snapshotWritePatch.ts` inserts or replaces those rows in the
   open snapshot in the same collection order as the SQLite readers; pedigree caches and
   storage/vault status still refresh. The change listener now tracks the latest database epoch
   and skips a silent reload already covered by the applied save.
3. **Mirror without the synchronous row loop.** The action hands the adapter the patched
   snapshot as the rolling-mirror candidate. `withLockedWrite` uses it only when no other tab's
   write made the database stale; otherwise it falls back to the fresh database read. The
   rolling backup and fallback mirror still run on the same interval with the same snapshot
   shape, but no longer re-read every table inside the save.
4. **Pairing save body in one lazy chunk.** `logBreedingAction` moved from `useBreeding.ts` to
   `logBreedingActionLazy.ts`; `useBreeding.ts` keeps the same exported async wrapper and
   `await import('./logBreedingActionLazy')` on the first pairing save. `slicePorts.ts` exports
   `logBreedingExternalRuntime` so the lazy chunk imports one already-loaded entry module instead
   of adding a static edge to each boot chunk. No saved row, message or fallback changed.

No memory ceiling, storage budget, entry-chunk limit, keep-off file or prompt was changed.

### What remains (and what would need Kim)

The full-image write is still about 1.5 s for a 240 MiB database, plus read-back verify, because
the store keeps one SQLite image. That architectural cost was not removed, and the remaining
main-thread tail after the write is about 1.4 s in chunks of at most 257 ms. Getting below about
3.2 s on this stress-filled workspace would need a decision from Kim about changing the
single-image write/verify design; no such decision is needed for this fix.

## PART 2 — FOR AI / DEVELOPERS

### Red first, then green

- Added `src/hooks/__tests__/loadedStoreSaveWrites.test.ts` with two checks: the weigh-in
  saves care log and animal through one `saveCareLogWithAnimal` call and passes
  `{ careLogs, animals }` to `reloadFromAdapter`; the pairing saves breeding, quick parents and
  cascaded chores through one `saveBreedingWithTasks` call and passes `{ animals, breedings,
  tasks }` to `reloadFromAdapter`.
- Red on the pre-fix code (`fc3e775c1`): **2 failed, 0 passed** — both spies called 0 times
  (`AssertionError: expected "vi.fn()" to be called 1 times, but got 0 times`).
- Green after the fix: **2 passed**. Focused suites with this file,
  `careLogActions.test.ts`, `breeding.test.ts`, `snapshotReloadResiduals.test.ts` and
  `webSqliteEntityWrites.test.ts`: **62 passed**; `npx tsc --noEmit` exit 0.
- The browser cost itself is browser-only (OPFS write timing, main-thread long tasks); the unit
  test pins the single bundle write and patch arguments, while the timing proof above compares
  the two audit build stamps on the same loaded workspace.

### Files

- `src/hooks/workspaceStore/snapshotWritePatch.ts` — `SnapshotWritePatch` type and ordered
  upsert helper.
- `src/hooks/workspaceStore/logBreedingActionLazy.ts` — lazy pairing-save body loaded on the
  first pairing save, keeping it out of the boot closure.
- `src/hooks/workspaceStore/useCareLogActions.ts`, `useBreeding.ts`,
  `useBreedingAndTasks.ts`, `useSnapshotReload.ts`, `slicePorts.ts` — bundle write, patch
  reload, epoch de-duplication, adapter facade pass-through, and the
  `logBreedingExternalRuntime` helper bridge for the lazy chunk.
- `src/storage/storageAdapter.ts`, `webSqliteEntityWrites.ts`, `webSqliteAdapter.ts` — optional
  bundle methods and mirror-snapshot hand-off.
- `docs/knowledge/02-frontend.md` — `src/hooks/workspaceStore/` module count 63 -> 65 for the
  new helper and lazy pairing modules.

### Landing status and the budget gate

- First Merge Train queue (`queue-1797411736366-88c7b98`, commit `88c7b985f`) quarantined on a
  conflict in `docs/README.md`, `docs/agent/team/wire/INDEX.md` and `docs/agent/team/wire/bo.md`
  because `origin/main` advanced to `e214935f9` while it ran. Both sides' `README` rows and `bo`
  wire entries were kept, `npm run wire:index` rebuilt the index, and `origin/main` `e214935f9`
  was checked green (12/12 checks) before the single re-queue.
- Second queue (`queue-1797412307526-d70df01`, commit `d70df0142`) merged cleanly and failed the
  dev-preview bundle budget: boot closure `1219 KiB` exceeded the `1217 KiB` budget (boot max
  `1213` plus `4 KiB` allowance). Base `origin/main` `e214935f9` measured boot closure `1217 KiB`
  (`1,245,964 B`); on the same build direction this fix had added `1,347 B` to entry (`380,583 B`
  -> `381,930 B`) and `729 B` to `storage-sqlite` (`163,989 B` -> `164,718 B`), `2,076 B` of
  boot-closure growth.
- **Lazy split resolution (no ceiling change).** The pairing save body moved to
  `logBreedingActionLazy.ts` and is reached through `await import()` from the same
  `logBreedingAction` wrapper. `slicePorts.ts`'s `logBreedingExternalRuntime` bridge keeps the
  lazy chunk on one static edge (to the entry chunk) instead of five. Final dev-preview budget
  (`npm run verify:bundle-budget`): boot closure **`1,245,126 B` = 1216 KiB against 1217 KiB**
  (`1213 KiB` + `4 KiB` allowance, 1,082 B raw slack); entry chunk `index-wpRbukpi.js`
  **`379,017 B` against `380,928 B`** (372 KiB ceiling, 1,911 B under); `storage-sqlite`
  `164,718 B`; **115 chunks** against `116`; **131 precache entries** against `131`
  (`4,400 KiB` against `4,439 KiB`); **673 static edges** against `674`; boot 25 chunks against
  `29`; largest code chunk `371 KiB` against `373 KiB`. Keeper direction passed too: boot
  `1211 KiB` against `1213 KiB`, entry `377,991 B`, 108 chunks, 129 precache entries, 630 edges,
  largest `370 KiB`. All ceilings stayed unchanged; no check, message or guard was deleted.
- Final tip on `fix/slow-save-loaded-store` after the lazy split: `npx tsc --noEmit` exit 0;
  focused vitest run 10 files / **154 tests passed**; `npm run verify:bundle-budget` PASS for
  dev preview and keeper; dev-preview `verify:chunks` PASS; `verify:precache` does not exist as
  a script (precache counts are reported by `verify:chunks` / `verify:bundle-budget`).
- Browser numbers remain the measured after runs on `d2107dbe`: the lazy split changed only
  where the pairing body loads, not its writes, rows or toast words.

### Checks run

- `npx tsc --noEmit` exit 0.
- Focused vitest run: 10 files, 154 tests passed; earlier pre-compaction proof 5 files / 62 tests.
- `npm run build:audit` exit 0; after stamp `assets/index-BufnD04y.js` contains `d2107dbe`;
  before stamp `assets/index-BILQDf38.js` came from `fc3e775c`.
- Browser proof via Playwright on the preview build at 3027 with OPFS-write and long-task
  instrumentation; both saves on one loaded workspace with the same 252,055,552-byte image.
- `npm run verify:bundle-budget` final: PASS for dev preview (boot 1216 KiB / 1217 KiB) and
  keeper (boot 1211 KiB / 1213 KiB). Dev-preview `GITHUB_REPOSITORY=AskKim/A3-5
  DEV_PAGES_REPO=AskKim/A3-5 npm run verify:chunks`: PASS (115 chunks, 673 edges, precache 131
  entries, largest 371 KiB). `verify:precache` script not present; precache is checked inside
  `verify:chunks`.
