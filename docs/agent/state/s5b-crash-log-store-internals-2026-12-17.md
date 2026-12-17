SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — M2 S5b crashLogStore internals harness (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Row S5b of `workorder-coverage-repo-sweep-3` needed a harness for the rest of
`src/storage/crashLogStore.ts`: the diagnostics IndexedDB open that never answers, is blocked, or has a
failing upgrade; the non-sticky toast timer; the ring read with no localStorage; the four logger
self-failure catch arms; and the VersionError dump trigger. The harness file
`src/storage/__tests__/crashLogStoreInternals.test.ts` had already landed with 18 tests without the
plan row being marked. This run kept all 18, added 3 tests to
`src/storage/__tests__/crashLogStoreArms.test.ts` for the late open events (a blocked or error event
after the database already opened, and a database that answers after the open was blocked and whose
close throws), and closed the row as `[DONE]` with a fresh measured pair.

**Changed (tests and docs only, no source change):**

- `crashLogStoreInternals.test.ts` already covered the open timeout (real 6 s wait, own `it` with a
  20 s budget), `onblocked`, the upgrade error with its dump, the VersionError dump, a plain open
  error, an `open()` that throws, the ring read with no localStorage, and the logger self-failure
  catch arms for persist, prune, read, cursor error and clear.
- The 3 new tests in `crashLogStoreArms.test.ts` load a fresh module and stub only the browser edge
  (`indexedDB`, `localStorage`):
  - a `blocked` event after `onsuccess` is ignored and the entry is still saved (745);
  - an `onsuccess` after `onblocked` still closes the late database, even when `close()` throws, and
    the keeper gets the blocked-open report (752-757);
  - an `onerror` after `onsuccess` is ignored and the entry is still saved (768).
- Every test asserts the keeper-facing answer: the save holds, the blocked report names the block,
  or the self-failure line names the failed store operation.

**Measured pair:** `npx vitest run src/storage/__tests__ --coverage --coverage.include=src/storage/crashLogStore.ts`

- Before (current tree without `crashLogStoreInternals.test.ts` and without the 3 new Arms tests;
  119 files, 1,185 tests): statements 93.44 (442/473), branches 86.98 (254/292), functions 91.66
  (66/72).
- After (120 files, 1,207 tests): statements 99.36 (470/473), branches 90.75 (265/292), functions
  100.00 (72/72).

**Stays dark, with the reason:**

- 712-713, the `IndexedDB unavailable` rejection inside `openLogsIdbNamed`: all four callers of
  `openLogsIdb()` (`persistEntryToIdb:785`, `pruneExpiredDiagnosticLogs:852`,
  `listDiagnosticLogs:912`, `clearAllDiagnosticLogs:1000`) check `getSafeIndexedDb()` immediately
  before the call, so the inner guard needs the browser global to flip between two synchronous reads.
- 717, the `if (settled) return` inside the 6 s open timer: every settle path clears the timer
  (`onblocked:747`, `onsuccess:760`, `onerror:769`, `catch:777`, upgrade error:739), so the timer
  never fires after the open has settled.

## PART 2 — FOR AI / DEVELOPERS

- **Row:** `docs/plans/workorder-coverage-repo-sweep-3.yaml` → `src/storage/crashLogStore.ts#internals`
  `M2 S5b`, now `[DONE]` with the measured pair and the three remaining dark lines. The four other
  split rows S6b, S7b, S7c and S8b stay `[TODO]` on purpose; `S1b`, `S2b`, `S4b` and `S5b` are
  `[DONE]` on 2026-12-17.
- **Test files:** `src/storage/__tests__/crashLogStoreInternals.test.ts` (18 tests, kept) and
  `src/storage/__tests__/crashLogStoreArms.test.ts` (9 tests, 3 added here). No mock of
  `crashLogStore.ts` itself; switches sit at the browser edge.
- **COVERAGE.md:** the unreachable-arm row for the old `blocked` and 6 s timeout lines was replaced
  with the current 712-713 and 717 guards; the timeout and blocked paths are now covered.
- **No other changes:** no source, gate, floor, budget, ceiling, prompt, deploy file, scorecard,
  `known-red-tests.json`, `AskKim/Pedigree`, `export/`, `import/`, `upload/` or `old/` file changed.
