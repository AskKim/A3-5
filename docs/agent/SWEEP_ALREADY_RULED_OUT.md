SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Sweep ledger — what the storage campaign already ruled out

## PART 1 — FOR HUMANS

Several sweeps have gone over the storage layer — the worker that keeps writing off the main thread,
the SQLite and IndexedDB adapters, the photo read/write paths and the pure list utilities — and most
of what they found was not a defect. This page is the written result, so the next sweep does not
spend another cycle re-proving the same clean surfaces. It names each surface, the check that was
actually run, and what came back.

Read it before re-reading `sqliteSnapshotReaders.ts` end to end. Add to it whenever a sweep rules a
surface out; delete a row only when the code it names has changed shape.

## PART 2 — FOR AI / DEVELOPERS

**Last-Edited:** 2026-12-02 (sweep tip `4e191c53`)

Every row below was produced by running code on the tip named in the row, not by reading and hoping.
A row that says "reviewed" was read line by line with the specific arm in mind; a row that says a
count was measured comes from a probe that was deleted after it printed that count. When the code
under a row changes, the row is stale: re-run the check rather than trusting it.

### Landed from this campaign

| Id | What it fixed |
| --- | --- |
| IMP-575 | A metadata-only save keeps the tag and receipt photo previews. |
| IMP-576 | A timed-out background job rejects instead of hanging forever. |
| IMP-578 | The receipt batch reader keeps one id-only path. |
| IMP-579 | A lightweight read refuses a preview over `MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS`. |

The suite beside each fix is the witness: `src/storage/__tests__/tagAndReceiptThumbnailPreserved.test.ts`,
`workerTimeoutRejectsJob.test.ts`, `webSqlitePhotoReads.test.ts` and
`lightweightSnapshotThumbnailCap.test.ts`. Each was shown failing with its fix reverted.

### Ruled out, with the check that ruled it out

| Surface | Check actually run | Result |
| --- | --- | --- |
| Lightweight read column parity | Parsed every `CREATE TABLE` in `src/storage/sqliteSchema.ts` and diffed its columns against each `lightweightPhotos` SELECT list in `src/storage/sqliteSnapshotReaders.ts` | No column missing for `animal_photos`, `feed_batches` or `ledger_entries`; the light read loses no mapped field it is meant to keep |
| Full vs lightweight mapping parity | Inserted one row per table with a distinct value in every column, then deep-diffed the mapped objects from `readSnapshotFromDatabase(db, {}, …)` against `(db, { lightweightPhotos: true }, …)` | Zero differences outside the three by-design `dataUrl` blanks; `thumbnailDataUrl` agrees in both reads |
| `computeVirtualWindow` | Compared against an independent reference over item counts 0–40 × viewports 240/480/720/1200 × scroll offsets 0/37/500/5000 | Every in-range case agrees; the only divergences are past-the-end and short-list fallbacks, where the function deliberately returns the whole list |
| `stepEnabledComboboxIndex` / `clampComboboxIndex` | Every index from −1 to total+1 for totals 0–5, both keys | Always inside `[-1, total)`; the all-disabled and empty-list arms return −1 |
| `selectExportedOperationsToTrim` (`src/storage/localSyncChannels.ts`) | Property check on a mixed local/peer outbox | Returns only local operations at or below `exportedUpTo`, sorted, never more than `overflow`; `overflow ≤ 0` returns `[]` |
| Off-thread worker job lifecycle (`src/storage/offThreadWorkerClient.ts`) | Reviewed every arm: timeout, idle terminate, `postMessage` failure, synchronous fallback | A timed-out job rejects once and is not re-queued; the "delete the job first" trap the comment names is absent |
| IDB connection tracking (`src/engine/storage/browserProbes.ts`) | Reviewed `trackActiveIdbConnection`, `closeTrackedDb`, `trackActiveIdbTransaction` | Every teardown path untracks *and* closes; no connection is left in `activeIdbConnections` after close |
| Entity writers vs a lightweight-hydrated row | Read the preview guards in `upsertAnimalPhotoRow`, `upsertFeedBatchRow`, `upsertLedgerEntryRow` | All three refill a blanked column from the stored row; only those three tables carry an image the snapshot can blank |
| Photo readers | Ran the sanitisation probe for `animal_photos` readers | Previews are sanitised on read; nothing to change |
| Plan rows point at code | Resolved the first field of every step row across `docs/plans/*.yaml` against the tree | 51 rows; the 9 that do not resolve name files the plan intends to create (`scripts/verify-zero-coverage.ts`, four planned test files), a `registry-part-*.ts` wildcard and the `verify` command — no stale anchor |
| Zoom focal math (`zoomFocalPoint`) | Round-trip against a moving-content model | The drift the first model showed was the model's constant-height assumption, not the code |

### Open leads — not defects yet

These are the places a later sweep should point at first, with what would settle each one. None of
them is provable without an argument this campaign has not made.

- `allocateNextLogicalCounter` (`src/storage/localSyncChannels.ts`) returns `Date.now()` when storage
  is unavailable and a small counter when it is empty. A counter that fell from a timestamp to `1`
  while the exported watermark stayed at the timestamp would let the outbox trim drop unexported
  work — it needs a reachable sequence (site data evicted mid-session, outbox over its cap, delta
  written before and after) before it is a bug.
- `finiteNonNeg(raw, fallback)` in `src/storage/sqliteRowMappers.ts` returns the fallback for a
  negative stored value. Every caller seen passes `0`; a caller passing anything else would turn a
  corrupt negative into that number, so audit call sites before adding one.
- Archive/restore round trips (`archiveAndImportWorker`) and OPFS salvage/prune arms are covered by
  tests but have not been property-checked against a hand-built corrupt vault.
- Chunk and precache budgets move whenever prose is added to a record; re-record only the budgets the
  real growth needs, never to make a red check green.

### How to re-verify the ledger's own claims

```bash
npm run verify:improvements   # the four records above must still be listed and intact
npm run verify:entries        # every entry's claim token still pairs with its claim
npm run verify:gates          # no gate regressed while a row was re-worded
npx vitest run src/storage/__tests__/lightweightSnapshotThumbnailCap.test.ts \
  src/storage/__tests__/tagAndReceiptThumbnailPreserved.test.ts \
  src/storage/__tests__/workerTimeoutRejectsJob.test.ts
```

### A merge can strip a record — check the objects, not the worktree

A sibling merge landed on top of a green tip and dropped an entry, its prose and its rationale keys
while the claim and the fix survived. The tripwire therefore reads `origin/main`'s objects directly:

```bash
git show origin/main:src/storage/offThreadWorkerClient.ts | grep -c 'Do NOT delete this job first'
git show origin/main:src/storage/sqliteRowWriters.ts | grep -c thumbBlanked        # must be 6
git show origin/main:src/storage/sqliteSnapshotReaders.ts | grep -c 'CASE WHEN (CASE WHEN length(thumbnail_data_url)'
git ls-tree --name-only origin/main src/domain/improvements/entries/ | grep -cE 'imp-57[5689]'
git show origin/main:src/domain/improvements/rationales.ts | grep -cE 'IMP-57[5689]#'   # two per entry
```

Restore a stripped record from the commit that landed it
(`git checkout <landing-commit> -- src/domain/improvements/entries/<id>.ts src/domain/improvements/prose/<id>.ts`,
then re-add its rationale keys and run `npm run regen:entries`) rather than re-deriving its text.
