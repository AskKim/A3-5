SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The `failed-*` quarantine branch pile — counts, mechanism and safe options, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

**Decision (Kim, 2026-12-16).** Kim chose **option 2**: delete the merged ones only, and keep the
unique-work branches. She also asked for the automatic cleanup. Later on 2026-12-16 she refined the
rule: delete a `failed-*` branch when all its changes are already on current `origin/main`,
including a branch whose changes reached main in another form (a patch-equivalent or merge-only
branch whose `git cherry` shows no `+` line); keep any branch with a `+` line, any change not on
main, any fetch or ref error, the two named branches, and branches inside the grace period. The
owner-register row `decision-quarantine-branch-pile` is closed and removed from the open queue as
its format requires. The facts and option table below are the 15:03 UTC snapshot that led to the
choice, kept as written. At that time no branch was deleted, renamed or pruned, and no cleanup
workflow was run.

**Looked at:** 2026-12-16 15:03 UTC (09:03 CST), right after
`git fetch origin 'refs/heads/*:refs/remotes/origin/*' --prune`. `origin/main` was at
`c2f32db0c0cf32b35cb671bec6e899ce78be5d14` (`c2f32db0c`), which was red in a build check (a render
test); another chat is fixing that.

**The short answer:** `origin` had **493 branches** at that time: **349 `failed-*`** and **144
others**. Of the 349 `failed-*` branches, **281 are already fully merged into `origin/main`**
(every commit is reachable from main), **68 are not** (they carry commits not reachable from main;
62 of those also carry a change whose patch is not on main), and **none share a tip with main**;
**10 branches share a tip with one other branch** (5 pairs). Of the 62 branches with unique work,
41 have a commit with the same subject on main and 21 do not; of those 21, 19 look superseded or
obsolete and **2 have no superseding evidence found** — the hands-off gate
(`failed-1797174786868-2df7169`) and the lesson 8 recovery-keys decision row
(`failed-1797425408934-022acf1`). Casey counted 342 of 479 earlier on 2026-12-16; the pile is still
growing (7 more `failed-*` and 14 more branches since then).

### Branches by prefix at 2026-12-16 15:03 UTC

| Prefix | Count |
| --- | ---: |
| `failed-*` | 349 |
| `queue-*` | 0 |
| `docs/*` | 23 |
| `fix/*` | 49 |
| `backup/*` | 1 |
| `release*` | 1 |
| `main` | 1 |
| **Named prefixes total** | **424** |
| `freebuff/*` | 37 |
| no slash (plain names) | 16 |
| `perf/*` | 3 |
| `dependabot/*` | 2 |
| `measure/*` | 2 |
| `walk/*` | 2 |
| `wire/*` | 2 |
| `check/*` | 1 |
| `chore/*` | 1 |
| `ci/*` | 1 |
| `team/*` | 1 |
| `test/*` | 1 |
| **Other prefixes total** | **69** |
| **All branches** | **493** |

The 16 no-slash branches are `AskKim-patch-1`, `audit-sweep-2026-12-14`, `bo-capabilities`,
`finding-import-receipt-words`, `finding-storage-cleared`, `job-10-delete-restore-counts`,
`job-13-qr-handoff`, `job-15-check-cost`, `job-16-cheap-check`, `job-23-one-thing-two-names`,
`job-8-network-and-full-storage`, `job4-empty-states-2026-12-14`, `regression-walk-2026-12-14`,
`regression-walk-desktop-2026-12-14`, `tag-walk-2026-12-14` and `v3-bar-recheck-2026-12-14`.

### The 349 `failed-*` branches

| Measure | Count |
| --- | ---: |
| Total `failed-*` branches | 349 |
| Fully merged into `origin/main` (tip is an ancestor of main; every commit reachable from main) | 281 |
| Not an ancestor of main (carries commits not reachable from main) | 68 |
| — of those, carries at least one commit/change not already on main (`git cherry` shows `+`) | 62 |
| — of those, all patches already on main (merge-only history; `git cherry` shows no `+`) | 6 |
| Same tip as `origin/main` | 0 |
| Shares an exact tip with another `failed-*` branch | 10 branches in 5 pairs |
| Distinct tip commits among the 349 | 344 |
| Age range (committer date) | 0.02 to 7.43 days; median 2.30 days |

The five shared-tip pairs (two branches each):

