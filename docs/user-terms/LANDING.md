SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Landing on `main`: the Merge Train

**Read this before your first landing.** Direct pushes to `main` are blocked, and a green local run can still be quarantined by the train. Everything you need to land cleanly on the first try is on this page.

**Run the gates on your branch before you queue it (Kim, 2026-12-31).** A `queue-*` branch is not a test run. Pushing a branch the gates have never seen is the commonest way a branch goes red: it lands in `failed-*`, and every other branch waits while someone fixes it. Run the checks the train runs, on your branch with `origin/main` merged in, and fix what fails before you push. Section 2 has the list.

## PART 1 — FOR HUMANS

`main` accepts changes from one process only: the **Merge Train**. Instead of pushing to `main` or waiting for a pull request review, an agent runs `npm run land`. That pushes the commit to a temporary `queue-*` branch, runs a quick parallel pre-check, and wakes the Merge Train.

The train merges queued branches onto `main` one batch at a time, rebuilds generated files, runs the project checks on the merged tree, and advances `main` only when everything passes. After a drain that changes anything outside the non-bundled docs paths, it triggers one dev GitHub Pages publish on the new `main` tip.

If a branch conflicts or fails a check, `main` is untouched and the branch is parked as `failed-<id>` with its commits intact. In a multi-branch batch, clean branches still land and only the failing branch is quarantined. The agent repairs the issue on its branch, re-queues it, and deletes its `failed-*` branch once landed. An automated cleanup workflow also runs every 6 hours to rescue recoverable `failed-*` branches and clear merged or stale ones.

## PART 2 — FOR AI / DEVELOPERS

### 1. How to land (the commands)

```bash
npm run land                              # enqueue HEAD and poll until landed or quarantined
npm run land -- --no-wait                 # enqueue HEAD and return immediately
npm run land -- --dry-run                 # print what would be enqueued; change nothing
npm run land:batch -- <sha1> <sha2> ...   # push 1–6 commits in one git push (one train run)
```

- **Auth:** `npm run land` pushes over your git remote and uses `GH_TOKEN`/`GITHUB_TOKEN` to read the `merge-train` commit status. If your shell has no push credentials, use the push method in your platform file.
- **Manual push naming rule:** If you push a queue branch without `npm run land`, the branch name **must** match `^queue-\d+-[0-9a-f]{7,40}$` (lowercase hex, 7–40 characters, no suffix or slash; for example `queue-1798000000000-a1b2c3d`). That is the one rule in `scripts/lib/pushGuard.ts`, and `scripts/merge-train.ts` silently ignores a `queue-*` name that fails it. `queue-preflight.yml` and `land-queue.yml` validate or gate on the looser `^queue-[0-9]+-[0-9a-fA-F]+(-[0-9]+)?$`, so a branch that matches only that pattern runs preflight and wakes the train but is never drained.
- **Queue once:** Waiting is normal when other branches are ahead of you. Do not push a second copy of the same commit.

### 2. Before you queue (hygiene & pre-flight)

**The gates come first, as a test on your branch.** The queue exists to land a branch that already passes, and the train's own run is the last check, not the first one. Run the gate commands below locally, on your branch with `origin/main` merged in, and read their output. When a gate fails, fix it on the branch, commit, and run the gates again. Only then push the `queue-*` branch. A branch that skipped this step is what turns `main` red and quarantines a whole batch (Kim, 2026-12-31).

`npm run land` refuses a dirty tree, conflict markers (`<<<<<<<`), stray artifacts (`verify:landing-tree`), a missing or stale startup `npm run rules:load` receipt, and a missing or stale separate landing receipt from `npm run rules:load -- --landing` (covering this page). Do these five things before queuing so your branch lands cleanly instead of bouncing to `failed-*`:

