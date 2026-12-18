SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — backlog healthReference coverage (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

`src/domain/healthReference.ts` is the next unlisted backlog file of
`docs/plans/workorder-coverage-repo-sweep-3.yaml`. Measured on fresh `origin/main` (`cb9bb09b1`)
before any new test, it had 18 dark statements, one dark function and 42 dark branch arms on the
domain suite. The new proof file `src/domain/__tests__/healthReferenceBacklog.test.ts` has 13 tests
and brings lines and functions to 100%, with 270 of 273 statements and 275 of 281 branch arms
covered. Three unreachable statements and six unreachable branch arms stay dark and are recorded
with their reasons in `docs/agent/rules/COVERAGE.md`. No production code changed.

**Changed (tests and docs only, no source change):**

- The module under test is never mocked. The tests call public exports with odd domain/URL text,
  malformed custom source lists, option objects, blank species names, tied PDF paths and invalid or
  missing vet-folder reminder dates.
- The new suite covers the empty host after stripping a scheme or `www.`, the hostname regex
  fallback when `URL` rejects, an invalid stored restricted domain, custom restricted ids and slug
  fallback, non-array and malformed preferred source lists, the ignored malformed suffix, empty
  allowed-language fallback, filter and species-link option defaults, the sparse meta object, empty
  PDF names, same-path PDF name tie-breaks, and reminders with an unreadable backup date, no
  configured date and a snooze on the never-acknowledged path.

**Measured pair:** `npx vitest run src/domain/__tests__ --coverage --coverage.include=src/domain/healthReference.ts --coverage.reportOnFailure=true`

- Before (249 files, 2,379 tests): statements 93.40 (255/273), branches 85.05 (239/281), functions
  97.91 (47/48), lines 97.51 (235/241).
- After (250 files, 2,392 tests): statements 98.90 (270/273), branches 97.86 (275/281), functions
  100.00 (48/48), lines 100.00 (241/241).

**Stays dark:** statements 509, 679 and 814; branch arms 444, 509, 679, 800, 814 and 1061; all are
recorded in `docs/agent/rules/COVERAGE.md` under the backlog healthReference residual arms.

## PART 2 — FOR AI / DEVELOPERS

- **Backlog item:** unlisted backlog file `src/domain/healthReference.ts` of
  `docs/plans/workorder-coverage-repo-sweep-3.yaml`. This run leaves every work-order row and claim
  alone, as the request says; no work-order row was marked.
- **Test file:** `src/domain/__tests__/healthReferenceBacklog.test.ts` (13 tests). No mock of
  `healthReference.ts`; the tests use real public calls and plain inputs.
- **COVERAGE.md:** residual-arms section added before the closing "Why these are kept rather than
  deleted" note; no existing row touched.
- **Landing:** through the Merge Train on a `queue-*` branch created from a fresh merge of
  `origin/main`.
- **No other changes:** no source, gate, floor, budget, ceiling, prompt, deploy file, scorecard,
  `known-red-tests.json`, `AskKim/Pedigree`, `export/`, `import/`, `upload/` or `old/` file changed.
