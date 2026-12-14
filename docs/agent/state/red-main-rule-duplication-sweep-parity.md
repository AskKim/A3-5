SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — the two red test files that blocked the Pages deploy, 2026-12-14

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

The "Deploy to GitHub Pages" run on `main` at `ce6dfd4f` failed at the unit-test step, so every step
after it was skipped and nothing published. Two test files were red: `ruleDuplication.test.ts` and
`sweepParity.test.ts`.

The cause was one docs landing at 16:24 UTC (`ad82a13d3`) that moved the rule pages into
`docs/agent/rules/`. The pages moved, but two places that read those paths stayed on the old shape:
the rule-duplication gate never scanned `docs/agent/rules/`, and the sweep-parity test setup made
the wrong folder. The pages the tests name are all present; the code and the test setup were stale,
not the expectations.

The fix is commit `656fba085` on branch `fix/red-tests`. While that branch waited in the Merge Train, another landing put the same two edits on `main` as `d9b3fd983` (`fix(import): name the file just added in a parse failure, and green main's red tests`), so `main` now carries the fix on those two files and this branch adds only the state page, its index rows, the `LANDED.md` bullet and the wire entry.

## PART 2 — FOR AI / DEVELOPERS

### Evidence reproduced

Ran on a clean worktree of `origin/main` (`49d19c81b`, the tip after `ce6dfd4f` was fetched; the two
failing files were identical in the failure to the `ce6dfd4f` run):

- `src/domain/__tests__/ruleDuplication.test.ts` — 1 failed, 8 passed:
  `AssertionError: expected [ 'AGENTS.md', …(20) ] to include 'docs/agent/rules/WORK_ORDER_PROTOCOL.md'`.
  `collectBlocks` returned 21 sources: `AGENTS.md`, `docs/agent/*.md` and `docs/agent/platforms/*.md`.
- `src/domain/__tests__/sweepParity.test.ts` — 13 failed, 0 passed:
  `ENOENT: no such file or directory, open '/tmp/sweep-parity-*/docs/agent/rules/FULL_SWEEP_RUNBOOK.md'`
  at `fixture` (`sweepParity.test.ts:172`).

### Which side was wrong

The docs sort `ad82a13d3` (`docs: sort docs/agent/ into state, rules, findings and reports`) moved the
rule pages to `docs/agent/rules/` and rewired the tests (`WORK_ORDER_PROTOCOL.md`,
`ENGINE_DIGEST.md` pinned carrier, `FULL_SWEEP_RUNBOOK.md` path). It did not rewire:

1. `scripts/verify-rule-duplication.ts` — `discoverSources` still scanned only `docs/agent/*.md` and
   `docs/agent/platforms/*.md`, so the 37 moved rule pages were silently outside the gate and
   `sources` never held `docs/agent/rules/WORK_ORDER_PROTOCOL.md`. The page exists in the tree.
2. The `fixture()` helper in `sweepParity.test.ts` — it created `docs/agent` but wrote
   `docs/agent/rules/FULL_SWEEP_RUNBOOK.md`, so every case died with ENOENT before asserting.

No rule page and no chain gate was missing. No app change was needed.

### Fix (commit `656fba085`)

- `scripts/verify-rule-duplication.ts`: added `RULES_DIR = 'docs/agent/rules'` and scanned it in
  `discoverSources`, so the gate reads the moved pages again.
- `src/domain/__tests__/sweepParity.test.ts`: `fixture()` now runs
  `mkdirSync(join(dir, 'docs/agent/rules'), { recursive: true })`.

No expectation was deleted or loosened: the test assertions are unchanged, the code now matches the
tree the sort created.

### Checks on branch `fix/red-tests` (tip `656fba085`)

| Check | Result |
| --- | --- |
| Both test files | 22 passed (9 + 13) |
| `npm run verify:rule-duplication` | PASS — 58 rule sources, 1379 blocks, no repeats |
| `npm run verify:sweep-parity` | PASS — 56 chain gates, 64 CI commands |
| `npx tsc --noEmit` | clean |
| `npm run verify:gates` | PASS (after `npm run rules:load`) |
| `npm run audit:docs -- --check` | 0 findings |

### Landing

Queued with `npm run land` from branch `fix/red-tests` on `AskKim/A3-5`. After it lands, check
whether a new "Deploy to GitHub Pages" run starts for `main`; the deploy is not triggered by hand.
The start commit of the job: `49d19c81b` on `AskKim/A3-5`; the failing run named in the report was
49410923902 on `main` at `ce6dfd4f`.

### Not touched

`prompts/master_system_prompt.md`, the scorecard, the deploy files (`deploy-pages.yml` and
workflows), any budget file, the keep-off list, and `AskKim/Pedigree` / `release`.
