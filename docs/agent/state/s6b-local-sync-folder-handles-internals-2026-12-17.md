SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — M2 S6b localSyncFolderHandles internals harness (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Row S6b of `workorder-coverage-repo-sweep-3` needed a harness for the rest of
`src/storage/localSyncFolderHandles.ts`: the sync IndexedDB open and its settle guards, the
`settleOnFailure` write-transaction arms, the outbox append edge rows, the meta and saved-handle
reads, the read-failure report, and the folder configure, re-authorize and directory-write paths.
The harness file `src/storage/__tests__/localSyncFolderHandlesInternals.test.ts` had already landed
with 34 tests in `56376e501` (merged `9139299ff`) without the plan row being marked. This run kept
all 34, added one test to `src/storage/__tests__/localSyncFolderHandlesArms.test.ts` (now 7 tests)
for a reachable branch arm in the sync IndexedDB open error handler, and closed the row as `[DONE]`
with a fresh measured pair.

**Changed (tests and docs only, no source change):**

- The landed harness covers every named cluster without mocking the module under test; its switches
  sit at the browser and test-override edges (`indexedDB` open, `localStorage`,
  `window.showDirectoryPicker`, `setBackupSyncHandleForTest`).
- The 1 new test in `localSyncFolderHandlesArms.test.ts` stubs only `indexedDB.open`: an open request
  whose `onerror` fires with no `req.error` rejects with the plain `Sync IndexedDB error` message
  (line 185), the fallback the other open tests never reached.
- Every test asserts the keeper-facing answer: the write is refused with a clear message, a failed
  read answers `null` and is reported once, or a write still commits once.

**Measured pair:** `npx vitest run src/storage/__tests__ --coverage --coverage.include=src/storage/localSyncFolderHandles.ts`

- Before (current tree without `localSyncFolderHandlesInternals.test.ts` and without the new Arms
  test; 119 files, 1,173 tests): statements 93.93 (464/494), branches 86.04 (302/351), functions
  90.24 (74/82).
- After (120 files, 1,208 tests): statements 99.39 (491/494), branches 90.02 (316/351), functions
  100.00 (82/82).

**Stays dark, with the reason:**

- 171, the `if (settled) return` inside the 7 s sync IndexedDB open timer: every settle path clears
  the timer (`finishReject:184`, `onsuccess:231`, the upgrade catch and the open catch), so the
  timer callback never sees `settled`.
- 255, the `if (closed) return` in `withSyncIdb`'s `safeClose`: it has one caller in one `finally`,
  so it cannot run twice.
- 719, the no-handle return in `queryHandleReadWritePermission`: every caller
  (`getPersistedBackupSyncStatus`, `pushBackupPayloadToSyncFolder`,
  `resumePersistedDirectorySyncIfGranted`) checks `record.handle` before the call.

No fake test was written for any of them.

## PART 2 — FOR AI / DEVELOPERS

- **Row:** `docs/plans/workorder-coverage-repo-sweep-3.yaml` → `src/storage/localSyncFolderHandles.ts#internals`
  `M2 S6b`, now `[DONE]` with the measured pair and the three remaining dark lines. The three other
  split rows S7b, S7c and S8b stay `[TODO]` on purpose; `S1b`, `S2b`, `S4b`, `S5b` and `S6b` are
  `[DONE]` on 2026-12-17.
- **Test files:** `src/storage/__tests__/localSyncFolderHandlesInternals.test.ts` (34 tests, kept)
  and `src/storage/__tests__/localSyncFolderHandlesArms.test.ts` (7 tests, 1 added here). No mock
  of `localSyncFolderHandles.ts` itself.
- **COVERAGE.md:** an unreachable-arm row was added for 171, 255 and 719; the 50 MB and
  100,000-operation ceilings stay recorded as unreachable.
- **No other changes:** no source, gate, floor, budget, ceiling, prompt, deploy file, scorecard,
  `known-red-tests.json`, `AskKim/Pedigree`, `export/`, `import/`, `upload/` or `old/` file changed.
