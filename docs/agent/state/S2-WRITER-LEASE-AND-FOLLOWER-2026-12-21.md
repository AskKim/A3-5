SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — S2 writer lease and read-only follower, 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `S2`, row in `AskKim/staging` `plans/handoff-opfs-sahpool-hardening.yaml` (`src/engine/storage/crossTabSync.ts` + `src/engine/storage/resilientStorageAdapter.ts` + `src/storage/webSqliteAdapter.ts`).

## PART 1 — FOR HUMANS

### What changed

One tab per origin now holds a lifetime writer lease through
`navigator.locks.request(lockName, { ifAvailable: true })`. The winner keeps the lock until the tab
unloads and opens the SQLite OPFS SAH pool through the existing probe-gated loader. A loser returns
`null` at once, becomes a read-only follower over the whole-image snapshot ladder, and queues a
normal lock request that promotes it when the leader tab closes. A follower never calls the pool
loader. Writes from a follower do not reach storage and do not throw; the follower shows one quiet
line, "Another tab is saving. This tab is read-only." as `role="status"`, never an error
alert. Where Web Locks are absent or refuse the request, the current tab is the writer on today's
single-tab path and the pool is not attempted.

The adapter ladder keeps its fallback order: iOS native storage first, then (for a writer with Web
Locks) the OPFS SAH pool, then OPFS, sql.js over IndexedDB, native bridge, and memory. The role
decision wraps the existing candidates; it does not reorder them. `WebSqliteAdapter` skips
`persistToDiskLocked` when its backing store is a read-only follower and reports the same quiet line.
`StorageWarningBanner` renders that line as a status, while the existing warning kinds stay alerts.

### Proof

- Focused `writerLeaseFollower.test.ts` 5/5 pass: two-context lease with one writer and one follower
  that returns `null` at once; leader release promotes the waiting tab and calls `onPromoted`; absent
  and rejecting Web Locks fall back to a writer; a released follower is not promoted; the two-tab
  ladder calls the pool loader once and the follower shows the quiet line; a promoted follower opens
  the pool.
- `storageWarningBanner.render.test.tsx` 7/7 pass, including the follower line as `role="status"`
  with no `role="alert"`.
- `webSqliteAdapterInternals.test.ts` 25/25 pass, including the follower backing store skipping the
  save and showing the quiet line once.
- `npx tsc --noEmit` pass; `npm run verify:gates` pass; `npm run build` pass;
  `npm run verify:chunks` pass; `npm run verify:bundle-budget` pass in both directions;
  `git diff --check` clean; preflight lint, preflight generator and landing-tree pass.
- `npm run verify:coverage` ran before the second merge of newer `origin/main`: 9,796 tests passed
  and 1 unrelated test failed (`src/native/releaseSweepFreshness.test.ts`, a truncated stdout JSON
  parse from `preflight-state.mjs`). That test also failed on fresh `origin/main` at the start of
  the run; newer `origin/main` changed `preflight-state.mjs`, and after merging it that file passes
  8/8. No S2 file or test failed, and the test was not edited.

### Ceilings and placement

No gate, ceiling or budget value was raised. On the merged tree keeper boot is 1,241,925 B against
the unchanged 1,242,112 B ceiling (187 B headroom); precache is 127 entries / 4625 KiB against
133 / 4639 KiB; chunks are 107 / 627 static edges / 0 cycles / largest 369 KiB. The banner keeps its existing look through two rules in `src/index.css` so the keeper
boot byte ceiling did not move. `vite.config.ts` keeps the `storage-sync` chunk group unchanged and
adds a small build plugin that drops the sqlite-wasm async-proxy asset when no emitted chunk
references it (the lazy driver chunk is still tree-shaken in this build), plus precache ignores for
the lazy driver's emitted `sqlite3-*.wasm` and async-proxy assets. Both the dev-preview and keeper
bundle budgets pass with no ceiling move.

## PART 2 — FOR AI / DEVELOPERS

- **Changed:** `src/engine/storage/crossTabSync.ts` (`acquireWriterLease`, `FOLLOWER_SAVING_LINE`,
  `WriterLease`), `src/engine/storage/browserProbes.ts` (`SafeWebLocksApi` `ifAvailable` and lock
  argument), `src/engine/storage/storageAdapter.interface.ts` (optional follower members),
  `src/engine/storage/resilientStorageAdapter.ts` (`FollowerStorageAdapter`, `writerLeaseLockName`,
  role-gated pool attempt and candidate wrapping), `src/engine/storage/storageWatch.ts` (quiet
  `follower` kind and text), `src/components/StorageWarningBanner.tsx` (quiet status branch),
  `src/index.css` (shared warning strip rules), `src/storage/webSqliteAdapter.ts` (follower save
  skip), `vite.config.ts` (precache ignore for the lazy wasm/proxy assets and a plugin dropping
  an unreferenced sqlite-wasm proxy asset),
  `src/components/__tests__/storageWarningBanner.render.test.tsx`,
  `src/storage/__tests__/webSqliteAdapterInternals.test.ts`, `KNOWLEDGE_BASE.md`.
- **New:** `src/engine/storage/__tests__/writerLeaseFollower.test.ts`.
- **Not touched:** `src/App.tsx`, the `vite.config.ts` `storage-sync` chunk group, `release.yml`,
  `deploy-pages.yml`, live deploy, `AskKim/Pedigree`, any gate list, ceiling or budget value,
  `prompts/master_system_prompt.md`.
- **Staging / wire:** S2 row marked `[DONE]` on `AskKim/staging`; chat wire line appended.
