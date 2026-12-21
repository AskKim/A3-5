SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Landing rule read — 2026-12-20

**Last-Edited Timestamp:** 2026-12-21

**Base:** fresh `origin/main` from `AskKim/A3-5`, `7fffb577177f36b56c406fef873059b19be1820b` (`git fetch origin +refs/heads/main:refs/remotes/origin/main`, then `git log --oneline -1 origin/main` -> `7fffb5771 Merge remote-tracking branch 'origin/queue-1797817999226-5adc2b3'`). The target page was last changed at `1ea3321ae` and is 416 lines.

**Job:** fresh cold read of [`docs/agent/rules/LANDING.md`](../rules/LANDING.md). Read-only on the page in this round: no line of `LANDING.md` was edited in this round. Docs only: no source, test, workflow, gate, rule or budget file changed. Every row below is the input for the fix round.

## PART 1 — FOR HUMANS

I checked the landing page against the same commit's scripts, workflows, hooks, gate list, config and git history. I checked **36 claim groups**: **26 hold** and **10 break**. Six more statements are measurements, dynamic checks or cross-repository facts that this repository cannot prove; they are listed at the end and are not counted.

The breaks that cost the team most:

- The train's check list is wrong. The page says `defaultRunChecks` runs exactly four steps, with `verify:bundle-budget` as step 4. That function does not exist in `scripts/merge-train.ts`. The code has `defaultRunFastChecks` (three steps: `verify:gates -- --skip-build`, `preflight:lint`, `gen-preflight`) and `defaultRunBuildChecks` (two steps: `verify:audit-budget -- --build`, `verify:bundle-budget -- --reuse-keeper-dist`), with the build pair run once per drain. The page's own per-drain batching bullet at line 135 describes this correctly, so Part 2 contradicts both the code and another part of the same page.
- The schedule line is wrong: the page says `*/5 * * * *`; `.github/workflows/land-queue.yml:35` is `*/15 * * * *`.
- The Part 3 evidence table names the wrong dropped files for all three 2026-12-02 merges. The listed files are files the merge **has** and the second parent lacked; the files actually missing from the merge relative to the second parent are different ones (for example `4e191c53` dropped `imp-580.ts`, not `imp-581.ts`).
- The page sends readers to `refs/claim/base`, which does not exist on `origin` and is named nowhere else in the tree.
- The page says CI still runs leg 1 of `verify:merge-integrity`; no workflow invokes that gate. CI runs `verify:landing-merge` instead, which is a different gate.

### What was read and at which commit

- `git fetch origin +refs/heads/main:refs/remotes/origin/main` -> `7fffb577177f36b56c406fef873059b19be1820b`; `git merge --ff-only origin/main` to read the working tree at that tip.
- `docs/agent/rules/LANDING.md` (416 lines).
- Source read on that tree: `package.json`; `scripts/land.ts`; `scripts/lib/pushGuard.ts`; `scripts/merge-train.ts`; `scripts/run-gates.ts`; `scripts/gates.json`; `scripts/verify-landing-merge.ts`; `scripts/lib/merge-integrity-landing.ts`; `scripts/verify-merge-integrity.ts`; `scripts/lib/merge-integrity.ts`; `scripts/merge-integrity.json`; `scripts/post-git-merge.sh`; `scripts/pre-merge-check.ts`; `scripts/cleanup-failed-branches.ts`; `.githooks/pre-push`; `.gitattributes`; `.github/workflows/land-queue.yml`, `ci.yml`, `preflight.yml`, `guardrails.yml`, `cleanup-failed-branches.yml`; `.nvmrc`; `docs/agent/rules/WORK_ORDER_PROTOCOL.md`; `docs/agent/LIVE_DOCS.txt`.
- Git evidence: `git rev-parse`, `git merge-base --is-ancestor`, `git diff --name-status <merge>^2 <merge>`, `git show --stat` over the ledger commits, `git show a846c6d2:.nvmrc` and `a846c6d2:package.json`, `git ls-remote origin 'refs/claim/*'`.
- Checks were run on this landing: see PART 2.

### Claims that hold (26)

