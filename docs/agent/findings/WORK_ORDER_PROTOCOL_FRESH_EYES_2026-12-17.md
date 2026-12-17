SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Work-order protocol fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/WORK_ORDER_PROTOCOL.md`](../rules/WORK_ORDER_PROTOCOL.md) on fresh
`origin/main` `7d6855e00` (`7d6855e00bdc3eb9d0e8d3b1ac467aed7ec1e0c6`). All 107 lines (89 non-blank) were read.
Every named path, command, link, count and claim was checked against the tree and against
[AGENTS.md](../../../AGENTS.md), [ASSISTANT_ROUND.md](../rules/ASSISTANT_ROUND.md),
[OWNERSHIP.md](../team/OWNERSHIP.md), [DECISIONS.md](../team/DECISIONS.md),
[PLAN_LIFECYCLE.md](../rules/PLAN_LIFECYCLE.md) and [WORKING_TOGETHER.md](../rules/WORKING_TOGETHER.md).
The read phase did not edit the page; the follow-up fix job edited it as recorded under Fix status. No code or copy changed.

**Result: 12 breaks.**

**Fix status:** all 12 breaks fixed in commit `9503dfba2` (2026-12-17); `AGENTS.md` line 171 is left untouched as instructed, and no break needed a ruling.

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 14 | Scope: a coding or work-order task reads this file and emits the status line; only a pure read-only Q&A round skips it. | [ASSISTANT_ROUND.md](../rules/ASSISTANT_ROUND.md) says an `AR:` work-order round replies `ALIGNED`, the order name and `complete`, and a `WO:` docs/small-job round drops the owner-facing block; `AGENTS.md` §7 line 148 links that page for the AR/WO exception. | Add the `AR:`/`WO:` exception, or point to `ASSISTANT_ROUND.md` for the reply shape. |
| 16-18 | Emit a line copied from `npm run verify:plans -- --mine <label>`, stripping `[verify:plans] `, as `PLANS: mine=<topic\|none> claimed=<n> open=<n>`, with `quiet=<n>` appended when a claim is older than 8 hours. | Actual output is `[verify:plans] PLANS mine=none claimed=0 quiet=1 open=17`: no colon after `PLANS`, and `quiet` sits between `claimed` and `open` (`scripts/verify-plans.ts:334-335`). With `--mine c24f845 --verbose` it is `PLANS mine=android-sign-in-return claimed=0 quiet=1 open=17`. | Show the actual output shape (`PLANS mine=... claimed=<n> [quiet=<n>] open=<n>`, no colon), or change the script and page together. |
| 16 | Check `docs/plans/` for an active `*.md` plan with `[WIP]`/`[TODO]`, then emit the line copied from `verify:plans`. | `scripts/verify-plans.ts:56` reads only `PLAN_FILE = /^(?:workorder\|handoff\|plan)(?:-[^/]*)?\.yaml$/`; it never reads `*.md`. `docs/plans/` holds seven `.md` files (a guide, `suggestions-backlog.md` and five `v4-engine-prep-set-*.md` files); none currently has `[WIP]`/`[TODO]`, but an active markdown plan would never appear in `open=`. | Say `verify:plans` counts `.yaml` plans only, and a markdown plan is checked by hand outside that line. |
| 17 | The `PLANS:` line is `45 characters or fewer, no paths, no extensions, no goal text`. | `AGENTS.md` §7 line 145 puts the `<= 45` character limit, no-paths rule and no-full-sentences rule on the `STATUS:` line, not `PLANS:`. The observed `PLANS mine=android-sign-in-return claimed=0 quiet=1 open=17` is 59 characters (60 with a colon). | Remove the 45-character limit from `PLANS:` and keep it on `STATUS:`. |
| 18 | `claimed=` counts plans claimed and current by other chats; names are hidden because "five filenames on every turn" cost more than they save. | `scripts/verify-plans.ts` pushes every live claim into `claimed` and prints `claimed.length`; a live claim by this chat is counted too, and `--mine` only chooses the `mine` slug. The tree has 17 open plans, and `--verbose` prints 17 slugs, not five. | Say `claimed=` counts all live claims including this chat's own, and drop or update the five-filename count. |
| 25 | `verify:plans` fails a child whose parent is not live under the same label. | `childClaimProblem` in `src/domain/planClaims.ts` fails only an unclaimed parent, a parent claimed by another label, or a parent with no open steps. A quiet parent under the same label with open steps is reported `QUIET-PARENT`, never failed, as `PLAN_LIFECYCLE.md` says. | Name the three failing cases and say a quiet parent is reported, not failed. |
| 28 | The train and its quarantine link is labelled `LANDING_WINDOW.md` and points at `LANDING.md`. | `docs/agent/rules/LANDING_WINDOW.md` does not exist; `docs/agent/rules/LANDING.md` exists and the href resolves. The same stale label also appears in `AGENTS.md` line 171. | Label the link `LANDING.md`. |
| 40 | The execution policy says do not run full `verify`, log a registry entry, commit or push after each milestone; batch the gates, ledger entry and commit once at the end of the run. | `AGENTS.md` §8 lines 171-181 and `prompts/master_system_prompt.md` §1 say each top-level block is committed, gated and landed as its own unit and merged with `origin/main` before the next; this page's own line 27 says sync at each block boundary. `src/domain/improvementRegistry.ts` is gone and `docs/AGENT_RULES_GENERATED_FILES.md` says the improvement id claims retired with the registry. | Say each top-level block is gated, committed and landed before the next, and drop the registry-entry wording. |
| 43-44, 49-50 | After building or replying, append "one compact notice line per existing item": `EXISTING INCOMPLETE: workorder-<topic>, plan-<topic>`. | `AGENTS.md` §7 line 144 puts `EXISTING INCOMPLETE:` in the opener block under `ALIGNED`, after `PLANS:` and before `STATUS:`, as one line with names comma-separated; it is not appended after the reply and not repeated per item. | Put one comma-separated `EXISTING INCOMPLETE:` line in the opener block. |
| 51-64 | "Use this exact schema" with `status` kept to `<= 8` concise milestones; schema lists only goal, status, constraints, decisions, verified, blocker and next_action. | All 17 plan files exist; 14 carry top-level `target_release:`, `workorder-android-sign-in-return.yaml` carries `claimed_by:`, and `workorder-coverage-repo-sweep-3.yaml` adds `milestones:` and has 63 status rows. Seven plans exceed 8 status rows (coverage 63, test-signals 27, windows 15, after-tag 10, agent-struggle 10, engine 9, unreachable 9), and `handoff-v4-engine-extraction.yaml` adds `already_landed_prerequisites`, `post_extraction_candidates` and `small_model_protocol`. | Drop "exact" and the `<= 8` cap, or update the schema to the fields and row counts the live plans use. |
| 80-83, 101-103 | `npm run measure -- keeper-entry-chunk`, keeper build, base `/`, "survives a landing"; the worked example calls the row "read by npm run measure -- keeper-entry-chunk" and says "trim until that command's number fits". | `npm run measure -- keeper-entry-chunk` prints metadata only: `command: npm run build && npm run verify:chunks`, `base: /`, `direction: keeper`, `lands in: scripts/chunk-budget.json → largestChunkKiB`; it prints no number. `MEASURING.md` says `measure` prints the command, and the number comes from `npm run build && npm run verify:chunks`. | Name `npm run build && npm run verify:chunks` as the measuring command, and say `measure` looks up its command. |
| 106 | Resume reads `workorder-*.yaml` or legacy `handoff-*.yaml`, and both re-scans look only for `workorder-*.yaml` and legacy `handoff-*.yaml`. | The same page lines 16, 33 and 107, `scripts/verify-plans.ts`'s `PLAN_FILE` pattern and `PLAN_NAME` in `src/domain/planClaims.ts` all include the legacy `plan-*.yaml` form; Resume and both re-scans omit it. | Add legacy `plan-*.yaml` to Resume and both re-scans. |

### What matched

- All 107 lines (89 non-blank) were read. The page was last changed by `311947a3c` on 2026-12-15 01:35:14 UTC.
  It is not dated with a `Last-Edited Timestamp`.
- All link targets and anchors resolve, including `../../../AGENTS.md#7-chat-title-status-line-required`,
  `#8-turn-end-handoff-line-required`, `#53-strict-typescript-verification-and-drift-invariants` and
  `#54-close-an-order-on-its-goal-not-on-its-rows`, plus links to `PLAN_LIFECYCLE.md`, `LANDING.md`,
  `MEASURING.md` and `docs/AGENT_RULES_GENERATED_FILES.md`. Every named path exists except the
  `LANDING_WINDOW.md` label in break 7. `GEMINI.md` line 7 and `docs/agent/platforms/gemini.md`
  both point here.
