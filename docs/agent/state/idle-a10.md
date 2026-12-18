SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — idle job A10 (delete and restore counts)

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

This page is the state of one idle job, so another assistant can pick it up cold. The job measured
what a keeper is told and what the store holds when an animal is deleted or a backup is restored, and
wrote one page about it. The page is done and waits for the owner. Two of its findings are app
behaviour and need Kim's word before anyone changes code. The branch is pushed and not landed,
because the owner holds the merge train.

## PART 2 — FOR AI / DEVELOPERS

Pick this up cold with nothing but this page.

### The chat and the job

- Chat: Freebuff, branch `freebuff/0b498950ca2290b2438afa9d`, cut from `main` at `bc253bca1`.
- Job: `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`), Tier A item 10 — "Delete and restore at each step. Done when
  the file shows the counts a keeper is shown beside the counts that are true."
- Tier A: no code, no gate, one file.

## What is done

- The page is written: `AskKim/buffy` `audits/DELETE_RESTORE_COUNTS_2026-12-14.md` (both halves, SPDX, stamp).
- Measurements were taken on 2026-12-14 with a temporary vitest harness driving the real
  `useWorkspaceStore` over `src/hooks/__tests__/support/memoryStorageAdapter.ts`, seeded with
  `makeCompactSampleSnapshot()`. The harness was deleted after the run (Tier A adds no files);
  the recipe is in PART 2 of the page. Last run: `npx vitest run src/hooks/__tests__/zzDeleteRestoreCounts.measure.test.tsx`.
- `docs/README.md` has one new row for the page (Read this first table).
- Four findings recorded on the page: DEL-COUNT-1 (a delete leaves a counted, listed row),
  DEL-COUNT-2 (that row restores to Active as an empty animal), DEL-COUNT-3 (restore sentences count
  every species and archived rows), DEL-COUNT-4 (a post-delete backup restores the marker, not the
  animal).

## What is in flight

- Nothing. The work is written and gated; the branch is pushed at `cfa1ce8ac` (plus one wording
  follow-up), no landing attempted.

## What waits on whom

- Kim: the owner holds the merge train, so this branch waits for the owner's landing order. Do not run
  `npm run land`.
- Kim: DEL-COUNT-1 and DEL-COUNT-2 are app behaviour, not wording, so they become a Tier B job only
  when she says the marker should leave the herd counts and the Archived list. DEL-COUNT-3 and -4 are
  wording decisions (what "animals" counts).
- The wire entry is not written: this chat has no roster name from bea/bo/terry/jamie/frank/casey.

## Files touched

- `AskKim/buffy` `audits/DELETE_RESTORE_COUNTS_2026-12-14.md` (new)
- `docs/README.md` (one row)
- `docs/agent/state/idle-a10.md` (this page)

## Next exact step

Read `AskKim/buffy` `audits/DELETE_RESTORE_COUNTS_2026-12-14.md` PART 2, "The defects this job proved". If Kim
says the marker must leave the herd counts, write `docs/plans/workorder-delete-marker-counts.yaml`
with a failing check first: after `deleteAnimalsBatch([id])`, `countHerdFilterTabCounts(...).archivedCount`
and the pulse total both fall by one, and `filterAndSortHerdAnimals({statusFilter: 'Archived'})` does
not contain the id. Then the fix in `src/domain/models/helpers.ts` / `src/components/herd/herdSelectors.ts`,
and a second check that `archiveAnimals([deletedId], false)` keeps `archived: true`.