| # | Page line(s) | Claim | Source proof on `7fffb5771` |
| --- | --- | --- | --- |
| H1 | 8-21, 76-85 | `main` takes landings from the Merge Train; `queue-*` waits, `failed-*` keeps commits; cleanup deletes only a proved-landed `failed-*` branch, keeps the two named branches and the grace period | `.github/workflows/land-queue.yml`; `scripts/merge-train.ts`; `.github/workflows/cleanup-failed-branches.yml:4-14,29-31,68-76`; `scripts/cleanup-failed-branches.ts` (`PROTECTED_FAILED_BRANCHES`, `MIN_AGE_HOURS`) |
| H2 | 17-20, 225-228 | `verify:landing-merge` runs on every landing and compares the landing merge with its two parents; `verify:merge-integrity` is the deeper audit since `cutoff` | `package.json:131-132`; `scripts/gates.json:40`; `.github/workflows/ci.yml:239-240`; `scripts/verify-landing-merge.ts:5-13,22-37`; `scripts/lib/merge-integrity-landing.ts`; `scripts/verify-merge-integrity.ts:27-39` |
| H3 | 22, 133-135 | `gen-preflight` script and `verify:landing-tree` exist; `--no-wait` returns at once; `gen-preflight` is `preflight:gen` in `package.json` and the exact node command is on the page | `prompts/preflight/uni/scripts/gen-preflight.mjs`; `package.json:61`; `scripts/verify-landing-tree.ts`; `scripts/land.ts:284-285,348-351` |
| H4 | 92-97 | `npm run land` refuses a dirty tree, conflict markers and test-made files; pushes `HEAD` to `refs/heads/queue-<unix_ms>-<shortsha>`; supports `--dry-run`, `--no-wait`, `--sha`, `--repo`, `--timeout`; polls `origin/main` and the `merge-train` status | `scripts/land.ts:22-30,168-192,284-328,330-360`; `scripts/lib/pushGuard.ts:12-37` (`queue-${now}-${commit.slice(0, 7)}`) |
| H5 | 98-110 | `land-queue.yml` runs `scripts/merge-train.ts`; merges `--no-ff`; keeps additive rows only in `docs/README.md` and `docs/agent/README.md`; resets `regeneratedPaths` to ours before rebuild; rebuilds via `post-git-merge.sh`; quarantines to `failed-<id>` and sets `merge-train` failure; fast-forwards `main` | `scripts/merge-train.ts:284-446,884,902-952,1064-1069,1119-1128`; `.github/workflows/land-queue.yml:132-144` |
| H6 | 111-119 | `verify:landing-tree` is a gate, runs in `land` before queueing and in CI on pushes CI reads; the script names the stray path | `scripts/gates.json:50`; `scripts/land.ts:298-312`; `.github/workflows/ci.yml:260-261`; `scripts/verify-landing-tree.ts` |
| H7 | 120-123 | `.githooks/pre-push` blocks direct pushes to `refs/heads/main` without `MERGE_TRAIN=1` and blocks conflict markers; `pre-merge:check -- --merged` stays an opt-in diagnostic | `.githooks/pre-push:23-42`; `scripts/pre-merge-check.ts:51-60,74-75` |
| H8 | 124-128 | `ci.yml`, `preflight.yml` and `guardrails.yml` ignore `queue-*` and `failed-*`; `land-queue.yml` triggers on `queue-*` separately | `.github/workflows/ci.yml:22-26`; `preflight.yml:14-16`; `guardrails.yml:14-16`; `land-queue.yml:30-36` |
| H9 | 135 | Per-drain batching: clean branches merge first, then `post-git-merge.sh`, fast gates, and (unless docs-only) `verify:audit-budget -- --build` and `verify:bundle-budget -- --reuse-keeper-dist` once per drain, with one-by-one fallback | `scripts/merge-train.ts:584-610,1038-1117,1282-1382`; `scripts/post-git-merge.sh` |
| H10 | 137-150 | `--require-tip` and the `--direct` path are gone; plans live in `AskKim/staging` `plans/` and are read-only from A3-5 (the plan-lifecycle phrase is B10) | `scripts/land.ts` has no direct path; `.githooks/pre-push:10-16`; `docs/agent/rules/WORK_ORDER_PROTOCOL.md:32,41` |
| H11 | 152-165 | Manual check commands work; `land` prints `LANDED <sha> on main`; cleanup waits for fresh `origin/main` and zero `+` lines from `git cherry` | `scripts/land.ts:353-360`; `.github/workflows/cleanup-failed-branches.yml:4-10`; `scripts/cleanup-failed-branches.ts` |
| H12 | 191-195 | CI coverage step is `continue-on-error: true` and never blocks; `DEV_PAGES_REPO` changes the sitemap/precache measurement in `verify:bundle-budget` | `.github/workflows/ci.yml:168-174`; `scripts/verify-bundle-budget.ts:21-26,155-156`; `scripts/verify-audit-budget.ts:17,276` |
| H13 | 199-205 | Additive-row resolution keeps both rows only for simple additions; any edit/delete/non-row/malformed conflict quarantines; `gen-preflight` is not in `verify:fast` or `verify:gates` | `scripts/merge-train.ts:348-392`; `package.json:59`; `scripts/gates.json` (no `gen-preflight`) |
| H14 | 234-236 | The three merges `8956134b`, `4e191c53`, `87b67eee` are on `main`, have `tree(M) == tree(M^1)` and a differing `tree(M^2)` (the dropped-file lists are B6-B8) | `git rev-parse <m>^{tree} <m>^1^{tree} <m>^2^{tree}` for each sha |
| H15 | 249-254 | `git log --full-history --all -- <path>` is the command that shows merges history simplification hides | git history-simplification behaviour; command syntax is valid |
| H16 | 264-275 | `verify:landing-merge` reads the landing merge, its two parents and merge base, and `scripts/merge-integrity.json`; it flags deletions and older copies; `allowedDrops` names only exact paths | `scripts/lib/merge-integrity-landing.ts:21-37,181-283`; `scripts/merge-integrity.json` |
| H17 | 280-317,330-331 | `verify:merge-integrity` implements the tree, merges, shape, content and strategy legs; `mustExist` has 23 entries covering 22 unique paths; `ignorePathPrefixes` includes `docs/plans/`; shallow clone prints `SKIP` and keeps leg 1 | `scripts/lib/merge-integrity.ts:289-533`; `scripts/merge-integrity.json:2-46`; node count prints `23 22`; `scripts/lib/merge-integrity.ts:303,317-320` |
| H18 | 319-324 | Leg 5 fails a `regeneratedPaths` render with no `merge=<driver>` line in `.gitattributes`, naming the file | `scripts/lib/merge-integrity.ts:159-185,517-523`; `.gitattributes` lines with `merge=` |
| H19 | 333-354 | Repair hints name `^1`, `^2` or `^1 or ^2`; checkout/verify commands work; `allowedDrops` entries are `{merge, paths, reason}` and stale entries fail the deep audit | `scripts/lib/merge-integrity.ts:497-513,525-532`; `scripts/merge-integrity.json:67-93` |
| H20 | 356-361 | Never land with `-s ours`/whole-tree `--ours`; the pre-push hook only blocks direct `main` pushes and conflict markers; `pre-merge:check -- --merged` is opt-in | `.githooks/pre-push:23-42`; `scripts/pre-merge-check.ts:51-60` |
| H21 | 363-380 | Every commit sha in the findings ledger is on `main`, and the subjects/stats match the rows; checked row 4 counts `1` at `69b53560` and `0` at `19b0e22f`, row 5 current `23/22`, and the diffs for `69b53560`, `19b0e22f`, `1f482d76`, `c69173e2`, `21097665`, `57a96c00`, `b15ef0b9`, `31282980` and `b2860d17` | `git merge-base --is-ancestor <sha> origin/main` for all cited shas; `git show --stat`; `git show <sha>:scripts/merge-integrity.json` counts |
| H22 | 382-386 | At `a846c6d2`, `.nvmrc` was `26` and `engines.node` was `>=26` (current tree is `.nvmrc` `22`, `engines.node` `>=22`) | `git show a846c6d2:.nvmrc`; `git show a846c6d2:package.json` lines 125-127; current `.nvmrc`; `package.json:176-177` |
| H23 | 388-397 | `REMAINING_WORK.md`, `WORK_ORDER_PROTOCOL.md` and `AskKim/staging` `plans/` exist; plan claims live on the wire; the snapshot table is gone (plan-lifecycle wording is B10) | `docs/agent/state/REMAINING_WORK.md`; `docs/agent/rules/WORK_ORDER_PROTOCOL.md`; `AskKim/staging` `plans/`; this page lines 399-403 |
| H24 | 405-409 | `allowedDrops` no longer names merge `d31edabb4`; `622b309b6` is on `main` | `scripts/merge-integrity.json` (no `d31edabb4`); `git merge-base --is-ancestor 622b309b6 origin/main` |
| H25 | 57-70 | Contents anchors `#part-1-body`, `#part-2-body`, `#part-3-body` resolve to the three `a id` anchors on the page | the page's own anchor lines 70, 167, 210 |
| H26 | 30-36, 394-396 | Named local paths exist: `docs/agent/state/REMAINING_WORK.md`, `docs/agent/rules/WORK_ORDER_PROTOCOL.md`, `docs/agent/rules/BROWSER_EVIDENCE.md`, `prompts/preflight/uni/scripts/gen-preflight.mjs` | file existence on `7fffb5771` |

