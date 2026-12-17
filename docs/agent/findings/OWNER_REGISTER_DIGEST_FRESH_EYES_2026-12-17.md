SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Owner register digest fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/rules/OWNER_REGISTER_DIGEST.md`](../rules/OWNER_REGISTER_DIGEST.md) on fresh
`origin/main` `1ded78620414eda2885e9b16be6746f1f59d7e68` (`1ded78620`), fetched on 2026-12-17.
All 62 lines (49 non-blank) were read in one pass; no part was skipped. Every path, file name,
command, gate, schedule, count, state, quoted word and pointer was checked against the current
tree. The reusable fresh-eyes read shape in `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` was read
(HTTP 200, 11,422 bytes). The page names no bridge repository, so no `AskKim/Misc` or
`AskKim/staging` reference needed a name change; only `AskKim/Pedigree` appears at line 60. The
source page was not edited; docs only. No code or copy changed.

**Result: 1 break.**

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 53-56 | "The script searches open issues for the marker, edits the first match in place, and opens the issue (with the label) only when none exists." | `scripts/owner-register-digest.ts:464-478` runs `gh issue list --state open --search "owner-register-digest in:body" --json number --jq '.[0].number // empty'` (`:474`). It searches body text containing `owner-register-digest`, not the exact marker `<!-- owner-register-digest -->` (`:62`), and it does not check that the matched body has the marker or the label. The edit path at `:484-496` changes only the body with `gh issue edit <number> --body-file` and does not add or verify `--label`. The label is created at `:497-513` and passed only when the script creates a new issue at `:514-533`. | Say the script searches open issues for `owner-register-digest in:body` (not the exact marker), edits the first match's body in place, and when none exists creates the label and opens a new issue titled `Owner register liveness digest` with the `owner-register-digest` label. |

### Fix status (2026-12-17 fix work order)

The break was re-checked against fresh `origin/main` `14462f2a3` right before the edit;
`scripts/owner-register-digest.ts` was unchanged from the read and the break was still present, not
moot. The source page was fixed in `24d89be0a82a4337ba3e444d213880013b0161ec` (`24d89be0a`,
`fix(rules): correct OWNER_REGISTER_DIGEST issue lookup wording`): one file changed, 5 insertions
and 3 deletions, blob `66c61cf59` to `deae39c9f`, 62 to 64 lines (49 to 51 non-blank). The Issue
bullet now says the script searches open issues for `owner-register-digest in:body` (not the exact
marker), edits the first match's body in place, and when none exists creates the label and opens a
new issue titled `Owner register liveness digest` with the `owner-register-digest` label. No app
code, copy, gate, script or other rules page changed.

**Fixed: 1 of 1 break. Left open: none.**

### What matched

- Shape and history: SPDX header on lines 1-2, title on line 4, timestamp on line 6, and both
  PART 1 and PART 2 headings on lines 8 and 38. The page is 62 lines (49 non-blank), blob
  `66c61cf5912aeb3bc37298ef8263d84c9eda7d4b`. Its only history commit is `60046946d` on
  2026-12-17T13:37:04+00:00 (`Add daily owner register liveness digest job`).
- Links and pointers: the script link `scripts/owner-register-digest.ts`, the workflow link
  `.github/workflows/owner-register-digest.yml`, and the state page link
  `docs/agent/state/owner-register-digest-2026-12-17.md` all resolve. The source page is indexed
  in `docs/README.md:69`, `docs/README.md:596` and `docs/agent/README.md:322`; each row describes
  the same page. No bridge repository name appears; only the permanent home repo
  `AskKim/Pedigree` appears at line 60.
- Workflow: `.github/workflows/owner-register-digest.yml:18` names it `Owner Register Digest`;
  line 22 has cron `27 9 * * *`, and line 23 has `workflow_dispatch`. Concurrency is
  `owner-register-digest` with `cancel-in-progress: false` (lines 25-27). Top-level permission is
  `contents: read` (lines 29-30); the job adds `issues: write` with `contents: read` (lines
  37-39). Checkout uses `ref: main` with `fetch-depth: 1` (lines 41-45). The run passes
  `GH_TOKEN`, `GITHUB_TOKEN` and `REPO` (lines 56-60) and runs
  `npx tsx scripts/owner-register-digest.ts` (line 61). It uses no secrets and has no push or
  pull-request step.
- Schedule slot: Nightly Upkeep is `17 9 * * *`
  (`.github/workflows/nightly-upkeep.yml:26`), Doc Index Check is `53 9 * * *`
  (`.github/workflows/doc-index-check.yml:26`), Weekly Doc Sweep is `23 2 * * 0`
  (`.github/workflows/weekly-doc-sweep.yml:21`), `repo-ops.yml` (`Repository Operations`) is
  `0 2 * * 0` (lines 10, 16), and `cleanup-failed-branches.yml` is `17 */6 * * *` (line 31).
  The 09:27 slot is unique in the workflow crons.
- Commands and dry run: `package.json:131-132` defines
  `"owner:queue": "tsx scripts/print-owner-queue.ts"` and
  `"verify:human-register": "tsx scripts/verify-human-register.ts"`. The live command
  `npx tsx scripts/owner-register-digest.ts --dry-run` exited 0 on 2026-12-17T18:59:17Z. It
  printed a clean result with 65 open rows (11 hard, 54 soft), 102 evidence anchors, 3 tracked
  plans and 9 workflow-read names, followed by the issue body with marker
  `<!-- owner-register-digest -->` and title `Owner register liveness digest — 2026-12-17`.
  It made no `gh` call and left `git status --short` empty.
- Reuse and parsing: `scripts/owner-register-digest.ts:49-60` runs
  `npm run --silent verify:human-register` and `npm run --silent owner:queue`.
  `scripts/verify-human-register.ts:84,89-90,98-99,105-106` emits the evidence-file, anchor-text,
  tracked-plan-gone and closed-plan problem lines that
  `classifyRegisterProblem` (`scripts/owner-register-digest.ts:179-183`) classifies as
  `drifted-anchor`, `closed-plan` or `other`. `scripts/print-owner-queue.ts:25-48` prints the
  summary, hard/soft headings and row lines the digest parses.
  `HUMAN_REGISTER_ITEMS` is exported at `src/domain/humanAttentionRegister.ts:1134`, and the
  digest maps each row to its `action` ask at `scripts/owner-register-digest.ts:285-291` and
  `:566-570`. The issue sections and clean result are in `formatOwnerRegisterDigest` at `:294-405`.
- Issue constants and reporting: `scripts/owner-register-digest.ts:62-64` sets marker
  `<!-- owner-register-digest -->`, label `owner-register-digest` and title
  `Owner register liveness digest`, all matching page lines 53-54. Normal runs set
  `process.exitCode = 0` at line 616, and the fatal handler also sets it to 0 at line 637.
  Report-only wording in the body is at lines 325 and 403. The temp report file is under
  `os.tmpdir()` (lines 459-461) and removed in `finally` (lines 535-537).
- Tests: `src/domain/__tests__/ownerRegisterDigest.test.ts` has 10 tests. They cover the clean
  report, a simulated moved evidence anchor, a simulated closed tracked plan, both output
  parsers, the one-line ask, the dry run and tool errors. They inject `runCheck` and
  `publishReport` and do not touch GitHub or edit the register.
  `npx vitest run src/domain/__tests__/ownerRegisterDigest.test.ts` passed 10 of 10.
- Never-touches list: the script and workflow write no register, prompt, scorecard,
  `AskKim/Pedigree`, deploy, budget, ceiling, verify-threshold, other-workflow or
  `export/`/`import/`/`upload/`/`old/` path. They only read the register, verify output and owner
  queue output and write the external rolling issue, label and GitHub step summary.

### Notes (not counted as breaks)

- Page line 41 calls the `repo-ops.yml` workflow "Repo Operations"; the workflow display name is
  `Repository Operations` at `.github/workflows/repo-ops.yml:10`, and its cron is `0 2 * * 0` at
  line 16. The schedule and workflow match. The page line 42 phrase "the failed-branch cleanup"
  likewise matches `.github/workflows/cleanup-failed-branches.yml`, whose workflow name is
  `Cleanup Failed Queue Branches` and whose cron is `17 */6 * * *` at line 31. Neither caused a
  wrong schedule or missing pointer, so neither is counted as a break.
- Page line 11 says "never changes a file" and line 52 says "changes no repository file". The
  script writes a temporary report file under `os.tmpdir()` (lines 459-461) and appends to
  `GITHUB_STEP_SUMMARY` when that environment variable is set (lines 606-609). Both are outside
  the repository, and the dry run left the worktree clean. This is not counted as a break.
- The page gives no live row count; the current dry run has 65 open rows (11 hard, 54 soft), so
  the older 64-row figure in the linked state page does not make this rule page stale.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `1ded78620414eda2885e9b16be6746f1f59d7e68` (`1ded78620`), fetched
on 2026-12-17 at branch prep. The read branch is
`queue-1797534149620-owner-register-digest-fresh-eyes`, cut from that tip. The source page,
workflow, script, tests, state page and register were read directly; the source page was not
edited. Only this findings page and the two README rows are changed. No code, copy, gate or test
changed.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; binding rules loaded and receipt refreshed |
| `git fetch origin main` | fresh `origin/main` `1ded78620414eda2885e9b16be6746f1f59d7e68`; branch cut from it |
| Work shape fetch | `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md` HTTP 200, 11,422 bytes |
| Target read | all 62 lines / 49 non-blank; blob `66c61cf5912aeb3bc37298ef8263d84c9eda7d4b`; links resolve; no bridge-repo name |
| Source history | `git log -- docs/agent/rules/OWNER_REGISTER_DIGEST.md`: only `60046946d` 2026-12-17T13:37:04+00:00 `Add daily owner register liveness digest job` |
| Workflow probe | `.github/workflows/owner-register-digest.yml:18,22-23,25-27,29-30,37-39,41-45,56-61`; all work shape schedule crons unique at 09:27 UTC |
| Script probe | `scripts/owner-register-digest.ts:49-64,170-176,179-183,285-291,294-405,452-538,545-616,619-638` |
| Queue and register probe | `scripts/print-owner-queue.ts:25-48`; `scripts/verify-human-register.ts:84,89-90,98-99,105-106`; `src/domain/humanAttentionRegister.ts:1134` |
| Live dry run | `npx tsx scripts/owner-register-digest.ts --dry-run` exit 0 at 2026-12-17T18:59:17Z; 65 open rows (11 hard, 54 soft); clean result; no `gh`; `git status --short` empty |
| Focused tests | `npx vitest run src/domain/__tests__/ownerRegisterDigest.test.ts` 10 passed / 10 |
| Standing checks | `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check` run on this branch before landing; results are in the landing report |
| Existing index rows | `docs/README.md:69,596`; `docs/agent/README.md:322`; new findings page plus one row in each README |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-6 | SPDX header, title, Last-Edited Timestamp | match |
| 8 | PART 1 heading | match |
| 10-11 | Workflow runs daily 09:27 UTC and by manual dispatch on newest `main`; never changes a file | match cron, dispatch and `ref: main`; no repository file changed; temp summary note |
| 13-20 | Two things; runs both checks; rolling issue has open rows, drifted anchors, closed plans and clean result | match script and live dry run; break 1 covers the issue lookup claim at 53-56 |
| 22-24 | Report-only; no register edit, push or PR; Kim's or Bo's call | match workflow permissions and script; no git push or PR command |
| 26-28 | Read row, fix on branch through Merge Train; register path | path exists and matches; branch flow matches current process |
| 30-32 | Actions → Owner Register Digest → Run workflow on `main`; local dry run prints issue body and changes nothing | match workflow name, dispatch and live dry run |
| 34-36 | Links to script, workflow and state page | all three exist and resolve |
| 38 | PART 2 heading | match |
| 40-43 | Workflow name, cron, dispatch and clear schedule slot | match all cited crons; note uses short name "Repo Operations" for `Repository Operations` |
| 44-45 | Script path; `--dry-run` runs both checks and prints issue text without `gh` | match code and dry run |
| 46-49 | Reuse verify and queue checks; parse output; join one-line asks; classify problems | match `REGISTER_CHECKS`, parsers, `HUMAN_REGISTER_ITEMS` map and classifier |
| 50-52 | Permissions, default token, no secrets, no branch, no repository file change | match workflow lines and script; no secrets or write step |
| 53-56 | Issue label/title/marker, marker search, first-match edit, label on create, every run update, exit 0 | break 1: search is `owner-register-digest in:body` not the exact marker, and the edit path changes only the body; title, marker, create label flow and exit 0 match |
| 57-59 | Tests cover listed cases and never touch GitHub or edit the register | match 10-test file; focused test passed |
| 60-62 | Never touches list | match script and workflow read-only paths; no bridge repo name; `AskKim/Pedigree` appears only in page text at line 60 |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No source-page edit, code or copy change.
