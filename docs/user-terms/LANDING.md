SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Landing on `main`: the queue, the train, and the integrity guard

This page defines the Merge Train and explains how to land through it.

## PART 1 — FOR HUMANS

`main` takes landings from one process only: the Merge Train.
**Merge Train** means this landing path, not a pull request or a review wait: an agent runs `npm run land`, which puts its commit on a `queue-*` branch, and the train merges that branch onto `main` after the gates pass.
An agent runs `npm run land`, which puts its commit on a `queue-*` branch and waits.
`npm run land:batch -- <sha> <sha> [...]` pushes up to six commits to their own `queue-*` branches in one push, so one train run carries the batch.
The train merges that branch, or the batch, rebuilds the generated files, runs the gates, and moves `main`.
You do not push to `main`, and you do not wait for a pull request or a review.
A branch that conflicts or fails the gates is parked as `failed-*` with its commits kept, and `main` is not touched; in a batch, the clean branches land and the failing branch is quarantined alone, and the run ends red. The train also quarantines a branch with conflict markers, a failed merge or commit, an `npm ci` failure after a lockfile change, a failed `post-git-merge.sh` rebuild, auto-claim commit or `rules:load` step, a README row conflict that is not complete added rows, or a rejected push to `main`. A branch whose `failed-*` ref would exceed GitHub's 255-byte ref limit is not quarantined: it stays queued as `unverified`, the run names it, and the next drain retries it until the branch is shortened or deleted.
The cleanup workflow deletes a `failed-*` branch when all its changes are already on current `origin/main`, including one that landed in another form and shows no `+` line in `git cherry` (for example a merge-only branch whose content is on main); any branch with a `+` line, a fetch or ref error, the two named branches, or younger than the grace period stays.
A quarantined `failed-*` branch is not dead: the chat compares its work with current `main`, resubmits any part still needed on a fresh `queue-*` branch, lands it, then deletes its own `failed-*` branch; the cleanup workflow still handles chats that vanish mid-failure.
The fix is to repair that gate on your branch, commit, and land again.
**After you queue.** The train runs every 15 minutes (`*/15 * * * *`). A branch can wait for the next run, and longer when other branches are ahead of it. Waiting is normal: queue once and do not push a second copy.
When your branch lands, the train deletes its `queue-*` branch, but only after it proves your commit is an ancestor of `main`. A queue branch that vanishes while `main` has moved is usually a success.
When your branch is quarantined, the train pushes `failed-<id>` at your commit and then deletes the `queue-*` branch. A vanished queue branch with no `failed-*` twin and a commit not on `main` means the branch was deleted before the train drained it; the train skips it and does not report it as landed.
To watch a public repository with no push credentials, `git ls-remote https://github.com/AskKim/A3-5 'refs/heads/*'` lists `main`, `queue-*` and `failed-*` without a login. Confirm the landing with the `Checking a landing` commands below, and check about once per train run rather than in a tight loop.
A green run on your own machine can still fail in the train: the train measures the merged tree, not your branch.
`npm run verify:landing-merge` runs on every landing and catches the older defect where a landing merge silently dropped files.
It compares only the landing merge with its two parents and names what vanished, including a file kept in an older version.
`npm run verify:merge-integrity` stays available as the deeper audit over all merges since `cutoff`.
Never land with `git merge -s ours` or a whole-tree checkout: that shape is how files disappeared.
Both readings of the train's checks are kept below, and the newer one says which it is and why.
Batch small edits into one landing per finished slice, run `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` and `npm run verify:landing-tree` before queuing, and pass `--no-wait` when you do not need to sit polling.
The dated record and the repair steps for each drop are in the parts below.

## PART 2 — FOR AI / DEVELOPERS

This page is the one place the landing rules live: how a commit reaches `main`, what the train
really runs, and the guard that catches a landing which dropped a file.

**Sources merged into this page, and why every fact is still here:**

| Source page | What it holds | Date written |
| --- | --- | --- |
| `LANDING_WINDOW.md` | How a landing works: `npm run land`, the `queue-*` branch, the single-writer train, `failed-*` quarantine, `verify:landing-tree`, the `.githooks/pre-push` guard, the CI `branches-ignore`, and what was retired. | Undated in its own text; it describes the queue flow as current, and it carries the older reading of the train's steps (see the disagreement note below). |
| `MERGE_TRAIN_FACTS.md` | What the train really requires: the fast steps `defaultRunFastChecks` runs per merged batch and the build steps `defaultRunBuildChecks` runs once per drain, why GitHub check results are never consulted, the `DEV_PAGES_REPO` effect on the bundle budget, other chats' bytes in the merged tree, and `gen-preflight` not being in the local habit. The current page also records the strict additive README row resolution below. | Titled **2026-12-12**, which makes this the newer reading of the train's steps. |
| `MERGE_INTEGRITY.md` | The drop defect and its guard: the 2026-12-02 merges that dropped files, why `git log` hides it, the five legs of `verify:merge-integrity`, the `allowedDrops` rules, the repair recipe, the findings ledger with its commits, and the 2026-12-13 stale-allowance note. | Evidence dated **2026-12-02**; ledger commits dated through 2026-12-13, with its last section dated **2026-12-13**. |

