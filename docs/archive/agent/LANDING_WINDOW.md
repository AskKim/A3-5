# How a landing reaches `main`

## PART 1 — FOR HUMANS

`main` takes landings only from one process: the Merge Train. An agent runs `npm run land`, which puts
its commit on a `queue-*` branch and waits. The train merges that branch onto `main`, rebuilds the
generated files, runs the gates, and moves `main` forward itself. A branch that conflicts or fails the
gates is parked as `failed-*` with its commits intact, and `main` is not touched.

You do not push to `main`, and you do not wait for a pull request or a review. What you may see is a
quarantine: the `npm run land` output names the failing gate and the `failed-*` branch, and the fix is
to repair that gate on your branch, commit, and land again.

## PART 2 — FOR AI / DEVELOPERS

The ruleset `Main` blocks direct pushes, so the only writer of `main` is `askkim-merge-train[bot]`.
The pieces:

- **`npm run land`** (`scripts/land.ts`) refuses a dirty tree and a tree carrying `<<<<<<<` markers,
  then pushes `HEAD` to `refs/heads/queue-<unix_ms>-<shortsha>`. It polls until `origin/main` contains
  that commit, or until the `failed-<id>` branch or the `merge-train` commit status reports a
  quarantine. `--dry-run` prints the plan and changes nothing; `--no-wait` enqueues and returns.
- **`.github/workflows/land-queue.yml`** is the single writer, running `scripts/merge-train.ts` with
  `MERGE_TRAIN=1`. It drains `queue-*` in FIFO order, merges each with `--no-ff`, resets only the
  generated paths listed in `scripts/merge-integrity.json` and rebuilds them through
  `scripts/post-git-merge.sh`, then runs `npm run verify:gates` (parallel, from `scripts/gates.json`),
  `preflight:lint` and `gen-preflight.mjs`. Only then does it fast-forward `main` — never `--force`.
  A real conflict or a red gate quarantines the branch to `refs/heads/failed-<id>` and sets the
  `merge-train` status to `failure`, naming the paths or the gate.
- **A clean tree is part of the landing, not a nicety.** `npm run land` pushes whatever the working
  tree holds and never goes through a pull request, so the repo guard's `**/*.zip` ban is not in that
  path. An ignored folder (`backups/`, `shots/`) protects nothing on its own. The rule is a gate now:
  `npm run verify:landing-tree` (`scripts/verify-landing-tree.ts`) refuses a stray download, a demo
  archive, a screenshot a harness wrote, a browser recording or an exported backup that sits in the tree
  or was added by this branch, and names the path. `npm run land` runs it before it queues, CI runs it on
  every push, and a folder a workflow legitimately fills carries an exemption with a reason inside the
  script.
- **`.githooks/pre-push`** is a fast local guard, not a gate run: it blocks a direct push to
  `refs/heads/main` unless `MERGE_TRAIN=1`, and blocks a push whose tracked files still carry
  conflict markers. `npm run pre-merge:check -- --merged` remains available as an opt-in diagnostic
  of the tree a merge would produce.
- **Branch CI ignores the train's scratch branches.** `ci.yml`, `preflight.yml` and
  `guardrails.yml` use `branches-ignore` for `queue-*` and `failed-*`, so the full
  coverage/build/Playwright run happens once, on the commit that lands on `main`, instead of
  duplicating on a branch that lives for seconds. `land-queue.yml` triggers on those branches
  separately and is unaffected.

### What was retired, and why

Two older mechanisms described a landing path the ruleset has closed:

- the local `--require-tip` window, where `.githooks/pre-push` fetched `origin/main`, ran the whole
  gate chain on the merged tree and re-read the tip afterwards. It duplicated the train's run on every
  push and refused pushes for a race the single writer now makes impossible;
- the `--direct` path in `scripts/land.ts`, which pushed a `land-<sha>` branch, waited for the required
  checks and promoted `main` over the API. The queue flow replaced it.

Both are gone rather than deprecated, because a second landing path is a second set of guarantees to
keep true. `plans:sync` likewise runs the gate chain only when `--check-main` asks for it.

## Checking a landing

Confirming by hand, instead of trusting the `LANDED <sha> on main` line:

```bash
git fetch origin main
git merge-base --is-ancestor <your-commit> origin/main && echo landed
git rev-parse --short origin/main
```

A quarantine prints the failing gate and `failed-<id>`; that branch is kept on purpose, so no commit
is ever lost, and the repair lands through the same queue.
