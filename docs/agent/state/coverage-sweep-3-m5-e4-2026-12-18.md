SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M5 E4 (`lifecycleCoordinator.ts`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M5 E4 of `workorder-coverage-repo-sweep-3` is done with no source change. The row asked to cover
start before start, stop before start and a stop during a pending start, but this coordinator has no
start or stop functions — it pauses and releases work when the app goes hidden. A new proof suite,
`src/engine/__tests__/lifecycleCoordinatorArms.test.ts` (11 tests), covers the real dark arms:
the visibility and pause checks at module load and after the yield, the paused-job subscribers and
resume paths, resource release on hidden and pagehide when the edge probes or listeners fail, the
foreground-transfer lease that defers release, and minor-job auto-resume on foreground return.

Measured with `npx vitest run src/engine/__tests__ --coverage
--coverage.include=src/engine/storage/lifecycleCoordinator.ts --coverage.reportOnFailure=true`
(15 files, 279 tests before; 16 files, 290 tests after): statements 55.00% (55/100) → 100.00%
(100/100), branches 40.38% (21/52) → 100.00% (52/52), functions 29.62% (8/27) → 100.00% (27/27),
lines 55.55% (55/99) → 100.00% (99/99). The row's quoted 80.0/78.8/59.3 came from the full suite,
where the storage wrapper tests also exercise the coordinator; the focused engine run started lower.
Nothing stays dark.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M5 E4 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/f89fd43af8420abe2fac4a2a` from `66be87a1f`.
- **Changed files:** `src/engine/__tests__/lifecycleCoordinatorArms.test.ts` (new, 11 tests; no source file changed), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/agent/README.md`, `docs/README.md`, `docs/agent/state/coverage-sweep-3-m5-e4-2026-12-18.md`, plus the wire append and rebuilt index.
- **Fixture shapes:** stand-ins at the two module edges only: `./browserProbes` (foreground transfer lease flag, abort/IDB/BroadcastChannel release calls that throw, reset counter) and `./opfsStream` (flush/release calls that resolve, reject or throw synchronously). The module under test stays real; document visibility is stubbed at the global edge and re-imported with `vi.resetModules()` for the hidden and throwing-document module-load arms.
- **Proof command:** `npx vitest run src/engine/__tests__ --coverage --coverage.include=src/engine/storage/lifecycleCoordinator.ts --coverage.reportOnFailure=true`.
- **Remaining dark:** none — statements, branches, functions and lines all 100.00; no row added to `docs/agent/rules/COVERAGE.md`.
- **Landing:** committed the row, tests and docs, merged fresh `origin/main`, and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
