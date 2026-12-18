SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — M3 H2 useBreeding branch arms (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row H2 of `workorder-coverage-repo-sweep-3` named `src/hooks/workspaceStore/useBreeding.ts`.
The row asked for a pairing refused for a related pair and a due-date nudge whose target had
already passed, but this file has neither: those cases live in the breeding screens and date
rules. The row was wrong-shaped. The dark remainder here was branch-only, so this run extended
`src/hooks/__tests__/breeding.test.ts` with 17 tests (44 total) and closed the real arms. No
source file changed and the module under test is never mocked.

**Changed (tests and docs only):**

- `breeding.test.ts` now covers the blank owner and breeder fallbacks in both kit planners,
  the update-only and stillborn-only kit branches, every optional outcome field on a litter
  save, the shift flag on a weaned outcome and when no chore is stale, the cleared, shifted and
  stillborn plurals, the unreadable palpation result guard, the weaned and birth date
  fallbacks, and the never-called `saveImportedBreedings` hook surface (empty and two records).
- Each test asserts the saved record, the chores, or the keeper-facing message.

**Measured pair:** `npx vitest run src/hooks/__tests__ --coverage --coverage.include=src/hooks/workspaceStore/useBreeding.ts`

- Before (current tree, 110 files, 1,305 tests): statements 97.22 (245/252), branches 82.11
  (156/190), functions 94.87 (37/39), lines 97.82.
- After (110 files, 1,319 tests): statements 100.00 (252/252), branches 99.47 (189/190),
  functions 100.00 (39/39), lines 100.00.

**Stays dark, with the reason:**

- 260, the `?? 1` fallback arm on `kit._rev` in `updateBreedingOutcomeAction`: every kit comes
  from `planLitterKitRecords` or `planLitterStillbornRecords`, and both always set a numeric
  `_rev` (`1` for a new kit, `kitRev` from `nextEntityRev` for an updated one).

The Google Calendar queue arms and the personal-message plurals that `COVERAGE_DARK_LINES.md`
records as unreachable were left untouched.

## PART 2 — FOR AI / DEVELOPERS

- **Row:** `docs/plans/workorder-coverage-repo-sweep-3.yaml` → `src/hooks/workspaceStore/useBreeding.ts`
  `M3 H2`, now `[DONE]` with the measured pair and the one remaining dark branch arm.
- **Test file:** `src/hooks/__tests__/breeding.test.ts` (44 tests, 17 added; jsdom header and
  `renderHook` added for `useBreeding`). No mock of `useBreeding.ts`.
- **COVERAGE.md:** added the line 260 unreachable-arm row under the third repo-wide sweep.
- **No other changes:** no source, floor, gate, budget, ceiling, prompt, deploy file, scorecard
  or `AskKim/Pedigree` file changed.