### Breaks — one row per break (10)

All rows are on tip `7fffb5771`; `LANDING.md` is untouched.

| # | Page line(s) | Source line(s) on `7fffb5771` | What is wrong |
| --- | --- | --- | --- |
| B1 | 38-48, 107, 173-177, 181-188 | `scripts/merge-train.ts:584-610,1038-1117` | The page names `defaultRunChecks` and says it runs "exactly four steps" on the merged tree (`verify:gates`, `preflight:lint`, `gen-preflight`, `verify:bundle-budget`). No `defaultRunChecks` exists. The code runs `defaultRunFastChecks` (`verify:gates -- --skip-build`, `preflight:lint`, `gen-preflight`) and `defaultRunBuildChecks` (`verify:audit-budget -- --build`, `verify:bundle-budget -- --reuse-keeper-dist`) once per drain. Line 135 already says this correctly; line 107 also omits the two build checks. |
| B2 | 181 | `.github/workflows/land-queue.yml:34-35` | The page says the train starts on a `*/5 * * * *` cron. The workflow's cron is `*/15 * * * *`. |
| B3 | 99-100 | `scripts/merge-train.ts:470,1318-1328,1381-1382` | "drains `queue-*` in FIFO order" is not strict. Branches whose `queue-preflight` state is `failure` are drained after all clean branches, and duplicate-SHA branches pick the shortest name, not the oldest name. |
| B4 | 197 | `.gitattributes:11`; `scripts/post-git-merge.sh:65-87` | "a generated file such as `MODULES.md` conflicts on nearly every merge" is stale. `MODULES.md` has `merge=ours` in `.gitattributes`, so it does not land as a textual conflict; the post-merge hook rebuilds it. |
| B5 | 198 | `git ls-remote origin 'refs/claim/*'` returns empty; search of `docs/`, `scripts/`, `.github/`, `.githooks/` finds `refs/claim/base` only on this page | The page tells readers to merge `refs/claim/base` before pushing. That ref does not exist on the remote and is not created or read by any script or workflow. |
| B6 | 240, 244-245 | `git diff --name-status 8956134b^2 8956134b`: `D docs/plans/claims/handoff-coverage-gaps-5.json`, `D docs/plans/handoff-coverage-gaps-5.yaml`; `A` includes `imp-582.ts`, `prose/imp-582.ts` and the five test files | The table says `8956134b` dropped `imp-582.ts`, `prose/imp-582.ts` and five test files relative to its second parent. Those files are in the merge (as `A` relative to `^2`), and `6315a35b` is `8956134b^1`, not a fork point. The paths actually missing relative to `^2` are the two plan claim files in `docs/plans/`. Line 244-245's story about losing `imp-582` is wrong for the same reason. |
| B7 | 241 | `git diff --name-status 4e191c53^2 4e191c53`: `D src/domain/improvements/entries/imp-580.ts`, `D src/domain/improvements/prose/imp-580.ts`; `A` includes `imp-581.ts` and `prose/imp-581.ts` | The table says `4e191c53` dropped `imp-581.ts` and `prose/imp-581.ts` relative to its second parent. The merge has them (`A` relative to `^2`); what it dropped relative to `^2` is `imp-580` entry and prose. |
| B8 | 242 | `git diff --name-status 87b67eee^2 87b67eee`: `D src/domain/improvements/entries/imp-579.ts`, `D src/domain/improvements/prose/imp-579.ts`; `A` includes `scripts/hidden-payload-manifest.json`, `.ts`, the test and `claims/IMP-580.json` | The table says `87b67eee` dropped `scripts/hidden-payload-manifest.{ts,json}`, its test and `claims/IMP-580.json` relative to its second parent. The merge has all four (`A` relative to `^2`); what it dropped relative to `^2` is `imp-579` entry and prose. |
| B9 | 330-331 | `.github/workflows/` has no `verify:merge-integrity` invocation; `.github/workflows/ci.yml:239-240` runs `verify:landing-merge`; `scripts/gates.json` lists `verify:landing-merge`, not `verify:merge-integrity` | "CI still runs leg 1" is false. CI runs the separate `verify:landing-merge` gate; the `verify:merge-integrity` tree leg (leg 1) is not run by any workflow on this tip. |
| B10 | 149, 396 | `docs/agent/rules/WORK_ORDER_PROTOCOL.md:41`; `docs/agent/rules/WORK_ORDER_PROTOCOL.md:32` | "a finished plan is deleted in the run that finishes it, then moved to `plans/completed/`" cannot be done: a deleted file cannot then be moved. The protocol says the finished plan is deleted (`:41`); the staging `plans/README.md` says it is moved to `plans/completed/`. The page states both in one sentence and needs the owner's current rule. |