**The train's check list, as the code names it now.** `LANDING_WINDOW.md` lists the fast checks as
`npm run verify:gates`, `npm run preflight:lint` and `node prompts/preflight/uni/scripts/gen-preflight.mjs` —
three steps, run after each merged batch. `MERGE_TRAIN_FACTS.md`, dated 2026-12-12, called the list four
steps and named `defaultRunChecks`; that function is gone. `scripts/merge-train.ts` now has
`defaultRunFastChecks` for those three (`verify:gates` with `-- --skip-build`) plus the whole-suite
`verify:test-baseline` on every non-docs-only tree, and `defaultRunBuildChecks` for two more, run on each
accepted batch, chunk and bisected sub-batch unless the changes are strictly non-bundled docs-only:
`npm run verify:audit-budget -- --build` and `npm run verify:bundle-budget -- --reuse-keeper-dist`.
A branch can pass the static fast steps and still be quarantined by the unit-suite baseline or either
build step. The older three-step wording is kept below because the same page also states the order and
the `--no-ff` / rebuild / fast-forward sequence, which `MERGE_TRAIN_FACTS.md` does not repeat.
A second pair of readings differs rather than conflicts: `LANDING_WINDOW.md` describes
`.githooks/pre-push` as the fast guard that blocks a direct push to `refs/heads/main` unless
`MERGE_TRAIN=1`, and records the older `--require-tip` window as **retired**. The hook does only
that fast guard now: it blocks a direct push to `refs/heads/main` unless `MERGE_TRAIN=1` and blocks
tracked files with conflict markers. `MERGE_INTEGRITY.md`'s older sentence that it ran the gates
through `npm run pre-merge:check -- --merged` is history, not the hook's job now; that command stays
an opt-in diagnostic and the hook never invokes it.

**Contents**