- Lines 20-22 match: `verify:plans` fails a finished file; `Cleared: <file>` matches `PLAN_LIFECYCLE.md`;
  the claim command, `claimed_by` marker, 8-hour window, `--force` and refused-claim rule match the
  claim bullet in `AGENTS.md` §8; the external-text rule matches the §8 bullet.
- Lines 23-27 otherwise match `PLAN_LIFECYCLE.md`: `--parent workorder-<parent>`, `touch` the child,
  `--with-children`, and sync at each block boundary. Only the quiet-parent sentence is wrong (break 6).
- Line 33 matches `scripts/verify-plans.ts` and `scripts/legacy-plan-files.json`: six legacy handoff
  names, `LEGACY_PLAN_FILE_LIMIT = 6`, new `handoff-*`/`plan-*` names refused, missing listed names
  refused, and `*.yml` refused. `workorder.yaml` is also matched by the script's plan-file pattern.
- Lines 31-39 otherwise match: `workorder-<topic>.yaml` naming, collision suffix, progress notes,
  the §5.3 UI-look anchor and the §5.4 goal anchor; the linked anchor text matches `AGENTS.md`.
- Line 41 matches the decision-row shape in `docs/AGENT_RULES_GENERATED_FILES.md` and the three
  boot-locked files in `src/domain/bootEntryLocks.ts` (`src/main.tsx`, `src/App.tsx`, `index.html`).
  `npm run verify:decisions` passes all 108 decisions.