### What was not checkable from this repo (6)

- Line 277: the timings "about 3.8 seconds beside the old 179.2-second history scan" were not re-measured.
- Lines 384-386: the coverage percentages and test counts at `a846c6d2` are CI measurements, not present in the repo; only the commit's `.nvmrc` and `engines.node` values were checked.
- Lines 399-403: the list of nine plans and four deleted holders is a snapshot of `AskKim/staging`; its historical absence is not checkable from A3-5 alone.
- Lines 411-416: the claim that removing `allowedDrops` entry `d31edabb4` still fails on a plain `main` tip was not run; only the current config and `622b309b6` ancestry were checked.
- Lines 63-64: the archived source pages under `AskKim/buffy` `archive/agent/` are in another repository and were not fetched.
- Lines 207-208, 14: advice about waiting with a queue branch and a chat deleting its own `failed-*` branch is process guidance, not enforced by code this read found.

There is no wire-time rule (two UTC times and wait in minutes) on `LANDING.md`; the only wire mentions are merge auto-resolution (line 135) and the plan claim on the wire (lines 148, 395), so that checklist item did not apply to this page.

## PART 2 — FOR AI / DEVELOPERS

### Files changed in this landing

- `docs/agent/findings/LANDING_RULE_READ_2026-12-20.md` — this page.
- `docs/agent/README.md` and `docs/README.md` — findings rows for this page.
- `docs/agent/LIVE_DOCS.txt` — live-reader line for this findings page.
- `docs/agent/team/wire/chats.md` and regenerated `docs/agent/team/wire/INDEX.md` — one wire entry (author: `chats`, chat label `freebuff/8810271dbeaffb28f55537c0`).

