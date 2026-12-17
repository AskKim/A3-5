SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — M2 S4b SQLite IndexedDB dump arms harness (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Row S4b of `workorder-coverage-repo-sweep-3` needed a harness for the three open-failure dump arms
of `src/storage/sqliteIdbPersistence.ts`: the open timeout, an upgrade that throws, a plain or
versioned open error, and the fallback-mirror delete after a quota retry. The harness file
`src/storage/__tests__/sqliteIdbPersistenceDumps.test.ts` had already landed with 9 tests in
`51d74aa54` without the plan row being marked. This run kept all 9, added one test to
`src/storage/__tests__/sqliteIdbPersistenceArms.test.ts` for a reachable branch arm in the open
error handler, and closed the row as `[DONE]` with a fresh measured pair.

**Changed (tests and docs only, no source change):**

- Added one test to `sqliteIdbPersistenceArms.test.ts` (now 6 tests): an open request whose `onerror`
  fires with no `req.error` uses the plain "IndexedDB open failed." fallback message (line 92).
- The module under test is never mocked; the switches sit at its edges (`indexedDB.open`, and the
  `caches` and `navigator.serviceWorker` globals). The landed harness scripts `indexedDB.open()` one
  step per call: a request that never answers, an upgrade on a result that throws, a `VersionError`,
  a plain error, an `open` that throws, a store whose delete transaction fails, and a quota-refused
  write whose retry drops the fallback mirror. The rescue dump opens the database with no version,
  so that call is answered with a plain error; the dump gives up quietly.
- The timeout arm costs a real 8 s wait, so it has its own `it` with a 15 s budget and no fake
  timers.
- Every test asserts the keeper-facing answer: the read or delete rejects with a clear message, or
  resolves done because the row is gone either way.

**Measured pair:** `npx vitest run src/storage/__tests__ --coverage --coverage.include=src/storage/sqliteIdbPersistence.ts`

- Before (current tree without `sqliteIdbPersistenceDumps.test.ts`): statements 90.63 (116/128),
  branches 88.89 (32/36), functions 76.47 (26/34).
- After (120 files, 1,203 tests): statements 100.00 (128/128), branches 100.00 (36/36), functions
  94.12 (32/34).

**Stays dark, with the reason:** the two `() => {}` rejection callbacks at lines 78 and 97 after
the rescue dump calls. `dumpIndexedDbDatabaseToOpfs` catches its own errors and resolves `null`
(`src/storage/opfsNamespaceAndCanary.ts:1063-1070`), so its promise never rejects and the callbacks
cannot run. No fake test was written for them.

## PART 2 — FOR AI / DEVELOPERS

- **Row:** `docs/plans/workorder-coverage-repo-sweep-3.yaml` → `src/storage/sqliteIdbPersistence.ts#internals`
  `M2 S4b`, now `[DONE]` with the measured pair and the two remaining dark functions. The five other
  split rows S5b, S6b, S7b, S7c and S8b stay `[TODO]` on purpose; `S1b`, `S2b` and `S4b` are `[DONE]`
  on 2026-12-17.
- **Test files:** `src/storage/__tests__/sqliteIdbPersistenceDumps.test.ts` (9 tests, landed in
  `51d74aa54`) and `src/storage/__tests__/sqliteIdbPersistenceArms.test.ts` (6 tests, one added
  here). No mock of `sqliteIdbPersistence.ts` itself.
- **No other changes:** no source, gate, floor, budget, ceiling, prompt, deploy file, scorecard,
  `known-red-tests.json`, `AskKim/Pedigree`, `export/`, `import/`, `upload/` or `old/` file changed.