- [Part 1 — `LANDING_WINDOW.md`: how a landing reaches `main`](#part-1-body)
- [Part 2 — `MERGE_TRAIN_FACTS.md`: what the merge train really requires, 2026-12-12](#part-2-body)
- [Part 3 — `MERGE_INTEGRITY.md`: why landings dropped files, and the guard that catches it](#part-3-body)

Each part below comes from the archived source page under `AskKim/buffy` `archive/agent/`, with its headings
demoted two levels so the page keeps one outline. Later edits are kept here rather than in the
archive: the cleanup and quarantine sentences in Part 1, the strict additive
README row resolution in Part 2, and the current `docs/agent/rules/BROWSER_EVIDENCE.md` path in Part 3. Commands, gate names, defect ids and merge
shas are otherwise as the source wrote them, and each source's own PART 1 / PART 2 split is kept
inside its part.

## <a id="part-1-body"></a>Part 1 — `LANDING_WINDOW.md`: how a landing reaches `main`

### How a landing reaches `main`

#### PART 1 — FOR HUMANS

`main` takes landings only from one process: the Merge Train. An agent runs `npm run land`, which puts
its commit on a `queue-*` branch and waits. The train merges that branch onto `main`, rebuilds the
generated files, runs the gates, and moves `main` forward itself. A branch that conflicts or fails the
gates is parked as `failed-*` with its commits intact, and `main` is not touched.

You do not push to `main`, and you do not wait for a pull request or a review. What you may see is a
quarantine: the `npm run land` output names the failing gate and the `failed-*` branch, and the fix is
to repair that gate on your branch, commit, and land again.

#### PART 2 — FOR AI / DEVELOPERS

The ruleset `Main` blocks direct pushes, so the only writer of `main` is `askkim-merge-train[bot]`. If the shell has no push credentials, your platform file gives the push method. Reading needs no login on a public repository: `git ls-remote` and `git fetch` work without credentials, so a chat with no push access can still watch `main` and the `queue-*` branches.
The pieces:

- **`npm run land`** (`scripts/land.ts`) refuses a dirty tree and a tree carrying `<<<<<<<` markers,
  then pushes `HEAD` to `refs/heads/queue-<unix_ms>-<shortsha>`. It needs GitHub push credentials in
  its shell (your platform file holds the method when the shell has none). It polls
  until `origin/main` contains that commit, or until the `failed-<id>` branch or the `merge-train`
  commit status reports a quarantine. `--dry-run` prints the plan, changes nothing and needs no
  credentials; `--no-wait` enqueues and returns.
- **`npm run land:batch -- <sha> <sha> [...]`** (`scripts/land.ts --batch`) accepts 1 to 6 commits
  or refs, refuses duplicate commits and more than 6, and pushes all their `queue-*` branches in one
  `git push` so one train run sees the batch. It polls each branch; a quarantined branch is named as
  `failed-<id>`, clean branches still land, and the command exits 1 when any branch is quarantined
  or still waiting at the timeout.
- **`.github/workflows/land-queue.yml`** is the single writer, running `scripts/merge-train.ts` with
  `MERGE_TRAIN=1`. It drains `queue-*` branches with a clean preflight first and preflight-failing
  branches after them, oldest first inside each group, with branches at the same commit sharing the
  shortest name as primary. It merges each with `--no-ff`, and resolves only
  two narrow classes of unmerged path: a regenerated path listed in `scripts/merge-integrity.json`
  keeps `git checkout --ours` before regeneration, and a conflict confined to complete table rows
  added by both sides inside an existing Markdown table in `docs/README.md` or
  `docs/agent/README.md` keeps both rows. Any edit or deletion of an existing line, any non-row
  text, any malformed row (including a duplicate row or a row outside a table), or any conflict in
  another file quarantines the branch; there is no blanket union. It lets the other renders merge
  through their `merge=<driver>` attribute and rebuilds the renders through
  `scripts/post-git-merge.sh`, then runs `npm run verify:gates` (parallel, from
  `scripts/gates.json`), `preflight:lint` and `gen-preflight.mjs` on each merged batch, and
  `verify:audit-budget -- --build` plus `verify:bundle-budget -- --reuse-keeper-dist` on each
  accepted batch, chunk and bisected sub-batch. Only then does it fast-forward `main` — never
  `--force`.
  A branch is quarantined to `refs/heads/failed-<id>` and the `merge-train` status is set to
  `failure`, naming the paths, gate or failure, when it carries conflict markers, fails to merge or
  commit, has a README row conflict that is not complete added rows, has remaining conflict markers,
  fails `npm ci` after a lockfile change, fails the `post-git-merge.sh` rebuild, auto-claim commit or
  `npm run rules:load`, fails a fast check or either build check, or when the push to `main` is
  rejected. A branch deleted while the drain runs is skipped (`unverified`). A branch whose
  `failed-*` ref would be over GitHub's 255-byte limit is not quarantined: its `queue-*` branch stays
  in place, the run names it as `unverified`, and the next drain retries it (the same failure
  repeats until the branch is deleted or renamed shorter). An empty merge with no proof the commit
  is on `main` is also left queued as `unverified`.
  After a landing the train deletes the
  `queue-*` ref, but only once the commit is proved an ancestor of the `origin/main` tip this run
  fetched, or once `main` already holds the commit (`already-landed`). After a quarantine it
  pushes `failed-<id>` first and deletes the `queue-*` ref second. So a `queue-*` branch that
  disappears is never the only sign: check `failed-*` and `main`.
- **A clean tree is part of the landing, not a nicety.** `npm run land` pushes whatever the working
  tree holds and never goes through a pull request, so the repo guard's `**/*.zip` ban is not in that
  path. An ignored folder (`backups/`, `shots/`) protects nothing on its own. The rule is a gate now:
  `npm run verify:landing-tree` (`scripts/verify-landing-tree.ts`) refuses a stray download, a demo
  archive, a screenshot a harness wrote, a browser recording or an exported backup that sits in the tree
  or was added by this branch, and names the path. `npm run land` runs it before it queues, CI runs it
  on every push CI reads; a folder a workflow legitimately fills carries an exemption with a reason
  inside the script.
- **`.githooks/pre-push`** is a fast local guard, not a gate run: it blocks a direct push to
  `refs/heads/main` unless `MERGE_TRAIN=1`, and blocks a push whose tracked files still carry
  conflict markers. `npm run pre-merge:check -- --merged` remains available as an opt-in diagnostic
  of the tree a merge would produce.
- **Branch CI ignores the train's scratch branches.** `ci.yml`, `preflight.yml` and
  `guardrails.yml` use `branches-ignore` for `queue-*` and `failed-*`, so the full
  coverage/build/Playwright run happens once, on the commit that lands on `main`, instead of
  duplicating on a branch that lives for seconds. `land-queue.yml` triggers on those branches
  separately and is unaffected.

##### Fast-landing habits

- **Batch small edits into one landing per finished slice** instead of queuing many tiny commits.
- **Pre-flight before queuing:** run `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` and `npm run verify:landing-tree` before pushing to `queue-*` so branches do not bounce to `failed-*`. Without `--check` the script prints `drifted: ...` on drift and still exits 0; only `--check` exits 1. The train's `preflight:lint` step still catches drift.
- **Skip polling when you do not need to wait:** pass `npm run land -- --no-wait` to enqueue and return immediately.
- **Queue a few branches together:** `npm run land:batch -- <sha> <sha> [...]` takes up to six commits; the train tries them in one combined check, bisects on failure, lands the clean ones and quarantines only the failing branch.
- **Batch checks:** the train merges clean branches first, then runs `scripts/post-git-merge.sh`, fast gates (`verify:gates -- --skip-build`, `preflight:lint`, `gen-preflight`), the whole-suite known-red baseline (`verify:test-baseline`) on every non-docs-only landing, and (unless strictly non-bundled docs-only) `verify:audit-budget -- --build` + `verify:bundle-budget -- --reuse-keeper-dist` on each accepted batch, chunk and bisected sub-batch (falling back one-by-one on failure). `REMAINING_WORK.md`, `wire/INDEX.md`, `ask/INDEX.md`, and `wire/*.md` auto-resolve on merge.

##### What was retired, and why

Two older mechanisms described a landing path the ruleset has closed:

- the local `--require-tip` window, where `.githooks/pre-push` fetched `origin/main`, ran the whole
  gate chain on the merged tree and re-read the tip afterwards. It duplicated the train's run on every
  push and refused pushes for a race the single writer now makes impossible;
- the `--direct` path in `scripts/land.ts`, which pushed a `land-<sha>` branch, waited for the required
  checks and promoted `main` over the API. The queue flow replaced it.

Both are gone rather than deprecated, because a second landing path is a second set of guarantees to
keep true. Plans live in `AskKim/staging` `plans/` and are read-only from A3-5; a chat claims one on the
wire, and a finished plan is deleted in the run that finishes it. See
[`WORK_ORDER_PROTOCOL.md`](./WORK_ORDER_PROTOCOL.md) for the plan and claim rules.

#### Checking a landing

Confirming by hand, instead of trusting the `LANDED <sha> on main` line:

```bash
git fetch origin main
git merge-base --is-ancestor <your-commit> origin/main && echo landed
git rev-parse --short origin/main
```

On a public repository these commands need no credentials. Check once per train run (`*/15 * * * *`),
not in a tight loop: the train only drains on its schedule. A `queue-*` branch disappears when the
train lands it (after proving the commit is on `main`) or quarantines it (after pushing `failed-<id>`).

A quarantine prints the failing gate and `failed-<id>`; the automatic cleanup run keeps that branch
until it proves all its changes are already on current `origin/main` (fresh fetch; `git cherry` shows no
unlanded patch, so an ancestor, a patch-equivalent or a merge-only branch whose content is on main
can go), so no unlanded change is lost, and the repair lands through the same queue. A failure that
cannot become a `failed-*` ref (over 255 bytes) stays on its `queue-*` branch as `unverified` and is
retried on the next drain; a branch deleted mid-drain is skipped.

## <a id="part-2-body"></a>Part 2 — `MERGE_TRAIN_FACTS.md`: what the merge train really requires, 2026-12-12

### What the merge train really requires, 2026-12-12

#### PART 1 — FOR HUMANS

A pushed branch does not land because a chat says its gates are green. The train merges the branch onto
`main` itself and runs its fast checks there and two build checks on each accepted batch, chunk and
bisected sub-batch. It never looks at GitHub check results. A green local run can
still fail in the train for two reasons: the bundle budget is measured on a tree that carries other
chats' bytes, and `gen-preflight` is not part of the local habit. Read this before a push that took an hour to prepare.

#### PART 2 — FOR AI / DEVELOPERS

The train is `scripts/merge-train.ts`, started by `.github/workflows/land-queue.yml` on a `*/15 * * * *` cron.
It drains `queue-*` branches onto `main` and quarantines a failure to `failed-<id>` without touching
`main`. `defaultRunFastChecks` runs four steps on the **merged** tree after each non-docs-only batch,
and `defaultRunBuildChecks` runs two more on each accepted batch, chunk and bisected sub-batch unless
the diff is strictly non-bundled docs-only:

1. `npm run verify:gates -- --skip-build`
2. `npm run preflight:lint`
3. `node prompts/preflight/uni/scripts/gen-preflight.mjs`
4. `npm run verify:test-baseline`
5. `npm run verify:audit-budget -- --build`
6. `npm run verify:bundle-budget -- --reuse-keeper-dist`

- **GitHub check results never admit a branch, but main's current tip CI is read.** A green CI run
  does not admit a branch; a red completed CI run for the **current** `origin/main` tip holds the drain
  so nothing unrelated lands on a red main. Held branches stay on their `queue-*` branch (never
  quarantined) and are retried on the next pass; the red-main loop tests at most 3 per pass and puts
  branches it already tested without clearing the red after untested ones, so a branch beyond the cap
  gets its turn. A cancelled/failed run from an older tip is ignored. CI's coverage step is
  `continue-on-error: true` and reports only, so coverage blocks nothing — never raise it as the
  reason a branch is stuck.
- **`verify:bundle-budget` builds both directions itself.** It sets `DEV_PAGES_REPO` to the repository
  and a 72-character OAuth-client-id placeholder (when none is set) for the dev-preview build so it
  matches the deploy's embedded bundle size, and removes both for the keeper build. It takes the
  repository from `GITHUB_REPOSITORY` or the git remote, so it reproduces the train and deploy tree
  whatever the outer environment says. A number measured by hand with a different environment can
  still differ.
- **The merged tree carries other chats' bytes.** Two branches that each fit can overflow together.
  Merge `origin/main` before you push and regenerate the rendered files. A render with a
  `merge=<driver>` line in `.gitattributes`, such as `MODULES.md` (`merge=ours`), does not open a textual
  conflict; the train's post-merge hook rebuilds it.
- **Only additive README table rows are resolved by the train itself.** A conflict confined to
  `docs/README.md` or `docs/agent/README.md` is resolved only when every conflict hunk is complete
  table rows added by both sides inside an existing Markdown table; both rows are kept. Any edit or
  deletion of an existing line, any non-row text, any malformed row, or any other file quarantines
  the branch with its named reason, as before.
- **`gen-preflight` is step 3 and is not in `verify:fast` or `verify:gates`.** A stale
  `prompts/preflight/uni/manifest/preflight.manifest.json` passes locally and fails in the train at
  `preflight:lint` (step 2); the no-arg `gen-preflight.mjs` command exits 0 on drift, and only `--check` exits 1.

A branch that sits unmerged for a while is a queue problem, not a code problem: push once, report the SHA,
and do not re-push a second copy of the same work.

## <a id="part-3-body"></a>Part 3 — `MERGE_INTEGRITY.md`: why landings dropped files, and the guard that catches it

SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

### Why landings dropped files, and the guard that catches it

#### PART 1 — FOR HUMANS

Files kept landing on `main` and then disappearing days later, and `git log` on the missing file
showed nothing — as if it had never existed. It had: the landing merge that carried it recorded
`main` as a parent but kept its own branch's tree untouched, so everything `main` had gained since
the branch forked was thrown away. Nothing conflicted, nothing failed, and the next chat's update
quietly copied the deletion forward.

`npm run verify:landing-merge` now reads the landing merge and its two parents on every landing and names the files that vanished —
and, separately, the files a merge kept in its own older version, which vanish from view without
ever leaving the tree.
`npm run verify:merge-integrity` remains for a deep audit of the full merge range.

#### PART 2 — FOR AI / DEVELOPERS

##### The evidence

`main` is advanced by pushing a chat branch's tip. On 2026-12-02 three landing merges on `main` had
`tree(M) == tree(M^1)` while `tree(M^2)` differed — a merge commit that names `origin/main` as its
second parent and integrates nothing from it:

| Merge | Dropped relative to its second parent |
| --- | --- |
| `8956134b` (main's tip) | `docs/plans/claims/handoff-coverage-gaps-5.json`, `docs/plans/handoff-coverage-gaps-5.yaml` |
| `4e191c53` | `src/domain/improvements/entries/imp-580.ts`, `src/domain/improvements/prose/imp-580.ts` |
| `87b67eee` | `src/domain/improvements/entries/imp-579.ts`, `src/domain/improvements/prose/imp-579.ts` |

`8956134b` is the shape that keeps reproducing: its tree equals its first parent `6315a35b`, so its
tree never had the two plan claim files its second parent `e3ed0d791` still carried, and `main` lost
them. The same
mechanism dropped `src/app/devHmrClientStub.ts`, `src/hooks/workspaceStore/deepLinkRouteNotice.ts`,
their tests and `docs/agent/rules/BROWSER_EVIDENCE.md` in an earlier landing.

##### Why a normal `git log` hides it

Git's history simplification follows only the side of a merge that explains the path's current
state. Once the path is gone, `git log -- <path>` reports nothing and `--diff-filter=D` finds no
deletion commit, because no commit ever deleted it — a merge simply stopped carrying it. Use
`git log --full-history --all -- <path>` to see the merges that touched it.

##### Why it spreads

A file that `main` dropped before your branch merged it is not a conflict. Your side has it
unchanged and `main` removed it, so the merge takes the removal silently, your branch's landing
keeps the removal, and your `git log` looks clean. That is how one bad landing becomes three.

##### What the guard does

`npm run verify:landing-merge` (`scripts/verify-landing-merge.ts`) runs on every landing through
`verify:gates` and CI. It reads only the landing merge commit and its two parents (plus the merge
base), and reads `scripts/merge-integrity.json` for the exemptions. It fails a landing merge that:

- **Deletes a file a parent still had.** A path missing from the merged tree is a drop when both
  parents had it, or when one parent added it after the merge base. A path absent from the merge
  base was deleted on purpose by one side, so it is not a drop. `allowedDrops` excuses only the exact
  paths it names for that merge.
- **Restores an older copy over a newer one.** A path changed on one side only since the merge base
  must keep every line that side added; a merge that kept the older copy, or dropped a line, fails.
  A resolution edit that keeps the lines and adds more passes. `regeneratedPaths`, `merge=ours`
  paths and `ignorePathPrefixes` are exempt.

It measured about 3.8 seconds beside the old 179.2-second history scan. No `rev-list` walk over
history runs in it, so it stays cheap on every landing and in a shallow CI checkout.

`npm run verify:merge-integrity` (`scripts/verify-merge-integrity.ts`) stays available as the deep
audit. It reads `scripts/merge-integrity.json` and checks five legs across every merge since
`cutoff`:

1. **The tree.** Every path in `mustExist` — the files a landing has already dropped once — is
   present. History-free, so it also runs in CI's shallow checkout and turns `main` red on the
   landing that drops one again.
2. **The merges.** Every merge reachable from `HEAD` (else `origin/main`, else `FETCH_HEAD`) but not
   from `cutoff` is audited. `HEAD` comes first on purpose: the landings a push is about to carry
   exist only on the branch, so auditing `origin/main` alone would check every merge except the ones
   being landed — and a merge committed locally is exactly when a stale tree becomes a drop.
   A path the merge deleted is a drop when both parents had it, or when one parent added it after
   the merge base. A path absent from the merge base was deleted on purpose by one side, so it is
   not a drop. Only paths still missing from the audited tree are reported: a drop a later landing
   restored is history, and reporting it forever buries the ones still missing. An `allowedDrops`
   entry is needed only when the deletion is intended and the path is meant to stay gone. The failure names the merge, the paths, and whether the tree was a whole-parent copy. A **single-parent** landing commit is outside this leg: written
   on a stale tree it can delete an unrelated path with no merge to audit, which is why the paths a
   landing has already dropped once are also pinned in `mustExist` (leg 1), the history-free leg CI runs.
   An `allowedDrops` entry is `{merge, paths, reason}` and excuses **only the paths it lists**:
   anything else the same merge dropped, or any file it still holds in the stale version, fails on
   its own. That is the difference between recording a loss and covering a merge — a one-path entry
   once stood in for a whole merge and let a stale `moduleHiderIds.ts` through behind it.
3. **The shape.** A merge whose tree equals one parent's tree while the other parent differs is a
   whole-tree copy: the other side's edits inside files that still exist are gone, and no file
   vanished for step 2 to notice. It fails on its own, naming the files the other side had changed.
   Proven on a synthetic repository where both sides edited one existing file and the merge kept
   one side with `git merge -s ours`; the gate named the file.
4. **The content.** A merge does not have to copy a whole tree to lose work: it can keep its own
   copy of one file the merged side changed, and nothing shows it — the file still exists, no delete
   diff mentions it, and `git log -- <path>` stays silent while the stale copy carries forward. For
   every merge since `cutoff`, a path that changed on one side only since the merge base must keep
   every line that side added; a merge that lacks any of them is a content drop, while a resolution
   edit that keeps the lines and adds more passes. Only drops still in the tree are reported, so
   a later landing that restored the content clears the finding. A path the merged side *deleted* is
   a deletion, not a stale copy, so it belongs to leg 2 and never gets a restore hint that would
   delete the file. `regeneratedPaths` — and every path `.gitattributes` marks `merge=ours` — are exempt, because a merge is expected to rebuild those
   rather than carry them verbatim. Proven on a synthetic repository with a partial copy, which the
   shape leg above cannot see.

5. **The strategy.** Every path `regeneratedPaths` exempts is a render, so `.gitattributes` must
   name a merge driver for it (`merge=ours`, or `merge=budget` for the chunk budget). Without the
   line the exemption is inert and the next merge lands a textual conflict on a document nobody
   should hand-resolve: `KNOWLEDGE_BASE.md` lost its `merge=ours` line that way and conflicted on
   every merge after it, and the first run of this leg found six more renders in the same state. A
   planted removal of one line fails the gate naming that file.

   `ignorePathPrefixes` keeps the plan files under `docs/plans/` out of
   leg 2: a finished plan is deleted in the run that finishes it, so a merge carrying that deletion
   is the plan lifecycle, not a lost landing.

Leg 2 needs real history. A shallow clone prints a `SKIP` line naming the shallow checkout instead
of passing silently; CI runs the per-landing `verify:landing-merge` gate, not this deep audit.

##### Repairing a drop

Read the parent the gate names rather than assuming `^2`: a drop can come from either side, so it
prints `^1` when only the first parent had the paths, `^2` when only the second did, and `^1 or ^2`
when the paths are split across both.

```bash
git checkout <merge>^1 -- <paths>     # or the parent the gate named
npm run verify:landing-merge      # the per-landing check
npm run verify:merge-integrity    # the deep audit over all merges since cutoff
```

Commit the restore before re-running: the gate reads the committed ref, so an uncommitted restore
still reports. A per-file revert (leg 4) is repaired from that same parent — the path is in the tree
in the wrong version, so the checkout overwrites it and the finding clears. Then merge `origin/main`
again and land. If the deletion was intended — a real removal, not a merge
accident — add the merge to `allowedDrops` in `scripts/merge-integrity.json` with that path in its
`paths` array and the reason it went. Adding a merge never excuses the rest of it: every other path
it drops, and every file it still leaves in the overwritten version, keeps failing until it is
restored or named too. An entry also fits a drop another chat still owns: name that chat and what it
has to re-land, so the loss is recorded instead of adopted by a branch that does not own the feature.
The list may shrink; an entry that no longer corresponds to a dropping merge fails the gate.

##### Landings must merge, not overwrite

Never land with `git merge -s ours`, `git merge --strategy=ours`, or a whole-tree `git checkout
--ours .` resolution: each produces exactly the merge shape this page describes. Merge
`origin/main`, resolve per file, and run `npm run pre-merge:check -- --merged` when you want the
opt-in gate run; `.githooks/pre-push` only blocks direct pushes to `main` and conflict markers.

##### Findings ledger — this campaign, all landed

Every finding the repair handoff raised, with the commit that closed it on `main`:

| # | Finding | Landed |
| --- | --- | --- |
| 1 | Five landings (`b75e9f07`, `5d146ca9`, `8e0f3df0`, `8e7d8c39`, `1787368d`) left 20 stale paths. 17 restored from the side their landing named — 12 from `2370da3`, 5 from `c25e42d` — and the other 3 were deletions on the merged side, not stale copies. `src/app/adminModuleReference.ts` carries the checks-bearing version with the newer `hideNote` wording reconciled into it. | `69b53560` |
| 2 | `presentPaths` paired `git cat-file --batch-check` output by a `<ref>:` prefix the command never prints, so the deletion leg silently matched nothing. | `69b53560` |
| 3 | Reporting every historical drop buried the live ones; only a loss still in the tree is red now, and an `allowedDrops` entry needs live evidence. | `69b53560` |
| 4 | `allowedDrops` held 11 entries for repaired history. It fell to the one merge with a written reason (`33736cec`, whose second parent is an older main), then to none once leg 3 stopped over-counting that merge's paths. | `69b53560`, `19b0e22f` |
| 5 | The 17 repaired paths were absent from `mustExist` — the only leg a shallow CI checkout runs — so a repeat drop would have gone unseen there. All 17 were pinned at `1f482d76`; the config now holds 23 entries covering 22 unique paths (one duplicate), and `node -e "const c=require('./scripts/merge-integrity.json'); console.log(c.mustExist.length, new Set(c.mustExist).size)"` prints the current entry and unique-path counts. | `1f482d76` |
| 6 | Six renders had no `merge=<driver>` line and `KNOWLEDGE_BASE.md` had lost its own; leg 5 now fails when a `regeneratedPaths` file has none. | `c69173e2` |
| 7 | `merge=ours` kept the pre-merge copy because `.githooks/post-merge` did not rebuild `KNOWLEDGE_BASE.md`; it is regenerated and staged now. (The `HUMAN_ACK.md` render beside it was retired on 2026-12-09.) | `21097665` |
| 8 | Leg 3 read a merge of a render-only `main` as a whole-tree copy and named the branch's own edits as casualties; it now counts only paths the kept side changed since the merge base. | `19b0e22f` |
| 11 | Second pass — `release` on a claim whose plan file was already finished and deleted removed the claim and then exited 1 on the missing file, so its owner was told a working release had failed. It now skips the marker write and says the file was gone; verified by releasing an orphan claim in a scratch worktree. (The plan-tool claim and release commands are retired; current plan rules are in [`WORK_ORDER_PROTOCOL.md`](./WORK_ORDER_PROTOCOL.md).) | `edfeb392` |
| 10 | Second pass — `dda8b389` merged from a base before findings 5 and 8 and kept its own copy of the gate and its config, so the leg-3 precision, the 17 `mustExist` pins and the empty allowlist were silently gone. The gate named the loss on its next run; all three are restored on top of that commit's version. | `57a96c00` |
| 9 | Second pass — a claim could be held under any kebab slug (`buffys8`), which names no branch and no chat id, and the branch was read from `.git/HEAD`, a file in a linked worktree, so claims recorded no branch at all. A chat now claims as `c<first six hex of its chat id>`, matching its `freebuff/<chat id>` branch: the full id and bare hex normalize to it, another branch's label and a bare slug are refused, `--project-holder` marks a non-chat holder, claims record `kind`, and the plans check (retired 2026-12-19) reported a pre-rule slug claim as `LEGACY-LABEL` instead of failing the chat that still had to release it. Current plan rules are in [`WORK_ORDER_PROTOCOL.md`](./WORK_ORDER_PROTOCOL.md). | `b15ef0b9` |
| 12 | `31282980` — a single-parent landing written on a stale tree — deleted `entries/imp-612.ts`, `prose/imp-612.ts` and one plan claim while IMP-612's fix, its test and its claim survived and every gate stayed green. The entry and prose were restored from `b2860d17` and pinned in `mustExist`; `a93e38dae` later retired the improvement registry for the decision ledger, so both paths and pins are gone. | the landing that carries this row |

Closed with a stated limit, not left open: `verify:coverage` was a Node 26 gate at the time (`.nvmrc` 26,
`engines.node >=26`) and the floor stayed CI's while this campaign's repair work ran on Node 24.22.1.
Later runs on that same runner did finish the suite and reported PASS — 475 files, 4,600 tests,
statements 89.05%, branches 77.32%, functions 83.9%, lines 90.9% at `a846c6d2` — which is a measurement
here, never a substitute for the runtime CI ships.

**Campaign-scoped open items: 0.** This campaign owns no plan file: no plan file in
`AskKim/staging/plans/` names merge integrity, a stale path or one of the five landings, and every finding
above is closed by a commit on `main`.

The plan store is another chat's ledger and it moves under every landing, so this page no longer keeps
a copy of it. [`REMAINING_WORK.md`](../agent/state/REMAINING_WORK.md) is a hand-written pointer map, not the
live queue: the plan files in `AskKim/staging` `plans/` own the row text, holders, `next_action` and
acceptance checks, and open rows are their `[TODO]` rows. Plans live in `AskKim/staging` `plans/` and are
read-only from A3-5, a chat claims one in its own file in `AskKim/staging` `claims/`, and a finished plan is deleted in the run that
finishes it — see [`WORK_ORDER_PROTOCOL.md`](./WORK_ORDER_PROTOCOL.md).
Read the plan files at the tip, because the counts move under every landing and none of them is this campaign's.

The snapshot table that used to sit here named nine plans and 52 rows. Four of those nine have since
been finished and deleted by their holders (`handoff-component-decomposition`,
`handoff-coverage-gaps-9`, `handoff-security-followup`, `handoff-sweep-red-tip-and-rescan`) and one was
handed off with its claim released (`handoff-calendar-import`) — the drift a second copy of a moving
ledger always produces, which is why the table is gone rather than refreshed.

##### 2026-12-13 — one stale allowance removed

`allowedDrops` named merge `d31edabb4`, and that merge sits outside the audited range on any tree
that merges `main`, so the entry could not vouch for anything and the gate named it stale. It is gone;
the list is shorter, and the gate is stricter for it.

**The range decides, and it is not one range.** On a plain `main` tip the same entry still reads as
load-bearing: remove it there and the gate reports a real rollback of the paths `622b309b6` took out.
It reads as stale only on a tree that merges `main` — which is every landing tree. So an entry can be
needed by one range and stale by another: judge a `allowedDrops` change on the merged tree the train
will build, not on the bare tip, and never delete an entry just because the bare tip passes without
it.