- Line 64 matches `verify-plans.ts`: an `[OWNER]` row must carry an `owner: <id>` that exists in
  `humanAttentionRegister`, an `[OWNER]`-only plan has no open agent step, and `verify:plans` fails it
  for deletion with its claim released.
- Lines 66-74 match `MEASURING.md`: the 1,213 KiB and 1,214 KiB boot readings on 2026-12-13, the
  keeper base `/` and dev-preview base `/<repo>/`, and the `/A3-5/` dev-preview example.
- Lines 90-94 match `npm run verify:plan-freshness`: it printed 17 `commands` lines for 17 plans with
  open rows, the PASS line reports 198 rows in 17 plans, seven plans print `none cited by its open rows`,
  and `scripts/plan-freshness-report.ts` names a bare figure's file and line as an `ADVICE` line.
  "Ledger row B2" is `workorder-agent-struggle-ledger.yaml` line 10.
- Line 107 matches: Drop/Clear names `workorder-*`, `handoff-*` and `plan-*`, never
  `suggestions-backlog.md`, which exists; `ARCHITECTURE.md`, `ROADMAP.md` and `docs/archive/` exist.
- Against `OWNERSHIP.md`, `DECISIONS.md` and `WORKING_TOGETHER.md`: no contradiction was found. The
  page leaves landing order and the human queue to Buffy and owner decisions to Kim; it lands only
  the run's own work; the decision-ledger row shape matches; pre-staged/WO rules are not restated.
- `verify:plans` exited 0 with `PLANS mine=none claimed=0 quiet=1 open=17`; `plans:sync` exited 0 with
  a stale warning for `workorder-android-sign-in-return` at `39b63b5` (1,726 commits behind
  `origin/main`); `verify:plan-freshness` exited 0; `verify:decisions` exited 0.

### Notes (not counted as breaks)

- Line 8: commit `6d101a813` moved the protocol from the Gemini platform page on 2026-12-04, and
  `GEMINI.md` points here, so the provenance is right; the page has been edited since, so "moved
  verbatim" describes the original move, not the current text.
- Line 70-73: `MEASURING.md` asks for the command, base, direction and lands-in file; the page names
  the build and command only. That is less strict, not false.
- Line 19: when no plan file exists the script itself prints `[verify:plans] PASS — no open plan files.`;
  `NO PENDING WORK` matches `prompts/master_system_prompt.md` line 16 rather than the script's output.
- Line 41: "final `[TODO]` item" for `verify:decisions` was not found in `AGENTS.md`, `DECISIONS.md`,
  `DECISIONS` rows or the rule pages; no contradiction was found, so it is left unproven.
- No live plan uses `execution_policy:`; the only mention is line 40 of this page. That is part of
  the stale execution-policy row (break 8).
- `AGENTS.md` line 171 repeats the same stale `LANDING_WINDOW.md` label (break 7); `AGENTS.md` was
  not edited in this read.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `7d6855e00bdc3eb9d0e8d3b1ac467aed7ec1e0c6`, fetched at the start of the read.
The landing merged fresh `origin/main` `30541983f` first; that merge changes no target page or named source
page. `docs/agent/rules/WORK_ORDER_PROTOCOL.md` is 107 lines (89 non-blank), last changed in `311947a3c` on
2026-12-15 01:35:14 UTC. The read phase left the source page untouched; fix commit `9503dfba2` edits only the source page, and the fix-status commit edits only this findings page.

