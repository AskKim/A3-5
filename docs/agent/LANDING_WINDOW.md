# The Landing Window

## PART 1 — FOR HUMANS

A push lands only when `origin/main` is still the sha the gates ran against. `.githooks/pre-push` pins
the tip it fetched, and after the gate run it reads the tip again: if another chat landed in between,
the push is refused with both shas named, and you merge the new tip and re-run. Nothing is pushed on a
refusal, so no chat ever lands a green run that describes a commit main no longer has.

## PART 2 — FOR AI / DEVELOPERS

Several chats land on this `main` at once. Each one merges `origin/main`, runs the gates on the merged tree, and pushes — 2 minutes for `npm run verify:gates`, up to 15 for a build plus the whole suite. If another chat lands during that window, the gates have verified a tree that is no longer the tip, and the "green" run describes a commit nobody pushed. That is the failure this check removes.

## The rule

**A push lands only if `origin/main` is still the sha the gates ran against.**

`.githooks/pre-push` reads the tip it fetched, passes it to `pre-merge:check --merged --require-tip <sha>`, and that check re-fetches after the gate run. If the tip moved, the push is refused and both shas are named:

```
[pre-merge] FAIL — origin/main moved while these gates ran (a1b2c3d → e4f5g6h): another chat
landed, so this tree is not the tree the push would land. Merge the new tip, re-run, and push again.
```

Nothing is pushed in that case, so the losing chat merges and re-verifies instead of landing a stale green.

## Why not a lock

The obvious design is a lock ref moved with `--force-with-lease`, which would make the remote do the compare-and-swap. It was built and measured on this runner and dropped: `git push` here has no credentials (`fatal: could not read Username for 'https://github.com'`), and only the hosted push path is authenticated. A lock that only the hosted path can write would be dead on any runner using local hooks — a lock nobody can take is worse than no lock, because the hook would read "free" every time and claim a serialization it never had.

The window check needs no credentials and no extra ref, because the remote already gives it for free:

- **`main` only moves forward.** Git refuses a non-fast-forward push, so a chat whose `HEAD` does not contain the new tip cannot land at all — the remote rejects it before this check even matters.
- **The push is the last step of the window.** Between the re-fetch and the push leaving there is a fraction of a second, and a land in that gap still fails at the remote rather than replacing anything.
- **Both halves agree.** The pinned tip and the fast-forward rule are the same guarantee from two sides: only a chat whose verified tree *is* the new tip can land.

## Using it

Ordinary pushes need nothing: the hook pins and checks by itself. A full sweep (build plus the suite, 10–15 minutes) will usually lose the window while another chat keeps landing — merge the new tip, re-run, and push again; the refusal is the check doing its job, not a failure of the run.

`--merged` carries the check by default: it records the tip it fetched and re-reads it after the gate chain, so
a caller that never passes the flag — a hosted push that runs no local hook — is held to the same window.
`--require-tip <sha>` pins a different one deliberately, and `npm run pre-merge:check -- --merged --require-tip
"$(git rev-parse FETCH_HEAD)"` is the by-hand form of what the hook does.

## What the hosted push actually runs

The hosted push path runs this repository's own check, so the window covers it: it prints, verbatim,
the two lines only `scripts/pre-merge-check.ts` writes —
`[pre-merge] rebuilt the derived ledgers, module list, knowledge base and rules receipt in the merged tree`
(line 361) and `[pre-merge] checking HEAD merged with FETCH_HEAD <sha> "<subject>" — N commit(s) ahead
of HEAD, M local commit(s) to land` (line 370) — followed by one `PASS <gate>` line per gate in the
`verify:gates` chain. That is `pre-merge:check --merged`: a throwaway worktree at `HEAD`, the fetched
tip merged in with hooks off, the renders rebuilt, then the gates. Because `--merged` pins the fetched
tip by default, the same run also re-reads the tip at the end, so a chat that lands mid-run makes the
hosted push fail with the `origin/main moved while these gates ran` line instead of landing a stale
green.

## With required checks on `main` (from 2026-12-03)

Ruleset `Main` requires two checks — `preflight` and `Validate Workflows, Protected Folders &
Architecture` — with **no bypass**, because every agent here pushes as the owner and an admin bypass
would exempt all of them. The first context is the job id, not the workflow title: `preflight.yml`
is *displayed* as "Preflight CI", but the check GitHub reports is `preflight`, and a ruleset that
requires the display name blocks every landing forever with "Expected — waiting for status to be
reported". Landing therefore has two steps instead of one:

1. **Prove the sha.** Push the commit to a branch. Pushes to branches are unrestricted, and the two
   checks attach to that commit's sha — not to the branch (check runs are per commit).
2. **Promote the sha.** Fast-forward `main` to the same sha: `git push origin <branch>:main`, or the
   hosted path with the same commit. Because that sha already carries green runs, the push is
   allowed. Delete the branch afterwards (§8).

No pull request and no review are involved. What changes is the second refusal: a **direct push of a
commit the checks have never seen** is rejected by the remote, not by the hook. That is the rule
doing its job — merge `origin/main`, re-run on the branch, promote the new sha, and never treat the
rejection as a reason to remove or bypass the ruleset.

The local `--require-tip` check above still runs and still matters: it is what stops a green run from
describing a stale tree. It is no longer the only guarantee — the remote now enforces the sha too.

### `npm run land` — single-writer `queue-*` Merge Train

`npm run land` enqueues `HEAD` onto `refs/heads/queue-<unix_ms>-<shortsha>` and polls `origin/main`
until the single-writer workflow (`.github/workflows/land-queue.yml` running `scripts/merge-train.ts`)
lands it in FIFO order, auto-renumbering colliding `IMP-NNN` entries and rebuilding generated ledgers
and carriers. On a real source conflict or red gate, the train leaves `main` untouched, quarantines
the branch intact to `refs/heads/failed-<unix_ms>-<shortsha>`, and sets commit status `merge-train`
to `failure` naming the conflicting paths or failing gate.

The branch name has no slash on purpose (`queue-*` matches `branches: ["queue-*"]` and `["*"]`).
Use `--no-wait` to enqueue without polling, `--dry-run` to preview, or `--direct` for the legacy
`land-<sha>` path during ruleset transition.

It refuses a dirty tree or `<<<<<<<` conflict markers before pushing. Every quarantine leaves
`failed-<id>` intact so no commit is ever lost.

### Why not all four checks

`Test, Typecheck & Build` and the APK build take minutes, while `main` here takes a landing every
minute or two. A required check that finishes slower than the branch moves means every promotion
needs a fresh merge, which makes a fresh sha, which needs a fresh run — at this cadence the queue can
starve itself. The two fast checks are the part that fits the window. Making the build a required
check needs either a slower landing rate or a PR/merge-queue path first.

## What it does not do

It does not stop another chat from pushing: it stops *this* chat from landing a tree that is no longer current. It also does not make a red tree landable — the same hook still refuses that — and `verify:merge-integrity` still fails a merge that dropped the other side's edits.

An unreachable `origin` at the re-fetch is a `WARN` and exit 2, never a pass: the window was not checked, and the output says so.