`docs/agent/rules/LANDING.md` was not edited. No source, test, rule, gate, workflow, deploy, ceiling or bundle file changed.

### Checks for this landing

- `npm run audit:docs -- --check`
- `npm run verify:agent-doc-links`
- `npm run verify:agent-index`
- `npm run check:doc-claims`
- `npm run verify:gates`
- `git diff --check`
- `npm run wire:append -- --author chats --chat "freebuff/8810271dbeaffb28f55537c0" ...`
- `npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:live-docs`

### Fix status (2026-12-21)

`docs/agent/rules/LANDING.md` is fixed by this landing. All 10 rows were re-derived on fresh `origin/main` `100861264` and fixed; no row was a misread.

- B1 — fixed: the page now names `defaultRunFastChecks` (three fast steps per batch) and `defaultRunBuildChecks` (two build steps once per drain), with the `-- --skip-build` and `--reuse-keeper-dist` flags.
- B2 — fixed: the train cron now reads `*/15 * * * *`.
- B3 — fixed: the drain order now says clean preflight first, preflight-failing after, oldest first inside each group, shortest name for duplicate SHAs.
- B4 — fixed: `MODULES.md` is described as `merge=ours` with the post-merge hook rebuild, not a textual conflict.
- B5 — fixed: the page now says merge `origin/main`; `refs/claim/base` is gone.
- B6 — fixed: `8956134b` row now names the two `docs/plans/` claim files it dropped, and the paragraph uses the true first-parent story.
- B7 — fixed: `4e191c53` row now names `imp-580.ts` entry and prose.
- B8 — fixed: `87b67eee` row now names `imp-579.ts` entry and prose.
- B9 — fixed: the shallow-clone sentence now says CI runs `verify:landing-merge`, not the deep audit.
- B10 — fixed: both plan-lifecycle sentences now say the finished plan is deleted, with no `plans/completed/` move.
