SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — M2 S8b vetDocsFolder internals harness (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row S8b of `workorder-coverage-repo-sweep-3` named the rest of `src/storage/vetDocsFolder.ts`: the
picker path (no picker, read permission refused, the keeper cancels), connect/reauthorize/refresh/
disconnect with no saved handle or no note, the wiki-source add/update arms and the blocked
`localStorage` writes, and two folder-walk arms. The harness file
`src/storage/__tests__/vetDocsFolderInternals.test.ts` had already landed with 18 tests in
`56376e501` (merged `9139299ff`) without the plan row being marked. It already covers every
reachable statement the row named. This run kept it and the 19 tests in
`vetDocsFolderBranches.test.ts`, extended `src/storage/__tests__/vetDocsFolderArms.test.ts` from
5 to 11 tests for the remaining reachable branch arms, and closed the row as `[DONE]` with a
fresh measured pair.

**Changed (tests and docs only, no source change):**

- The landed harness covers the picker throw (no `window`, no `showDirectoryPicker`), a picked
  handle with read permission denied, a cancelled picker, a picked blank name, `reauthorize` with
  nothing saved, `refresh` after a lost permission, `disconnect` with no location note, the
  wiki-source add/update arms and blocked-`localStorage` writes, and an unlistable root folder.
  Its switches sit at the browser and test-override edges (`window.showDirectoryPicker`,
  `localStorage`, `setVetDocsHandleForTest`); the module under test is never mocked.
- The 6 new Arms tests cover: a picked folder that exposes no `requestPermission` and has a blank
  name (default `Veterinary PDFs`); a saved folder reauthorized with no `requestPermission`; the
  three wiki-source writes and a language change when there is no `localStorage` at all; a
  restricted source named by its domain and a preferred source named by its domain or suffix; a
  stored preferred source whose legacy id differs from the new slug (merged into one entry); and
  PDF entries whose file handles cannot report size or last-modified time (kept with zeroes).
- Every test asserts the keeper-facing answer: the folder connects or rescans, the wiki source
  list keeps the new entry, or the PDF entry is still listed with safe metadata defaults.

**Measured pair:** `npx vitest run src/storage/__tests__ --coverage --coverage.include=src/storage/vetDocsFolder.ts --coverage.reportOnFailure`

The exact command without `--coverage.reportOnFailure` exits 1 and prints no coverage table on
this tree, because one unrelated test on main, `storageBacklogResiduals.test.ts:1003`, fails in
this environment (it fails alone too). The added flag prints the coverage summary despite that
failure.

- Before (current tree without this run's 6 new Arms tests; 121 files, 1,213 tests, 1 failed):
  statements 99.02 (306/309), branches 88.63 (195/220), functions 100.00 (54/54), lines 99.31
  (288/290).
- After (121 files, 1,219 tests, 1 failed): statements 99.02 (306/309), branches 94.54 (208/220),
  functions 100.00 (54/54), lines 99.31 (288/290).

**Stays dark, with the reason:**

- 502, the `if (entry.kind !== 'directory') return null` in `asSubdirectoryHandle`: its only caller
  (line 540) runs inside `if (handle.kind === 'directory')`, so the non-directory arm cannot fire.
- 524-525, the `entries.length >= maxEntries` guard at the top of `visit`: the loop-head cap check
  (530-533) breaks before any recursive `visit` call once the list is full, so a recursive call
  always enters under the cap (the initial call starts at 0 against a minimum cap of 1).

No fake test was written for any of them.

## PART 2 — FOR AI / DEVELOPERS

- **Row:** `docs/plans/workorder-coverage-repo-sweep-3.yaml` → `src/storage/vetDocsFolder.ts#internals`
  `M2 S8b`, now `[DONE]` with the measured pair and the three remaining dark statements. The two
  other split rows S7b and S7c stay `[TODO]` on purpose.
- **Test files:** `src/storage/__tests__/vetDocsFolderInternals.test.ts` (18 tests, kept),
  `src/storage/__tests__/vetDocsFolderBranches.test.ts` (19 tests, kept),
  `src/storage/__tests__/vetDocsFolder.test.ts` (5 tests, kept) and
  `src/storage/__tests__/vetDocsFolderArms.test.ts` (11 tests, 6 added here, commit `fb83c41cf`).
  No mock of `vetDocsFolder.ts` itself.
- **COVERAGE.md:** an unreachable-arm row was added for lines 502 and 524-525.
- **No other changes:** no source, gate, floor, budget, ceiling, prompt, deploy file, scorecard,
  `known-red-tests.json`, `AskKim/Pedigree`, `export/`, `import/`, `upload/` or `old/` file changed.