| Tip | Branches |
| --- | --- |
| `bfb76b039fca` | `failed-1797150213342-bfb76b0`, `failed-1797150618827-bfb76b0` |
| `bca31f335ba7` | `failed-1797153769659-bca31f3`, `failed-1797154069477-bca31f3` |
| `6674a48cbe34` | `failed-1797176974420-6674a48`, `failed-1797177269536-6674a48` |
| `1322f4945a92` | `failed-1797218661725-1322f49`, `failed-1797218730495-1322f49` |
| `6379a85a32a4` | `failed-1797234804244-6379a85`, `failed-1797235452598-6379a85` |

The 6 not-ancestor branches whose patches are already on main are merge-only history:
`failed-1797220914590-b9b4c79`, `failed-1797330768549-9b870f7`, `failed-1797342408637-f4e7197`,
`failed-1797346193064-0b27627`, `failed-1797359395474-9ed3cef` and
`failed-1797429744327-1048311`.

### The 62 branches with unique work

All 62 have at least one commit whose patch is not on `origin/main`. Of these, **41** have a commit
with the **same subject on `origin/main`**; they look superseded, though a matching subject alone
does not prove every line landed. The **21** with no same-subject commit on main are listed here.
Ages are from 2026-12-16 15:03 UTC.

| Branch | Tip | Age | One-line subject of the unique commit | Looks already superseded? |
| --- | --- | --- | --- | --- |
| `failed-1796791294452-cec8a49` | `cec8a4944e` | 7d 10h | Cut pre-V3 Vitest overhead and decouple routine slices from coverage | Yes: main has `86121ae35` (memoize sql.js, 12 DOM-free suites in node) and `test:changed` in `package.json`. |
| `failed-1796914215225-b9e0c6c` | `b9e0c6c953` | 6d 0h | chore(plans): release the quiet coverage storage claim | Obsolete: the plan file is gone from main. |
| `failed-1796947821476-c5a0443` | `c5a04437ab` | 5d 14h | Check dev-repo push permission before the copy | Yes: `2e7b6efc9` landed the dev-repo write check; main's workflow has it. |
| `failed-1796948075751-170453d` | `170453d68b` | 5d 14h | Check dev-repo push permission before the copy | Yes: same work as `2e7b6efc9` on main. |
| `failed-1797012475681-379b89b` | `379b89b9a7` | 4d 20h | test(bench): follow the queue the screen builds, not a pinned five | Yes: main's test reads `Bench Queue: (\d+) animals`. |
| `failed-1797026000000-ff7e4add` | `ff7e4add20` | 4d 17h | test(coverage): repair the six stale breeding tests and record the floor on main | Yes: `3679691f2` landed the six stale test repairs. |
| `failed-1797026520000-5918cfc3` | `5918cfc3f1` | 4d 17h | perf(pwa): keep the developer console and the hide-module helper out of the precache | Yes: main's `vite.config.ts` excludes `DevelopmentRouteView-*` from precache. |
| `failed-1797110972-c0022744` | `c002274456` | 3d 17h | Put the precache ceiling back and fit the kindling card under it | Yes: kindling CSV export/import landed later (`d25c0a0ef`, `18ec15adb`). |
| `failed-1797111495-f1dcaa1b` | `f1dcaa1b94` | 3d 17h | Put the precache ceiling back and fit the kindling card under it | Yes: same kindling CSV work landed later. |
| `failed-1797117143000-baf844964` | `baf844964f` | 3d 15h | One shared check for every due date | Looks yes: shared breeding date rules landed later (`dfb143446`, `9e951d805`). |
| `failed-1797117374000-a75228519` | `a752285192` | 3d 15h | One shared check for every due date | Looks yes: merge/follow-up commit on the same branch; date rules landed later. |
| `failed-1797117766000-a75228519` | `c8caf91231` | 3d 15h | One shared check for every due date | Looks yes: docs-only follow-up commit on the same branch; date rules landed later. |
| `failed-1797174786868-2df7169` | `2df71695fa` | 2d 23h | feat(gates): add the hands-off list so two chats never lose work on one file | **No superseding evidence found:** main has no `docs/agent/team/HANDS_OFF.md` and no `scripts/verify-hands-off.ts`. |
| `failed-1797185202449-c83dc12` | `c83dc12bb9` | 2d 21h | knowledge: regenerate after the merge | Obsolete: `KNOWLEDGE_BASE.md` render only. |
| `failed-1797185538119-7bfdafa` | `7bfdafafe2` | 2d 20h | knowledge: regenerate after the merge | Obsolete: merge-history commit for a later state of main. |
| `failed-1797185550603-a19e47a` | `a19e47a6ae` | 2d 20h | fix(home): a first keeper can register the first animal from the first screen | Yes: `b0d9ea3dc` carries the same fix on main. |
| `failed-1797217669387-5ff6ad8` | `5ff6ad855e` | 2d 11h | Point the pedigree tests at the five-generation floor | Yes: `edc91f189` landed the five-generation floor test. |
| `failed-1797218912096-ddaaf4d` | `ddaaf4d667` | 2d 11h | Give the controllerchange test a page that booted under a worker | Yes: main's `controllerChangeReloadGuard.test.ts` has the booted-under-worker case. |
| `failed-1797345631077-5b2756b` | `5b2756bf33` | 1d 0h | chore(landing): record bo wire entry and LANDED line for shows fixes | Yes: the Shows, awards and legs landing line is on main's `LANDED.md`, and `bo.md` has the follow-up entries. |
| `failed-1797425408934-022acf1` | `022acf12d2` | 0d 2h | docs: log lesson 8 recovery-keys decision row | **No superseding evidence found:** decision id `2026-12-16-recovery-keys-are-core-identity` is absent from main's `docs/decisions/decisions.json`. |
| `failed-1797431620875-3ef9b51` | `3ef9b51998` | 0d 0h | docs: scratch to-do files in Misc and free-time pages memory line | Yes: branch `docs/scratch-todo-and-idle-pages-2026-12-16` (`43a5b8ddc`) carries the same state file and edits. |

