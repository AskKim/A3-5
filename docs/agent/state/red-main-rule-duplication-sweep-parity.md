SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — the red rule-duplication and sweep-parity tests, 2026-12-14

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

The docs sort `ad82a13d3` at 16:24 UTC (2026-12-14) moved the rule pages into `docs/agent/rules/`
and left two test files red on `main` until `d9b3fd983` landed in merge `10ef1185f` at 22:19:11 UTC:
`ruleDuplication.test.ts` and `sweepParity.test.ts`.

The "Deploy to GitHub Pages" run `49410923902` on `main` at `ce6dfd4f` (2026-12-14 22:39:05 UTC)
failed at the unit-test step, so every step after it was skipped and nothing published. That run
did not fail on those two files: at `ce6dfd4f` both pass (22 passed, 9 + 13), because `d9b3fd983`
is already an ancestor of `ce6dfd4f`. Its `build` job failed at `Run domain unit tests` on
`src/domain/__tests__/agentWirePlainTextProof.test.ts:76`, where the newest wire entry was a
`chats` heading (`"2026-12-14 16:29 CST — chats (chat: freebuff-stock-sheet)"`) instead of a
person's name. That failure was fixed in `682fc2292` (`fix(test): accept a chats heading in the
wire plain-text proof`, 23:22:04 UTC), merged in `1762f1b55` (23:22:57 UTC); deploy run
`49419035013` on `1762f1b55` succeeded at 23:24:43 UTC.

The cause of the two red files was the same docs sort. The pages moved, but two places that read
those paths stayed on the old shape: the rule-duplication gate never scanned `docs/agent/rules/`,
and the sweep-parity test setup made the wrong folder. The pages the tests name are all present;
the code and the test setup were stale, not the expectations.

The fix is commit `656fba085` on branch `fix/red-tests` (2026-12-14 23:07:32 UTC, parent `49d19c81b`).
The same two edits had already landed on `main` as `d9b3fd983` (`fix(import): name the file just
added in a parse failure, and green main's red tests`), committed 22:13:46 UTC and merged in
`10ef1185f` at 22:19:11 UTC, about 48 minutes before `656fba085` existed. The two files' content in
`d9b3fd983` and `656fba085` is identical. `ca36d0ef7` (23:13:01 UTC) added the state page, its
index rows, the `LANDED.md` bullet and the wire entry; the branch merged `origin/main` in
`d52c8218a` (23:17:49 UTC) and `0e65b621d` (23:20:39 UTC), and landed in merge `86c04cec3`
(23:21:09 UTC) from queue `queue-1797290445157-0e65b62`. The `LANDED.md` bullet now lives in
`AskKim/buffy` `agent/team/LANDED.md` after the Batch 4 move `a1dc8c987` (2026-12-19).

## PART 2 — FOR AI / DEVELOPERS

### Evidence reproduced

Ran on a clean worktree of `origin/main` at `49d19c81b` (2026-12-14 22:04:37 UTC), the branch base
of `fix/red-tests` and the parent of `656fba085`. It is nine first-parent steps before `ce6dfd4f`
(22:37:34 UTC), not a tip after it. Both failures reproduce at `49d19c81b`; at `ce6dfd4f` both
files pass 22 passed (9 + 13):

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
   `docs/agent/platforms/*.md`, so the 35 moved rule pages (37 were in the folder at `49d19c81b`
   after `OFF_HOURS.md` was added in `53e9b2193` and `WHAT_AN_ASSISTANT_CAN_DO.md` in `9c19cb57f`)
   were silently outside the gate and `sources` never held `docs/agent/rules/WORK_ORDER_PROTOCOL.md`.
   The page exists in the tree.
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

### Checks

On branch `fix/red-tests` (tip `656fba085`, 2026-12-14):

| Check | Result |
| --- | --- |
| Both test files | 22 passed (9 + 13) |
| `npm run verify:rule-duplication` | PASS — 58 rule sources, 1379 blocks, no repeats |
| `npm run verify:sweep-parity` | PASS — 56 chain gates, 64 CI commands |
| `npx tsc --noEmit` | clean |
| `npm run verify:gates` | PASS (after `npm run rules:load`) |
| `npm run audit:docs -- --check` | 0 findings |

On fresh `origin/main` `052781baf` (2026-12-19):

| Check | Result |
| --- | --- |
| Both test files | 22 passed (9 + 13) |
| `npm run verify:rule-duplication` | PASS — 54 rule sources, 1376 blocks (78 in the pinned carriers), no repeats |
| `npm run verify:sweep-parity` | PASS — 60 chain gates, 68 CI commands accounted for, 20 named in the sweep, 8 build-only |

### Landing

The branch landed in merge `86c04cec3` (2026-12-14 23:21:09 UTC) from queue
`queue-1797290445157-0e65b62` (second parent `0e65b621d`); the state page is an ancestor of
`origin/main`. Follow-up merges `1762f1b55` (23:22:57 UTC, queue `queue-1797290536353-682fc22`,
wire-proof fix `682fc2292`) and `4a9d52b06` (23:30:55 UTC, queue `queue-1797291028961-e2b0550`,
re-appended wire entry `e2b0550d4`) followed. Deploy run `49417080011` on `84e9bb3a6` succeeded
at 23:13:29 UTC, and `49419035013` on `1762f1b55` succeeded at 23:24:43 UTC; the deploy is not
triggered by hand. The start commit of the job is `49d19c81b` on `AskKim/A3-5` (the parent of
`656fba085`). The run named in the report was `49410923902` on `main` at `ce6dfd4f`; it failed
on `agentWirePlainTextProof.test.ts`, not on the two rule tests.

### Not touched

`prompts/master_system_prompt.md`, the scorecard, the deploy files (`deploy-pages.yml` and
workflows), any budget file, the keep-off list, and `AskKim/Pedigree` / `release`.