1. **Keep the tree clean:** Keep scratch/temp files in `/tmp`, never inside the repo. Delete any stray downloads, screenshots, demo ZIPs, exported backups, temporary worktrees, or background dev servers before committing (`git status` must be clean).
2. **Confirm prior landings & sync with `origin/main`:** Confirm your previous commit is on `origin/main` before starting new work. Before queuing, run `git fetch origin main && git merge origin/main`, resolve conflicts per file (never `-s ours` or `git checkout --ours .`), and commit the regenerated files that `scripts/post-git-merge.sh` rebuilds.
3. **One branch, one slice:** Batch small edits into one landing per finished slice instead of queuing many tiny commits.
4. **Inspect UI changes first:** If your branch changes what users see, load the changed route in a browser (phone + desktop widths, console open) before queuing (`AGENTS.md` §5.3).
5. **Run the gates on the branch before queuing, and make each one pass:**
   ```bash
   npm run rules:load
   npm run rules:load -- --landing
   npm run verify:landing-tree
   node prompts/preflight/uni/scripts/gen-preflight.mjs --check
   npm run preflight:lint
   npm run verify:gates -- --skip-build   # add --docs-only for strictly non-bundled docs
   ```
   - For code/config changes, run `npm run verify:fast` and what the train runs after its fast gates, and make each pass before queuing:
     ```bash
     npm run verify:fast
     npm run verify:audit-budget -- --build
     npm run verify:syntax-floor
     npm run verify:bundle-budget -- --reuse-keeper-dist
     npm run verify:test-baseline
     ```
     Run `A35_BASELINE_WRITE=1 npm run relock:boot -- --write` if a boot-locked file was intentionally changed (plain `npm run relock:boot` only checks and fails on drift), and `npm run build` if you need the full build.
   - `gen-preflight.mjs` without `--check` prints `drifted:` and still exits 0; use `--check` locally (the train's `preflight:lint` catches drift).
   - A generated file the train rebuilds (see `scripts/merge-integrity.json#regeneratedPaths`) must be regenerated on the branch and committed, or a gate that counts it fails in the train. A new test file is one example: it changes the inventory counts in `docs/knowledge/01-system-overview.md`.
   - Report what you ran and what it printed. "The gates passed locally" means these commands ran on this branch and passed.

### 3. What the train actually runs

1. **Parallel preflight (`.github/workflows/queue-preflight.yml`):** Fires immediately on `queue-*` push. It speculatively merges `origin/main`, runs `scripts/post-git-merge.sh` + fast gates (plus `relock:boot`, build/budget, `verify:syntax-floor`, and `verify:test-baseline` for non-docs-only branches), posts a `queue-preflight` commit status, and wakes `land-queue.yml` via `workflow_dispatch` (early if the train is idle, and deduped at the end).
2. **Single-writer drain (`.github/workflows/land-queue.yml` → `scripts/merge-train.ts`):** Runs with `MERGE_TRAIN=1` as `askkim-merge-train[bot]`. Triggered by preflight dispatch, with a `*/15 * * * *` cron safety net and a 22-minute soft wall-clock budget.
   - **Order & batching:** Drains preflight-clean branches first and preflight-failing branches after them; clean docs-only branches go in a fast lane ahead of clean code branches, and each group runs in branch-name (timestamp) order. Tries up to 16 clean branches in one combined check; on failure (or >16), falls back to chunks of 6 with bisect fallback so clean branches land and only the broken branch is quarantined.
   - **Merge & narrow auto-resolutions (`--no-ff`):**
     - Paths in `scripts/merge-integrity.json#regeneratedPaths` take `ours`; `scripts/post-git-merge.sh` then rebuilds `MODULES.md`, `KNOWLEDGE_BASE.md` and the `docs/knowledge/` chapters, `wire/INDEX.md`, `ask/INDEX.md`, the agent primers, and the rules receipt (`npm run rules:load`). `EXTRACTION_INVENTORY.md` is in that list but the script does not rewrite it.
     - Pure additive table rows inside an existing Markdown table in `docs/README.md` or `docs/agent/README.md` keep both sides; pure additive paths in `docs/agent/LIVE_DOCS.txt` are unioned and deduplicated.
     - Any edit/deletion of an existing line, malformed/duplicate row, or conflict in any other file quarantines the branch.
   - **Fast checks (`fastCheckSteps` — every batch):**
     1. `npm run verify:gates -- --skip-build` (with `MERGE_INTEGRITY_SINCE=origin/main`; adds `--docs-only` when all changed files match `isNonBundlePath`, or `--skip-extraction` when no engine/config/extraction files changed)
     2. `npm run preflight:lint`
     3. `node prompts/preflight/uni/scripts/gen-preflight.mjs`
   - **Build & unit checks (`buildCheckSteps` — non-docs-only batches, fastest-first):**
     1. `npm run verify:audit-budget -- --build` (produces the keeper `dist/`)
     2. `npm run verify:syntax-floor`
     3. `npm run verify:bundle-budget -- --reuse-keeper-dist`
     4. `npm run verify:test-baseline` (whole unit suite vs. known-red list)
   - **Advance & publish:** Fast-forwards `main` (never `--force`), fetches `origin/main` to prove `<sha>` is an ancestor, deletes `queue-*`, posts `merge-train` `success`, and dispatches `deploy-pages.yml` once per drain on the final `main` tip (skipped if every landed branch was strictly non-bundled docs-only).
   - **Branch CI:** `ci.yml`, `preflight.yml`, and `guardrails.yml` ignore `queue-*` and `failed-*` so full CI runs once on `main`.

### 4. Why local green still fails in the train

- **Merged tree bytes:** The train measures `main` + your branch (+ other batched branches). Two branches that each fit the bundle budget can overflow together. Merge `origin/main` first.
- **`verify:bundle-budget` builds both directions:** It sets `DEV_PAGES_REPO` and a 72-char OAuth placeholder for the dev-preview build and removes both for the keeper build. Hand-run builds with different env vars can report different numbers.
- **Non-bundled docs-only boundary (`isNonBundlePath`):** Only `docs/**`, root `*.md`, `.cursor/**`, `.roo/**`, `.windsurfrules`, `.clinerules`, `.roorules`, and `.github/copilot-instructions.md` skip build/test checks. Touching `prompts/` (bundled into `prompts-prose`), `scripts/`, `src/`, `public/`, or config files triggers the full build + test baseline.
- **Other quarantine triggers:** `npm ci` failure after a lockfile change, `post-git-merge.sh` or `rules:load` failure, conflict markers left in tracked files, or a rejected push to `main`.

### 5. Reading outcomes & checking a landing

| Outcome | What happened | What to do |
| --- | --- | --- |
| `landed` / `already-landed` | Commit is proved an ancestor of `origin/main`; `queue-*` deleted. | Done. Verify with the ancestry check below. |
| `held` (`error` status starting with `held:`) | Completed CI on the **current** `origin/main` tip is red. Branch stays on `queue-*` (not quarantined). | Wait for `main` CI to turn green, **or** queue a fix: while `main` is red, the train tests up to 3 branches per pass (rotating untested ones first) and lands a branch only if the merged tree passes `verify:test-baseline` + its own gates. (CI coverage is `continue-on-error: true` and never blocks.) |
| `quarantined` | Conflict or red gate. Train pushes `failed-<id>` at your commit, deletes `queue-*`, then posts `merge-train` `failure` naming the gate/path. | Fix on your branch, re-queue with `npm run land`, and delete your `failed-<id>` branch once landed. |
| `unverified` | Train could not prove landing or quarantine (e.g. `failed-*` ref would exceed GitHub's 255-byte limit, an empty merge could not be proved on `origin/main`, or a branch was still on the queue when the drain ended). A branch that vanishes mid-drain is skipped, not `unverified`. | Check `origin/main` and `failed-*`; shorten or delete a >255-byte `queue-*` name, or re-queue a branch left waiting. |

Confirm a landing directly (works on a public repo without push credentials):

```bash
git fetch origin main
git merge-base --is-ancestor <your-commit> origin/main && echo landed
git rev-parse --short origin/main
```

To watch queue and quarantine branches without login: `git ls-remote https://github.com/AskKim/A3-5 'refs/heads/*'`. Check once per drain, not in a tight loop.

### 6. Recovering from a quarantine (`failed-*`)

A `failed-*` branch keeps your commits intact. Compare it against current `origin/main`, fix the named gate or conflict on your branch, commit, and land via `npm run land`. Once your fix is proved on `origin/main`, delete your own `failed-*` branch (`git push origin --delete failed-<id>`).

If a chat vanishes mid-failure, `.github/workflows/cleanup-failed-branches.yml` (`scripts/cleanup-failed-branches.ts`) runs every 6 hours (`17 */6 * * *`): it never touches `PROTECTED_FAILED_BRANCHES`, deletes `failed-*` branches whose changes are already on `origin/main` (zero `+` lines in `git cherry`, past 24h), tries to rescue recoverable unmerged branches onto fresh `queue-*` branches, deletes unresolvable branches older than 72h, and updates the rolling `failed-branch-cleanup` issue. See [`HOUSEKEEPING.md`](./HOUSEKEEPING.md) for full cleanup policy.

### 7. Merge integrity guard (never overwrite `main`)

Never land with `git merge -s ours`, `git merge --strategy=ours`, or a whole-tree `git checkout --ours .`. That creates a merge whose tree silently drops files or reverts edits `main` already had, and normal `git log -- <path>` hides it (use `git log --full-history --all -- <path>` to see it).

- **Per-landing gate (`npm run verify:landing-merge`, runs in `verify:gates`):** Inspects only the landing merge and its two parents (plus merge base). Fails if the merge deletes a file a parent still had (unless intentionally deleted since the merge base or listed in `allowedDrops`) or restores an older copy of a file changed on one side only (`regeneratedPaths`, `merge=ours`, and `ignorePathPrefixes` are exempt).
- **Deep audit (`npm run verify:merge-integrity`):** Checks `mustExist`, all merges since `cutoff`, whole-tree copies, per-file content drops, and `.gitattributes` merge-driver coverage for `regeneratedPaths`.
- **Local pre-push guard (`.githooks/pre-push`):** Fast local check only — blocks direct pushes to `refs/heads/main` (unless `MERGE_TRAIN=1`) and blocks tracked conflict markers. `npm run pre-merge:check -- --merged` is an opt-in local diagnostic.

**Repairing a flagged drop:** Check which parent (`^1`, `^2`, or both) the gate named, restore, commit (the gate reads committed refs), merge `origin/main`, and re-land:

```bash
git checkout <merge>^1 -- <paths>   # use the parent the gate named
git commit -m "Restore dropped paths"
npm run verify:landing-merge
```

Only add an entry `{merge, paths, reason}` to `allowedDrops` in `scripts/merge-integrity.json` when the deletion was genuinely intended. An entry excuses **only** the exact paths it lists, and must be judged on the merged tree (an entry that looks load-bearing on bare `main` can be stale on a merged landing tree).


### 8. Cheap upload path and the already-fixed check

**Cheap upload path.** A branch push that only adds or edits a few files can use the GitHub tree API instead of the contents API. Send one tree with `base_tree` set to the parent commit's tree, plus the existing blob shas of the unchanged files, so each file is not uploaded again.

Before you trust that tree, check that the tree sha the API returns is equal to the tree sha of your local commit. If they differ, the branch is wrong, so stop and fix it before you queue.

**Already-fixed check.** Before you write a fix or a README row, look at current main and confirm the thing is still missing. If main already has it, say ALREADY DONE and change nothing. The Merge Train moves fast, and a duplicate change costs a landing slot.