### What the branches are, and who creates them

- **Who.** The Merge Train (`scripts/merge-train.ts`), run by
  `.github/workflows/land-queue.yml`, creates them. It is the only writer of `main`. An agent runs
  `npm run land` (`scripts/land.ts`), which pushes the commit to `refs/heads/queue-<unix_ms>-<shortsha>`
  (no slash, so `branches: ["*"]` starts the train).
- **When.** After `queue-*` is queued, the train merges it onto `origin/main` and runs its checks.
  It quarantines the branch when the incoming branch has conflict markers, a merge has a real
  conflict, the merge fails or leaves conflict markers, `npm ci` fails after a lockfile change, a
  commit step fails (`git commit`, `post-git-merge.sh`, auto-claim commit), `npm run rules:load`
  fails, one of the four train checks fails (`verify:gates`, `preflight:lint`, `gen-preflight`,
  `verify:bundle-budget`), or the push to `main` is rejected.
- **How.** `quarantineBranch` pushes the incoming commit to `refs/heads/failed-<id>`, deletes the
  `queue-<id>` branch, and writes a `merge-train` commit status `failure` naming the failed branch
  and the reason. `npm run land` polls for that `failed-<id>` branch and exits 1, printing the
  preserved branch name.
- **Why the name `failed-*`.** `failedBranchName` is `queueBranch.replace(/^queue-/, 'failed-')`:
  the same `<unix_ms>-<shortsha>` id, with the prefix changed. The name marks a parked attempt that
  did not land, keeps every commit, has no slash, and lets push-triggered CI skip it.
