SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M5 E6 (`browserProbes.ts`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M5 E6 of `workorder-coverage-repo-sweep-3` is done with no source change. A new proof suite,
`src/engine/__tests__/browserProbesArms.test.ts` (18 tests), drives each browser storage probe
through the three answers the row asked for: the API is absent, the API throws, and the API is
present. It also covers the remaining dark arms of the file: the error classifiers, IndexedDB
connection and transaction tracking with throwing edges, connection close, broadcast-channel
tracking and release, pending web-lock aborts, the foreground transfer lease, and the IndexedDB
OPFS dumper.

Measured with `npx vitest run src/engine/__tests__ --coverage
--coverage.include=src/engine/storage/browserProbes.ts` (17 files, 316 tests before; 18 files, 334
tests after): statements 58.52% (103/176) → 100.00% (176/176), branches 54.16% (52/96) → 100.00%
(96/96), functions 58.33% (21/36) → 100.00% (36/36), lines 62.04% (103/166) → 100.00% (166/166).
The row's quoted 18 dark at 89.8/81.3/86.1 came from the full suite, where storage tests also
exercise the probes; the focused engine run started lower. Nothing stays dark.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M5 E6 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/db62d0a873dd15155a680c55` from fresh `origin/main` `b1322ec2d`.
- **Changed files:** `src/engine/__tests__/browserProbesArms.test.ts` (new, 18 tests; no source file changed), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/agent/README.md`, `docs/README.md`, `docs/agent/state/coverage-sweep-3-m5-e6-2026-12-18.md`, plus the wire append and rebuilt index.
- **Fixture shapes:** the module under test stays real; stand-ins sit at the global edge only (`globalThis.localStorage`, `sessionStorage`, `indexedDB`, `navigator`, `BroadcastChannel`, `window`) and each test restores the saved property descriptors in `afterEach`. Absent means `undefined` (or no `window`), throwing means a throwing getter or a throwing method/constructor, present means a plain in-memory store, a factory-like object or a channel class.
- **Proof command:** `npx vitest run src/engine/__tests__ --coverage --coverage.include=src/engine/storage/browserProbes.ts`.
- **Measured pair:** statements 58.52 (103/176) to 100.00 (176/176), branches 54.16 (52/96) to 100.00 (96/96), functions 58.33 (21/36) to 100.00 (36/36), lines 62.04 (103/166) to 100.00 (166/166); 334 tests pass.
- **Remaining dark:** none — statements, branches, functions and lines all 100.00; no row added to `docs/agent/rules/COVERAGE.md`.
- **Checks:** focused suite and coverage run passed 334 tests; `npx tsc --noEmit` exits 0; wire and doc gates run before landing.
- **Landing:** committed the row, tests and docs, merged fresh `origin/main`, and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
