SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — row B2: the freshness gate prints the commands a plan cites

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**Chat:** Freebuff `f605b31a` (`cf605b3`). **Branch:** `freebuff/f605b31a7dbca16af0c44f17`.
**Ledger:** `docs/plans/workorder-agent-struggle-ledger.yaml`, row **B2**. **Commit:** `311947a3c`
(the report, the gate and the test); the record commit after it carries this page.

A plan is the first thing a chat reads. Before this row, the freshness gate compared the budget numbers
it could re-measure and said nothing about the rest: a reader had to open the plan and hunt for the
command behind a figure, and a row that quoted a figure with no command at all was invisible.

### What is different now

- `npm run verify:plan-freshness` prints one line per plan that still has an open row:

  ```
  [verify:plan-freshness] commands docs/plans/workorder-coverage-repo-sweep-3.yaml (46 open row(s)): npm run measure -- keeper-entry-chunk boot precache; …
  ```

  A plan whose open rows cite no command reads `none cited by its open rows`, which is a young plan,
  not a broken one.
- It names an open row that quotes a figure with no command beside it, by file and line:

  ```
  [verify:plan-freshness] ADVICE docs/plans/workorder-spaghetti-shape-residuals.yaml:41 quotes "5 lines" with no command beside it — name the command that prints it, so the next chat can re-run the number instead of trusting it
  ```
- Both are report lines. Nothing new fails: a figure this gate cannot re-measure is named, never failed,
  which is what the row asked for and what keeps the gate from being disabled.

## PART 2 — FOR AI / DEVELOPERS

### The change

| File | What changed |
| --- | --- |
| `scripts/plan-freshness-report.ts` (new) | The pure half: `citedCommands` reads backticked `npm`/`npx`/`node`/`tsx` commands from a row, `bareFigure` returns the first figure with a unit when the row cites no command, and `planCommandLines` formats one line per open plan. |
| `scripts/verify-plan-freshness.ts` | Counts open rows per plan, collects their commands, pushes a bare-figure note into the existing advice list, and prints the command lines before the advice. Its header gains layer 5, the report layer. |
| `src/domain/__tests__/verifyPlanFreshnessReport.test.ts` (new) | Six cases: commands in order, a command counted once, a bare figure named, a figure left alone once its command is named, a row with no measurement, and the per-plan line format. |
| `docs/agent/rules/WORK_ORDER_PROTOCOL.md` | The section "An open row quotes the command, not the figure" now says the gate prints the commands and names a bare figure, and that both are report lines. |
| `scripts/README.md` | The `verify:plan-freshness` row says the same. |

### Proof seen on this branch

- **Red first:** `npx vitest run src/domain/__tests__/verifyPlanFreshnessReport.test.ts` failed on the
  missing module; 6 cases now pass.
- **A scratch plan row with a bare figure** (`docs/plans/plan-scratch-bare-figure.yaml`, deleted in the
  same run) was named by file and line:

  ```
  [verify:plan-freshness] ADVICE docs/plans/plan-scratch-bare-figure.yaml:4 quotes "1,190 KiB" with no command beside it — name the command that prints it, so the next chat can re-run the number instead of trusting it
  ```

  and the gate still exited 0.
- **The real tree:** `npm run verify:plan-freshness` → PASS, 191 rows in 17 plans, with 17 `commands`
  lines (one per plan with an open row) and the bare-figure advice for the rows that have one.
- `npx tsc --noEmit` clean; `planClaimScript`, `planClaims` and `planOwnerRows` suites pass.

### What the next agent should know

- The command set is `npm`, `npx`, `node`, `tsx` in backticks. A row that cites a command in prose
  without backticks is not read, so write it in backticks.
- A row that cites one command is left alone even when it quotes several figures; the rule is "no
  command beside it", not "every figure has its own command".
- Do not turn the bare-figure note into a failure. The row says so, and a figure with no machine-written
  home cannot be re-measured by this gate.