### Fix status

All 12 breaks are fixed in commit `9503dfba2`; none needed a ruling.

- Break 1 (line 14) — fixed in `9503dfba2`: points `AR:`/`WO:` rounds to `ASSISTANT_ROUND.md` (an `AR:` round keeps only `ALIGNED`, the order name and `complete`; a `WO:` round drops the block and ends with its content report) and limits the status-line scope to owner-round coding or work-order tasks.
- Break 2 (lines 16-18) — fixed in `9503dfba2`: copied output is `PLANS mine=... claimed=<n> [quiet=<n>] open=<n>`, with no colon after `PLANS` and `quiet` between `claimed` and `open`; the line 29 example uses the same shape.
- Break 3 (line 16) — fixed in `9503dfba2`: says `verify:plans` scans `.yaml` plan files only and a `*.md` plan is checked by hand outside its line.
- Break 4 (line 17) — fixed in `9503dfba2`: removes the 45-character limit from the `PLANS` line and states it has no character limit.
- Break 5 (line 18) — fixed in `9503dfba2`: `claimed=` counts every live claim now, this chat's own included; the stale "five filenames" count is replaced with listing open plan names on demand.
- Break 6 (line 25) — fixed in `9503dfba2`: names an unclaimed parent, another label, and no open steps as the fail cases; a quiet parent under the same label with open steps is reported `QUIET-PARENT`, not failed.
- Break 7 (line 28) — fixed in `9503dfba2`: link text is now `LANDING.md`. `AGENTS.md` line 171 repeats the stale `LANDING_WINDOW.md` label and is left untouched as instructed.
- Break 8 (line 40) — fixed in `9503dfba2`: execution policy now requires `plans:sync`, a block commit, gates and landing on `main` at each top-level block before the next; drops the registry-entry wording and the unused `execution_policy:` restatement.
- Break 9 (lines 43-44, 49-50) — fixed in `9503dfba2`: one comma-separated `EXISTING INCOMPLETE:` line goes in the opener block under `ALIGNED`, after `PLANS:` and before `STATUS:`, never appended after the reply or repeated per item.
- Break 10 (lines 51-64) — fixed in `9503dfba2`: schema is the baseline, with no fixed `status` row cap and optional live fields (`target_release:`, `claimed_by:`, `milestones:`, plan-specific blocks) allowed.
- Break 11 (lines 80-83, 101-103) — fixed in `9503dfba2`: names `npm run build && npm run verify:chunks` as the measuring command; `npm run measure -- <name>` is a lookup that prints command, base, direction and lands-in file; the worked example matches.
- Break 12 (line 106) — fixed in `9503dfba2`: Resume and both re-scans include legacy `plan-*.yaml` alongside `handoff-*.yaml`.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt `/tmp/pf-rules-receipt.bb26a9e0ec59.json` |
| `git fetch origin main`, `git rev-parse origin/main` | `7d6855e00bdc3eb9d0e8d3b1ac467aed7ec1e0c6` |
| `wc -l` and non-blank count on `WORK_ORDER_PROTOCOL.md` | 107 lines, 89 non-blank; last commit `311947a3c` |
| `npm run audit:docs -- --check` | PASS: 4,613 files scanned, 70 READMEs, 0 findings (on this branch with this page and index rows) |
| `npm run verify:agent-doc-links` | PASS: 3,306 Markdown links across 484 files and 216 fragments resolve (on this branch with this page indexed) |
| `npm run verify:plans` and `-- --mine ceb1817` | exit 0: `[verify:plans] PLANS mine=none claimed=0 quiet=1 open=17`; `QUIET android-sign-in-return (c24f845, 52h)`; `WORKED-UNCLAIMED windows-installer (edited 7h ago)` |
| `npm run verify:plans -- --mine c24f845 --verbose` | exit 0: `PLANS mine=android-sign-in-return claimed=0 quiet=1 open=17 ::` plus 17 names |
| `npm run plans:sync` | exit 0 PASS: main at `7d6855e00`; WARN claim `workorder-android-sign-in-return` taken on `39b63b5`, 1,726 commits behind; 1 stale claim |
| `npm run verify:plan-freshness` and `-- --verbose` | exit 0 PASS: 198 rows in 17 plans; 17 `commands` lines; seven plans print `none cited by its open rows`; no ADVICE lines on the current tree |
| `npm run verify:decisions` | exit 0 PASS: 108 decisions valid; every active gated invariant holds |
| `npm run measure -- --list`, `-- keeper-entry-chunk`, `-- boot` | exit 0 each; `keeper-entry-chunk` prints `command: npm run build && npm run verify:chunks`, `base: /`, `direction: keeper`, `lands in: scripts/chunk-budget.json → largestChunkKiB`; no number printed |
| `docs/plans/` inventory and plan schema counts | 17 YAML plans, 7 Markdown files; 14 YAML plans carry `target_release:`; 7 have more than 8 status rows; `workorder-coverage-repo-sweep-3.yaml` has 63 status rows and `milestones:` |
| Code reads | `scripts/verify-plans.ts`, `src/domain/planClaims.ts`, `scripts/verify-plan-freshness.ts`, `scripts/plan-freshness-report.ts`, `scripts/legacy-plan-files.json`, `src/domain/bootEntryLocks.ts`, `docs/AGENT_RULES_GENERATED_FILES.md`, `AGENTS.md` §5.3-§8, `PLAN_LIFECYCLE.md`, `MEASURING.md`, `ASSISTANT_ROUND.md`, `OWNERSHIP.md`, `DECISIONS.md`, `WORKING_TOGETHER.md` |
| History probes | `git log --follow` target; `git show 6d101a813`; `git rev-list --count 6d101a813..HEAD` along the path; `src/domain/improvementRegistry.ts` absent |
| `git diff --check` | PASS |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-8 | Header, title, Part 1 description | line 8 provenance right, "verbatim" note; GEMINI pointer matches |
| 10-14 | Startup intro, scope, Q&A skip, §7 links | line 14 break (AR/WO rounds missing); links and anchors resolve; clock/order wording matches AGENTS §7 |
| 16-19 | Plan scan, copied status line, 45-char claim, quiet, name hiding, `--mine`, `NO PENDING WORK` | breaks 16-18 (output shape, markdown plans, 45-char limit, claimed semantics); line 19 matches master prompt |
| 20-22 | Finished file deletion, `Cleared:`, claim bullet, external text | match script, PLAN_LIFECYCLE and AGENTS §8 |
| 23-27 | Split claims, `--parent`, `touch`, `--with-children`, sync at block boundary | break 25 (quiet parent); rest matches PLAN_LIFECYCLE and AGENTS §8 |
| 28-29 | Landing authority link, next-claim check, example | break 28 (`LANDING_WINDOW.md` label); landing and example match AGENTS/prompt |
| 31-39 | Auto work-order trigger, new-file naming, legacy rules, collision, progress, UI/goal anchors | match script and AGENTS §5.3/§5.4; anchors resolve |
| 40-41 | Execution policy, decision-ledger milestone, boot-lock warning | break 40 (per-block landing and retired registry); line 41 matches docs and boot locks except unproven final-TODO note |
| 42-44 | Delete finished plan, EXISTING INCOMPLETE after reply | line 42 matches; lines 43-44 break (opener placement, single line) |
| 46-50 | Internal-only protocol, Saved reply, EXISTING INCOMPLETE | lines 48-49 path/schema match; lines 49-50 break (opener placement, single line) |
| 51-64 | Exact schema, `<= 8` status rows, fields, `[OWNER]` rule | break 51-64 (schema/count mismatch); `[OWNER]` rule matches script and register |
| 66-74 | Builds, 1,213/1,214 KiB, base paths, command rule | match MEASURING; less strict command/file detail is a note |
| 76-88 | Open row cites command, measure command, bare count, provenance | breaks 80-83 (measure lookup vs measuring command); rest matches MEASURING and current plans |
| 90-94 | verify:plan-freshness commands lines, bare figure advice, report-only | match observed output and script; ledger row B2 exists |
| 96-103 | Before/after worked example | break 101-103 (measure command prints no number); before example matches rule |
| 105-107 | Resume, re-scan, skip list, Drop/Clear, suggestions-backlog | break 106 (plan-* omitted); line 107 and paths match |

**Checks for this findings page.** Read phase: `npm run audit:docs -- --check` PASS (4,613 files,
70 READMEs, 0 findings), `npm run verify:agent-doc-links` PASS (3,306 links across 484 files,
216 fragments) and `git diff --check` PASS. Fix phase: `npm run audit:docs -- --check` PASS (4,614 files,
70 READMEs, 0 findings), `npm run verify:agent-doc-links` PASS (3,312 links across 485 files,
216 fragments) and `git diff --check` PASS; `AGENTS.md`, code and tests are untouched.
