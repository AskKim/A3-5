# 0004 — Defer the historical naming scrub indefinitely

## PART 1 — FOR HUMANS

Old versions of the brand name still sit inside nine historical commits. Rewriting them was measured,
but publishing the rewrite would disturb protected branches, so the scrub is deferred indefinitely.

## PART 2 — FOR AI / DEVELOPERS

**Status:** deferred (2026-11-30) — open-ended, no scheduled revisit.

## Context

The tracked tree is clean and `npm run verify:naming` bars the retired pre-rename spelling from every
tracked file (2,261 scanned on 2026-12-02), inside `npm run verify` and as its own `ci.yml` step. History is the one
place the spelling still lives: nine commits carry it, introduced 2026-11-27 and removed by
`d8f5bd7`, `953a0ec` and `18f38e1`. Commit **messages** contain it zero times; what remains is the
string inside old file contents — including inside the commits that removed it, which name what they
cleaned up.

The rewrite itself was measured, not estimated: `git filter-repo` in an isolated mirror clone rewrote
377 commits and 11 refs in about 12 seconds, produced a `main` whose tree is byte-identical
(`287f2ee`), and left zero hits in content and messages. The cost was entirely in publishing it:

- ruleset **Main** (`28299945`) is `active` with `non_fast_forward` and `deletion` and **no bypass
  actors**, so `main` rejects any non-fast-forward push;
- `PATCH /repos/AskKim/A3-5/rulesets/28299945` answers **404** — the available token can read
  rulesets but has no `Administration: write`, so the rule cannot be lifted from the workspace;
- five of the eight other `freebuff/*` refs have tips that touch `.github/workflows/release.yml`, and
  the fine-grained token refuses those pushes without `workflow` scope, so a scrub could not even be
  completed across every ref;
- `main` received two pushes (`0d7cc4f`, then `e6e6aca`) during the attempt, so there was no quiet
  window in which a rewrite would not have raced another chat.

Two further facts settle the value question: the tree is unchanged by a rewrite, so no behaviour,
test or build is affected; and a rewrite cannot un-publish — commit pages, forks and existing clones
keep the old objects regardless of ours.

## Decision

Do not rewrite history. Keep it as it is, keep `verify:naming` as the forward-looking guard, and
treat the historical occurrence as accepted risk. The deferral is open-ended: no date, no owner
trigger, no standing task. Re-attempting it is not deferred *work* to pick up later; it is a
permission exercise that only becomes worth doing if the old name turns into a legal or marketing
problem.

## Alternatives

- **Rewrite all refs now.** Rejected: needs a ruleset bypass window plus a workflow-scoped token,
  changes the SHA of every commit, and breaks every branch, clone, worktree and open PR for a change
  that alters no file.
- **Rewrite `main` only, leave the other refs.** Rejected: the spelling stays reachable from those
  refs, so the scrub fails at its own goal while leaving unrelated histories that can never be
  merged back.
- **Delete the merged `freebuff/*` refs, then rewrite `main`.** Rejected for now: the refs are merged
  and deleteable, but `main` still needs the bypass window, and deleting other chats' refs buys
  nothing while the spelling remains in `main`.
- **Squash to a single initial commit.** Rejected: same permission work, and it destroys the
  provenance that the append-only ledger cites, for a repository barely two weeks old.
- **Accept permanently, closing the question.** Not chosen: a deferral costs nothing and keeps the
  door open without implying the history is correct.

## Consequences

- `git log -p` and GitHub's commit views still show the pre-rename spelling, including in the
  commits that removed it. Anyone reading history sees the old name; that is accepted.
- `verify:naming` continues to block reintroduction in tracked files. History is deliberately out of
  its scope, so a future grep over history is not a gate failure.
- Should the name ever become a legal or marketing requirement, the recorded recipe is: freeze
  pushes; obtain a token with `workflow` scope; take a short bypass window on ruleset `28299945`;
  replace the hyphenated, spaced, underscored and camel-case variants plus their capitalised forms;
  rewrite **all** refs; push with force; then re-clone each chat and worktree. Trees are unchanged,
  so no reverification beyond a tree-hash comparison is needed.
- This file is the record. A later reader should not re-run the scrub as "cleanup" during ordinary
  work: the blockers are permissions on the remote, not code in this tree, so repeating the attempt
  without them changes nothing.

## References

- `docs/decisions/0003-retire-pre-rename-storage-names.md` — the tree-side decision this defers the
  history side of.
- `src/domain/namingPolicy.ts` and `scripts/verify-naming.ts` — the gate and its three exemptions.
- `IMP-258`, `IMP-259` — the gate and the compatibility-reader removal.
