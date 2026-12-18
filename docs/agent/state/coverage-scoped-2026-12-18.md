SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — scoped coverage on each push, 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Kim asked to greatly reduce how often the whole repo runs coverage. If coverage must run on every
merge, it should run only on the pieces that match the change.

The CI push/pull-request coverage step now runs every test file, as before, but measures coverage
only for the `src/` source files that changed against the previous main. When a change touches no
source file (docs or tests only), coverage is not collected at all. The full suite still runs and
still writes the report the red-test baseline gate reads. No coverage threshold, floor or budget
value was changed.

**What changed**

- `scripts/coverage-scope.ts` (new) chooses `full`, `scoped` or `none` from the diff changed paths
  and runs `verify:coverage` accordingly.
- `package.json` `verify:coverage` now delegates to that script. With no base ref it is the same
  whole-repo run as before.
- `vitest.config.ts` accepts `COVERAGE_SCOPE=scoped` + `COVERAGE_SCOPE_FILES` and narrows the
  coverage include to those files; the floor table and every value are unchanged. A changed-file
  slice leaves whole-area floors to the full run, the same rule the area shards already use.
- `.github/workflows/ci.yml` fetches the previous main commit and passes it as `COVERAGE_BASE_REF`
  on push and pull request; manual `workflow_dispatch` leaves it empty, so manual runs stay
  whole-repo. If the shallow clone cannot fetch the base, the script falls back to whole-repo.
- `src/domain/__tests__/coverageScope.test.ts` (new, 9 tests) pins the scoping rule.

**Measured before and after on this VM (4-core, fresh `origin/main` `19f35511c`)**

| Run | Command | What was included | Wall time | Result |
| --- | --- | --- | ---: | --- |
| Before (whole repo) | `npm run verify:coverage` on a clean `origin/main` worktree | All tests + coverage for all 61,625 statements | **254.6 s** (254,579 ms) | exit 0, statements 95.04%, branches 86.26%, functions 93.28%, lines 96.27% |
| After (scoped) | `COVERAGE_BASE_REF=34e66efa8 npm run verify:coverage` on a branch whose only change was `src/components/HerdScreen.tsx` | All tests + coverage for that one file (505 statements) | **279.7 s** (279,716 ms) | exit 0, `mode=scoped`, statements 95.24%, branches 87.37%, functions 95.12%, lines 97.13% |
| Docs/tests only | `npm run verify:coverage` with a base ref and no source change | All tests, no coverage collection | not re-timed here | `mode=none`; the earlier 2026-12-16 measurement on this repo was 128.39 s without coverage against 223.47 s with it |

The scoped run was slightly slower than the whole-repo run on this VM; the full test suite still
runs on every push, and local run-to-run load moved the wall time more than coverage reporting did.
The reduction is in what is measured: whole-repo coverage no longer runs on an ordinary source
push, and docs/test-only pushes collect no coverage. A real wall-time cut would need a change to
what tests run on a push, which the repo's red-test baseline rule does not allow without a decision.

**What still runs whole-repo coverage every time**

- `npm run verify` and `npm run verify:coverage` with no base ref (local milestone sign-off).
- Manual `workflow_dispatch` of CI.
- The daily 21:07 coverage measurement (outside this repo).
- Any push or pull request that changes `src/engine/**` or `src/features/**` (shared layers), because
  a shared change can move coverage in every area. This still costs a full run: about 254.6 s on
  this VM, or the recorded 207 s CI unit-suite step on 2026-12-18.
- Any change to a coverage measurement input: `vitest.config.ts`, `package.json`,
  `package-lock.json`, `tsconfig.json`, `tsconfig.engine.json`, `scripts/coverage-scope.ts`,
  `scripts/verify-zero-coverage.ts`, `scripts/verify-test-baseline.ts`, or
  `.github/workflows/ci.yml`.
- More than 40 changed source files, or a missing/zero base commit.

**Needs Kim's decision**

- Whether shared-layer changes (`src/engine/**`, `src/features/**`) should keep whole-repo coverage
  as they do now, or be scoped too.
- Whether a real wall-time cut is wanted; it needs a decision to run fewer tests on a push, which
  conflicts with the current rule that every push runs the full suite for `verify:test-baseline`.

## PART 2 — FOR AI / DEVELOPERS

- **Scope decision (`resolveCoverageScope`):** normalise paths, dedupe, sort; `forceFull` →
  `full`; empty diff → `none`; any measurement input in `WHOLE_REPO_TRIGGER_PATHS` → `full`; any
  covered source file under `src/engine/` or `src/features/` → `full`; otherwise filter covered
  source files (`src/**/*.{ts,tsx}`, excluding `__tests__`, `*.d.ts`, `*.test.*`, `*.spec.*`); none →
  `none`; more than `MAX_SCOPED_FILES` (40) → `full`; else `scoped` with those files.
- **CLI:** `scripts/coverage-scope.ts` reads `--full`, `--base <ref>`, `COVERAGE_BASE_REF` and
  `COVERAGE_FORCE_FULL=1`. It resolves the base with `git rev-parse --verify <ref>^{commit}` and
  `git merge-base <base> HEAD`, then `git diff --name-only --diff-filter=ACMR -M <merge-base>..HEAD`.
  A missing base, failed diff, zero base (`^0+$`) or no merge base returns `full`.
- **Vitest wiring:** scoped mode sets `COVERAGE_SCOPE=scoped` and a JSON `COVERAGE_SCOPE_FILES`
  list. `vitest.config.ts` sets `coverage.include` to that list and `thresholds = undefined`; the
  full-run include and every threshold value stay unchanged. Full mode keeps the old command's
  flags and PASS lines; scoped mode runs `verify-zero-coverage.ts` against the scoped
  `coverage/coverage-summary.json`; none mode removes a stale summary and skips zero coverage.
- **CI:** the `Fetch the previous main commit for coverage scoping` step runs before
  `Run the unit suite and report coverage (never blocks)` and keeps the same `npm run verify:coverage`
  command so `verify:sweep-parity` still matches the `verify` chain. `verify:test-baseline` still
  reads the full-suite `coverage/vitest-report.json`.
- **Tests:** `npx vitest run src/domain/__tests__/coverageScope.test.ts` — 9 passed; `npx tsc --noEmit`
  exit 0.
- **Measured commands:** before in `/tmp/cov-before` worktree at `origin/main` (`19f35511c`),
  `npm run verify:coverage` → exit 0, 254,579 ms, statements 95.04% (58,569/61,625), branches 86.26%,
  functions 93.28%, lines 96.27%. After on temp commit `c81d46cf3` (parent `34e66efa8`, one comment
  line added to `src/components/HerdScreen.tsx`), `COVERAGE_BASE_REF=34e66efa8 npm run verify:coverage`
  → exit 0, 279,716 ms, `mode=scoped reason=1 changed source file (src/components/HerdScreen.tsx)`,
  statements 95.24% (481/505), branches 87.37%, functions 95.12%, lines 97.13%. Temp probe commit was
  reset; `/tmp/cov-before` worktree removed.

## Housekeeping

- Removed: temp probe commit `c81d46cf3` (reset to `34e66efa8`), `/tmp/cov-before` worktree,
  `/tmp` timing logs, and the temp scoped `coverage/` output (ignored, not tracked); no stray files
  in the tree.
- Kept: branch `freebuff/249de8fa14e791bc76ce32e2`, this state page, its README rows, the wire entry,
  and the code commit `34e66efa8`.
- Not touched: `AskKim/Pedigree`, `release.yml`, deploy workflow, `prompts/`, coverage floor values,
  coverage budgets, or any test list CI runs.
