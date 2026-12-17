SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Landing rule fresh-eyes read — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/LANDING.md`](../rules/LANDING.md) on fresh `origin/main` `10cf01af5` (`10cf01af5f2d919d7b6e1abf80eda3c539b4f4dd`). All 368 lines were read word for word and each path, command and rule was checked against the tree. The rule page was not edited; no code, copy, `TAG_READINESS` or verdict changed.

**Result: 9 breaks.** Each row names the line and a one-sentence fix.

**Fix status (2026-12-17):** all nine breaks are fixed in [`LANDING.md`](../rules/LANDING.md) in `5c7649197`. No scripts, workflows, gates, `.githooks` or merge-train files changed.

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 9, 72-79, 83, 86-89, 97-102 | Part 1 says an agent runs `npm run land`; line 83 says a cloud shell has no GitHub credentials, so "push the branch through the connected GitHub push"; the rest gives no cloud-chat command. | In this cloud shell `GH_TOKEN` and `GITHUB_TOKEN` are unset and `GIT_TERMINAL_PROMPT=0 git push --dry-run origin HEAD:refs/heads/landing-fresh-eyes-probe` exits 128: `fatal: could not read Username for 'https://github.com': terminal prompts disabled`. `scripts/land.ts` pushes through `origin`, so `npm run land` cannot enqueue from here; the connected GitHub push (`cloud_git push` to the `queue-*` branch) is the route that landed this page. Line 83 names neither the tool nor the branch shape, and lines 9, 72 and 86 give no cloud exception. | In Part 1 and at the `npm run land` bullet, name the cloud-chat route (`cloud_git push` a `queue-<unix_ms>-<shortsha>` branch), say `npm run land` needs shell push credentials (only `--dry-run` works without them), and say to check `git fetch` / `git merge-base --is-ancestor` by hand when using the connected push. |
| 49-53, 312-314 | Lines 50-53 say `.githooks/pre-push` runs the gates through `npm run pre-merge:check -- --merged`, and "both sentences hold: one is the history, one is the hook's remaining job"; line 314 says "`.githooks/pre-push` runs them on it through `npm run pre-merge:check -- --merged`". | `.githooks/pre-push` says it "no longer fetches `origin/main` and no longer invokes `pre-merge:check`"; it only blocks a direct push to `refs/heads/main` unless `MERGE_TRAIN=1` and blocks tracked files with conflict markers. Lines 105-108 on the same page already state this, and `npm run pre-merge:check -- --merged` remains an opt-in diagnostic. | Drop "both sentences hold" and the line 314 parenthetical; say the hook is the fast two-check guard only and `pre-merge:check -- --merged` is opt-in, not run by the hook. |
| 39, 159 | `defaultRunChecks` is "at lines 171-200 of `scripts/merge-train.ts`" (line 39) and "(lines 171-200)" (line 159). | `scripts/merge-train.ts` defines `defaultRunChecks` at line 217 and closes it at line 258; its four steps are at lines 221-229. | Update both references to lines 217-258. |
| 90-94 | The train "resets only the generated paths listed in `scripts/merge-integrity.json`", with "`git checkout --ours` on every generated path" then rebuild through `scripts/post-git-merge.sh`. | `scripts/merge-train.ts` runs `git checkout --ours -- ...unmerged` on the unmerged paths after the merge (lines 490-509); if any unmerged path is not a regenerated path it quarantines instead. Other renders merge through their `.gitattributes` driver; `scripts/post-git-merge.sh` then rebuilds the renders. The train also runs `npm run rules:load` before checks (line 620). | Say conflicting regenerated paths are resolved with `git checkout --ours` (a non-regenerated conflict quarantines), other renders use their `merge=<driver>` attribute, and `post-git-merge.sh` rebuilds all renders. |
| 61-64 | "Each part below is the source page's body, verbatim ... every command, gate name, path, count, defect id, merge sha and date is as the source wrote it." | The archived sources are under `docs/archive/agent/` and differ. `LANDING_WINDOW.md` lacks the line 83 cloud-chat sentence and lines 13-14 cleanup/quarantine additions, and has the older "tip fully merged" checking wording. `MERGE_INTEGRITY.md` says `docs/agent/BROWSER_GATES_ROOTLESS.md` where this page says `docs/agent/rules/BROWSER_EVIDENCE.md`. The source names in the table on lines 32-34 give no archive path. | Say the page is merged from the archived sources "with later edits marked", or update the archives to match, and give the archive path for each source. |
| 265-266 | Content leg 4: a path that changed on one side only "must match that side's blob; anything else is a content drop." | `scripts/lib/merge-integrity.ts` uses `sideChangeCarried` (lines 197-226 and 365-368): a file is a content drop when the merge lacks lines that side added since the merge base. A resolution edit that keeps those lines and adds more passes; the comment records the 2026-12-13 `v3-blockers` merge that exposed the old blob comparison. | Say a file is a content drop when the merge lacks lines the side added since the merge base, and a resolution edit that keeps those lines passes. |
| 326 | Ledger row 5: "All 17 are pinned (29 paths total)." | `scripts/merge-integrity.json` now has 23 `mustExist` entries covering 22 unique paths (the duplicate is `docs/agent/rules/BROWSER_EVIDENCE.md`); it held 29 paths at `1f482d76`. | Say "29 paths at `1f482d76`; the config now holds 23 entries covering 22 unique paths", and remove or explain the duplicate. |
| 333 | Ledger row 12: the restored `entries/imp-612.ts` and `prose/imp-612.ts` are "both ... pinned in `mustExist` so leg 1 fails a repeat drop." | Neither path exists in the tree or in current `mustExist`; the improvement registry was retired in `a93e38dae` ("Retire the improvement registry for the decision ledger"). | Mark row 12 as historical and say the registry was retired in `a93e38dae`, so those paths and pins no longer exist. |
| 341-349 | "none of the seven plans in `docs/plans/`" names the campaign; at `a846c6d2` the commands read "7 plan files, 41 open rows, 0 live claims, 1 quiet claim". | `docs/plans/` holds 25 files. `npm run verify:plans` exits 0 with `PLANS mine=none claimed=0 quiet=1 open=17`; `npm run plans:claim -- list` shows 17 open plans and 1 quiet claim. No plan names the campaign; the only grep hit is the merge-integrity gate in `workorder-coverage-repo-sweep-3`. | Drop the hard-coded "seven/7/41" counts or label them as the `a846c6d2` snapshot, and say no plan file names the campaign. |

**Fix status by row (2026-12-17).** Each original break is fixed in `5c7649197`:

- Lines 9, 72-79, 83, 86-89, 97-102 — fixed in `5c7649197`: the cloud-chat route is named (connected GitHub tools push the `queue-*` branch, then check `origin/main` by hand), `npm run land` notes its shell credential need, and a cloud chat runs `verify:landing-tree` before the push.
- Lines 49-53, 312-314 — fixed in `5c7649197`: `.githooks/pre-push` is the fast two-check guard only, and `pre-merge:check -- --merged` is opt-in and never invoked by the hook.
- Lines 39, 159 — fixed in `5c7649197`: `defaultRunChecks` line references now say 217-258.
- Lines 90-94 — fixed in `5c7649197`: the train runs `git checkout --ours` only on unmerged paths (all must be regenerated or the branch quarantines), other renders use their `merge=<driver>` attribute, and `post-git-merge.sh` rebuilds the renders.
- Lines 61-64 — fixed in `5c7649197`: the "verbatim" claim is replaced by an archived-source note naming the later edits and the `docs/archive/agent/` path.
- Lines 265-266 — fixed in `5c7649197`: the content leg checks that lines the side added since the merge base are kept; a resolution edit that keeps them passes.
- Line 326 — fixed in `5c7649197`: the row says 23 entries covering 22 unique paths now and names the `node -e` command that prints the current counts.
- Line 333 — fixed in `5c7649197`: row 12 records that `a93e38dae` retired the improvement registry, so the `imp-612` paths and their `mustExist` pins are gone.
- Lines 341-349 — fixed in `5c7649197`: the hard-coded plan counts are gone, and the page names `npm run verify:plans` and `npm run plans:claim -- list` to print them.

### What matched

- All current named paths exist: `scripts/land.ts`, `scripts/merge-train.ts`, `scripts/merge-integrity.json`, `scripts/post-git-merge.sh`, `scripts/verify-landing-tree.ts`, `scripts/verify-merge-integrity.ts`, `scripts/lib/merge-integrity.ts`, `scripts/gates.json`, `.github/workflows/land-queue.yml`, `ci.yml`, `preflight.yml`, `guardrails.yml`, `.githooks/pre-push`, `.githooks/post-merge`, `docs/agent/state/REMAINING_WORK.md`, `prompts/preflight/uni/scripts/gen-preflight.mjs`, `src/app/adminPlanRunSummary.ts`, `docs/agent/rules/BROWSER_EVIDENCE.md` and `docs/plans/`. The archived sources exist under `docs/archive/agent/`.
- All `npm run` names in the page exist in `package.json`: `land`, `verify:gates`, `preflight:lint`, `verify:bundle-budget`, `verify:landing-tree`, `pre-merge:check`, `verify:merge-integrity`, `verify:plans`, `plans:claim` and `plans:sync`.
- The four checks and their order match `defaultRunChecks` lines 217-258: `verify:gates`, `preflight:lint`, `gen-preflight`, `verify:bundle-budget`. `gen-preflight` is absent from `scripts/gates.json`, as line 173 says.
- The page's guard prose matches the code except the stale content-leg sentence: five legs, `mustExist`, merge range from `HEAD` then `origin/main` then `FETCH_HEAD`, `allowedDrops` excusing only named paths, whole-tree and content checks, `.gitattributes` driver check, `ignorePathPrefixes` for plans, and the `SKIP` note in a shallow clone. `ci.yml` runs `verify:merge-integrity` (line 139) and `verify:landing-tree` (line 163); the checkout is shallow, so leg 1 is the leg CI keeps.
- `npm run land -- --dry-run` exits 0 and prints the queue plan. `verify:landing-tree` passes. The hook blocks direct pushes to `main` unless `MERGE_TRAIN=1`.
- Cleanup rules match. Lines 13-14 and 122-128 agree with `docs/agent/rules/HOUSEKEEPING.md` (quarantined `failed-*` branch is not dead; resubmit on a fresh `queue-*` branch, then delete its own `failed-*` branch) and with `.github/workflows/cleanup-failed-branches.yml` plus `scripts/cleanup-failed-branches.ts`: delete only when all changes are on fresh `origin/main` (`git cherry` shows no `+`, including ancestor, patch-equivalent or merge-only); keep any branch with a `+` line, a fetch or ref error, the protected branches `failed-1797174786868-2df7169` and `failed-1797425408934-022acf1`, or younger than the 24-hour grace period; only `failed-` names with no slash are candidates. The train deletes its `queue-*` branch only after the landing is an ancestor of `main`, and a leftover queue branch is drained again.

### Notes (not counted as breaks)

- Line 14 says "the two named branches" and "the grace period" but names neither the two branches nor the 24-hour value; both are in `scripts/cleanup-failed-branches.ts` (lines 96-99 and 430). The rule itself matches.
- Line 102 says "CI runs it on every push"; `ci.yml` skips pushes to `queue-*`, `failed-*` and `backup/*`, as lines 109-113 also note. The gate runs on every push CI reads, including the train's push to `main`.
- `npm run verify:merge-integrity` timed out at 120 s in this shell; the gate script and its JSON/anchor paths were checked by reading, not by waiting for a full-history run. That is a slow local check, not a stale page instruction.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `10cf01af5f2d919d7b6e1abf80eda3c539b4f4dd` (`10cf01af5`). The branch was rebased onto `10cf01af5` before the checks. `docs/agent/rules/LANDING.md` is 368 lines and unchanged from `8af736459` through `10cf01af5`; its last change is `b4c7c7230`. Read-only on the rule page; docs only.

**Commands run.**

| Command | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt written to `/tmp/pf-rules-receipt.*.json` |
| `npm run land -- --dry-run` | exit 0; printed the queue plan and push target |
| `npm run verify:landing-tree` | PASS |
| `GIT_TERMINAL_PROMPT=0 git push --dry-run origin HEAD:refs/heads/landing-fresh-eyes-probe` | exit 128: `fatal: could not read Username for 'https://github.com': terminal prompts disabled` |
| `npm run verify:plans` | exit 0: `[verify:plans] PLANS mine=none claimed=0 quiet=1 open=17` |
| `npm run plans:claim -- list` | exit 0: 17 open plan(s), 1 claim (`workorder-android-sign-in-return`, quiet, 49.4h) |
| `npm run verify:merge-integrity` | timed out at 120 s; not waited out (see Notes) |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-4 | SPDX and title | match |
| 6-22 | human landing, quarantine, cleanup, merge-integrity pointer | break at line 9 (cloud path); lines 13-14 cleanup rule match |
| 23-34 | developer intro, source table, why facts remain | match; source names have no archive path (noted under line 61 row) |
| 36-46 | two readings of train checks, four-step reading | break at line 39 (`defaultRunChecks` lines) |
| 47-53 | pre-push hook history and remaining job | break at lines 49-53 |
| 55-64 | contents and verbatim claim | break at lines 61-64 |
| 66-114 | Part 1 body: cloud path, land, train, landing tree, hook, CI ignore | breaks at 72-79/83/86-89/97-102 and 90-94; rest matches |
| 115-142 | retired `--require-tip` and `--direct`, checking a landing, quarantine cleanup | match (cleanup matches HOUSEKEEPING/workflow/script) |
| 143-180 | Part 2 four-step reading, GitHub checks never consulted, `DEV_PAGES_REPO`, other chats' bytes, `gen-preflight`, queue advice | break at line 159 (`defaultRunChecks` lines); rest matches |
| 181-233 | Part 3 drop account, evidence, why `git log` hides it, why it spreads | match (historical paths/dates kept as record) |
| 234-286 | five guard legs, `mustExist`, `allowedDrops`, shallow `SKIP` | break at lines 265-266 (content leg); rest matches |
| 287-315 | repairing a drop, landings must merge, hook parenthetical | break at line 314 (hook); rest matches |
| 316-355 | findings ledger, coverage note, campaign open items, plan counts and snapshot | breaks at lines 326, 333, 341-349; rest matches |
| 356-368 | 2026-12-13 stale allowance removal and range rule | match |

**Checks for this findings page.** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results are in the landing report. No rule-page edit, code, copy, `TAG_READINESS` or verdict changed.