- **Who reads them.** CI workflows (`ci.yml`, `preflight.yml`, `guardrails.yml`, `codeql.yml`,
  `security-audit.yml`) use `branches-ignore` for `failed-*`, so pushes to them do not start a
  duplicate run. No workflow triggers on `failed-*` and no gate reads them. `land.ts` checks for its
  own expected `failed-<id>` while polling, and `mergeTrain.test.ts` tests the quarantine. The only
  workflow that read the pile at 15:03 UTC was `.github/workflows/cleanup-failed-branches.yml`: it
  ran Mondays 09:00 UTC with `dry_run=true` always, and a manual dispatch with `dry_run=false`
  deleted a `failed-*` branch older than `min_age_hours` (default 24) only when
  `git cherry origin/<default>` found 0 unlanded commits. Several rule pages
  (`docs/agent/rules/LANDING.md`, `START_AS_A_NEW_ASSISTANT.md`, `START_FAST.md`,
  `docs/agent/team/README.md`) said never delete a `failed-*` branch; choosing any delete option
  below meant changing that rule in the same decision.

  **Update after Kim's 2026-12-16 decision (option 2) and refinement:** the same workflow now runs
  on a schedule and by manual dispatch, fetches fresh `origin/main` and each branch, and deletes a
  `failed-*` branch only when all its changes are already on current `origin/main`: `git cherry`
  shows zero `+` lines (an ancestor, a patch-equivalent, or a merge-only branch whose content is on
  main) and the branch is older than the grace period. The deletion uses `--force-with-lease` for
  the checked tip. It always keeps `failed-1797174786868-2df7169` and
  `failed-1797425408934-022acf1`, keeps every branch with a `+` line or any fetch/ref/cherry/push
  error, touches no other prefix, and updates one rolling issue with the kept-unmerged list. The
  rule pages now say that too. The first real cleanup run (`49867469995`, 2026-12-16T18:06:46Z)
  deleted 294 merged branches and kept 72 unmerged branches; the kept list is on issue #44. After
  the refinement the six merge-only branches above were rechecked on fresh main: all six still
  existed, none was an ancestor, and each had zero `+` lines in `git cherry`, so all their changes
  were already on main and the updated rule deletes them on its next real run.

### Options for Kim

**All four options are Kim's choice. Nothing here was done.**

**Two unique-work branches must stay untouched under every option:**
`failed-1797174786868-2df7169` (hands-off list gate, not on main) and
`failed-1797425408934-022acf1` (lesson 8 recovery-keys decision row).

| Option | What it does | Risks | What would need to be true |
| --- | --- | --- | --- |
| **1. Keep as is** | Keep all 349 branches and let the pile grow. | Zero risk of losing work. The pile grows (349 today, 342 earlier the same day) and more branches slow branch listings and remote reads. | No change needed. |
| **2. Delete merged ones only** | Delete the 281 branches whose tip is an ancestor of `origin/main` (and, only after review, the 6 patch-equivalent merge-only ones). Keep all 62 unique-work branches, including the two named above. | Deletion is not reversible without a reflog or GitHub recovery, and a misclassified branch could lose unlanded work. Unique work must be excluded. | Fresh fetch and dry-run list at the moment of deletion; each deleted branch checked with `git merge-base --is-ancestor <tip> origin/main` (or a reviewed `git cherry` list with 0 `+` lines); the 62 unique branches stay, and `failed-1797174786868-2df7169` and `failed-1797425408934-022acf1` stay untouched; `main`, `release`, `backup/*` and other prefixes untouched; the "never delete a `failed-*`" rule updated to allow this. The existing cleanup workflow already does this shape on manual dispatch. |
| **3. Delete all `failed-*` older than N days** | Delete by committer age, e.g. N = 3 or 7 days, regardless of unique work. | Loses the 62 unique-work branches and the 6 patch-equivalent merge-only ones, including the two branches with no superseding evidence: `failed-1797174786868-2df7169` (hands-off list gate, not on main, 2d 23h old) and `failed-1797425408934-022acf1` (lesson 8 recovery-keys decision row, 0d 2h old), plus any other branch whose work was not spotted. They stay untouched. SHA-only history may become unreachable. | Kim accepts losing unlanded work, or the unique commits are first copied to an archive/tag; N chosen from a fresh fetch; age rule and cleanup workflow/rule text changed; a unique-work pass (`git cherry`) before deletion of any branch; the 62 unique-work branches and 6 merge-only ones excluded. |
| **4. Change the queue so it cleans up failed attempts** | Change `scripts/merge-train.ts` (and its workflow/tests) to delete or archive failed branches after N days, or when the same commit lands under another queue id. | Code and rule change; a race with another chat still relanding from a failed branch; accidental loss of unique work; tests and gates must be updated and proved. | Kim sets the retention rule; `LANDING.md`, `START_FAST.md`, `START_AS_A_NEW_ASSISTANT.md` and `team/README.md` rule text updated; merge-train deletes only branches proved merged (or archived first); `mergeTrain.test.ts` extended; the change lands through the Merge Train itself. |

**Recommendation (for Kim to accept or change):** start with **option 2** — one fresh dry-run, then
delete only branches proved fully merged into the current `origin/main` — and keep the 62 unique
branches, especially `failed-1797174786868-2df7169` (hands-off list gate, not on main) and
`failed-1797425408934-022acf1` (lesson 8 recovery-keys decision row), which stay untouched. Then
use **option 4** so future failed
attempts whose commits are already on main are cleaned up automatically after a short grace period,
which stops the pile growing without touching unique work. Do not use option 3 unless the unique
commits are archived first.

