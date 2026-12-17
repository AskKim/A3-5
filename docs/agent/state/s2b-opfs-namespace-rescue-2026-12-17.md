SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — M2 S2b OPFS namespace rescue harness (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Row S2b of `workorder-coverage-repo-sweep-3` needed a harness for the rest of
`src/storage/opfsNamespaceAndCanary.ts`: the base64 fallback for a raw dump, the rescue dump and its
IndexedDB open, and three smaller guards. The harness file
`src/storage/__tests__/opfsNamespaceRescue.test.ts` had already landed with 23 tests in `0d874901f`
without the plan row being marked. This run kept all 23, added one test to
`src/storage/__tests__/opfsNamespaceArms.test.ts` for a reachable branch arm in the same rescue dump
reader, and closed the row as `[DONE]` with a fresh measured pair.

**Changed (tests, docs and generated plan counts; no hand-written source change):**

- Kept the 23 rescue tests and added one test to `opfsNamespaceArms.test.ts` (now 4 tests): a one-shot
  store whose `getAll()` result is not an array is treated as empty while the cursor store beside it
  is still dumped.
- The module under test is never mocked; the switches sit at its edges (`indexedDB.open`, the
  `Buffer`, `btoa`, `Blob` and `localStorage` globals, the OPFS root through
  `setOpfsRootResolverForTest`, and the module-level dumper callback through
  `triggerIndexedDbOpfsDump`).
- Every test asserts the keeper-facing answer: the rescue dump is readable JSON with the expected
  bytes, an unreadable store is skipped without losing the rest, and a failed rescue leaves no
  half-written file behind.

**Measured pair:** `npx vitest run src/storage/__tests__ --coverage --coverage.include=src/storage/opfsNamespaceAndCanary.ts`

- Before (without `opfsNamespaceRescue.test.ts`): statements 91.62 (459/501), branches 85.97
  (288/335), functions 90.63 (58/64).
- After (119 files, 1195 tests): statements 99.00 (496/501), branches 92.54 (310/335), functions
  98.44 (63/64).

**Stays dark, with the reason:** 135 (`recordOpfsPruneSyncWarning`'s `newCount <= 0` guard; both call
sites in `enforceVaultRetention` call it only with a positive count); 188 (`withOpfsNamespaceLock`'s
`prev.catch` callback; the stored promise never rejects); 208 (`measureUtf8ByteLength`'s
`return text.length`; needs both `Blob` and `TextEncoder` absent, but the OPFS write path itself
needs one of them); 852 (`streamRawStoresDumpToOpfs`'s empty-chunk guard; every chunk carries the
header, a store name, rows or closing braces); 1007 (the rescue IndexedDB open timeout's `settled`
guard; the timer is cleared on success or error).

## PART 2 — FOR AI / DEVELOPERS

- **Row:** `docs/plans/workorder-coverage-repo-sweep-3.yaml` → `src/storage/opfsNamespaceAndCanary.ts#rescue`
  `M2 S2b`, now `[DONE]` with the measured pair and the five remaining dark lines. The six other split
  rows stay `[TODO]` on purpose; `S1b` and `S2b` are `[DONE]` on 2026-12-17.
- **Test files:** `src/storage/__tests__/opfsNamespaceRescue.test.ts` (23 tests, landed in
  `0d874901f`) and `src/storage/__tests__/opfsNamespaceArms.test.ts` (4 tests, one added here). No mock
  of `opfsNamespaceAndCanary.ts` itself; fakes only at the edges named above.
- **Generated counts:** `docs/agent/state/REMAINING_WORK.md` and `src/app/adminPlanRunSummary.ts`
  were regenerated from the plan counts after the row moved to `[DONE]`; no hand-written source
  changed.
- **No other changes:** no gate, floor, budget, ceiling, prompt, deploy file, scorecard,
  `known-red-tests.json`, `AskKim/Pedigree`, `export/`, `import/`, `upload/` or `old/` file changed.