## PART 2 — FOR AI / DEVELOPERS

**Branch and base.** Branch `docs/quarantine-branch-pile-2026-12-16`, cut from `origin/main`
`c2f32db0c0cf32b35cb671bec6e899ce78be5d14` (`c2f32db0c`), fetched 2026-12-16 15:03 UTC with
`git fetch origin 'refs/heads/*:refs/remotes/origin/*' --prune`. No branch was deleted, renamed or
pruned; no cleanup workflow was dispatched. Remote `origin` = `https://github.com/AskKim/A3-5.git`.

**Count method.** All remote heads were listed from `refs/remotes/origin` after the fetch
(`git for-each-ref --format='%(refname:short)' refs/remotes/origin`). Prefixes were matched in
order: `failed-*`, `queue-*`, `docs/*`, `fix/*`, `backup/*`, `release*`, `main`, then the first
path segment for every other branch (`<prefix>/*`) plus no-slash names. For each `failed-*` branch:
tip from `git rev-parse origin/<branch>`; merge status from
`git merge-base --is-ancestor origin/<branch> origin/main`; unlanded patch count from
`git cherry origin/main origin/<branch>` (`+` lines); file diff from
`git diff --name-only $(git merge-base origin/main origin/<branch>) origin/<branch>`; age from the
tip's `%ct` committer date at 2026-12-16 15:03 UTC. Unique-work classification: a branch has
unique work when `git cherry origin/main origin/<branch>` has at least one `+` line; a subject match
was looked up with `git log origin/main --fixed-strings --grep=<subject>`.

**Source anchors.** Branch naming: `scripts/merge-train.ts` `failedBranchName` (around line 199),
`quarantineBranch` (around lines 330-360), `defaultRunChecks` (checks before quarantine), and
`summariseRun` (`NOT GREEN: quarantined ...`); `scripts/land.ts:282`
(`const failedBranch = branch.replace(/^queue-/, 'failed-')`) and the polling loop that watches
for it. Workflow: `.github/workflows/land-queue.yml` (queue push trigger, 30-minute cron, manual
dispatch, `scripts/merge-train.ts`). Push-trigger skips: `.github/workflows/ci.yml`,
`preflight.yml`, `guardrails.yml`, `codeql.yml`, `security-audit.yml` (`branches-ignore` lists
`queue-*`, `failed-*`, `backup/*`). Cleanup reader:
`.github/workflows/cleanup-failed-branches.yml` (`FAILED_BRANCH_PREFIX: failed-`, weekly Monday
09:00 UTC `dry_run=true`, manual `dry_run`/`min_age_hours`, `git cherry` for unlanded commits,
`permissions: contents: write`). Rules naming the pile: `docs/agent/rules/LANDING.md`,
`docs/agent/rules/START_FAST.md`, `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`,
`docs/agent/team/README.md`, `docs/agent/team/LANDED.md`.

**Not found on main (human look before any deletion).** `failed-1797174786868-2df7169`
(`feat(gates): add the hands-off list so two chats never lose work on one file`): no
`docs/agent/team/HANDS_OFF.md` or `scripts/verify-hands-off.ts` on `origin/main`.
`failed-1797425408934-022acf1` (`docs: log lesson 8 recovery-keys decision row`): decision id
`2026-12-16-recovery-keys-are-core-identity` is absent from main's `docs/decisions/decisions.json`.

**Files changed.** This findings page, its state page
`docs/agent/state/quarantine-branch-pile-2026-12-16.md`, two `docs/README.md` rows, one `bo` wire
entry, the rebuilt `docs/agent/team/wire/INDEX.md`, and the follow-up owner-register row
`decision-quarantine-branch-pile` in `src/domain/humanAttentionRegister.ts`. No other code, test,
prompt, scorecard, deploy file, budget, ceiling, keep-off list, `AskKim/Pedigree` path or branch
ref changed. No branch was deleted, renamed or pruned.

**Checks.** Required docs checks (`verify:agent-doc-links`, `verify:agent-config`,
`audit:docs -- --check`, `verify:gates`, `verify:wire-index`, `verify:knowledge-base`) were run on
this branch tree; results are in the `bo` wire entry and the state page.
