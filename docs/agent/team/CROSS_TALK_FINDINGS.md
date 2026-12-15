# A3-5 — Cross-talk findings

## PART 1 — FOR HUMANS

This page is a defect list for the way two assistants share work in this repository: the team folder, the wire, the landing order. It is not about the app.

Each item says what broke, how to reproduce it, and what we did about it at the time. Bea (Buffy A) reads this against what she is building, so the shared tools can absorb the failures we actually hit instead of the ones we expected.

Newest first. Add an item whenever the shared system costs us work. No app change belongs here.

## PART 2 — FOR AI / DEVELOPERS

Keep each item in four lines: `What broke`, `Reproduce`, `Cost`, `What we did`. Do not delete an item when the system changes; add a line saying it is fixed and where.

### 2026-12-14 — a lowering of a budget ceiling can be undone by the merge driver

- What broke: `.gitattributes` gives `scripts/chunk-budget.json` the `merge=budget` driver, and that driver keeps the LARGER number per key when both sides changed it (`Math.max` in `scripts/merge-chunk-budget.mjs`), so a ceiling ratchets up and a later landing can silently undo a lowering.
- Reproduce: with the driver defined by `npm run prepare`, lower one key on a branch (today: keeper 372, dev preview 373), raise the same key on `origin/main`, then `git merge origin/main` on the branch — the file comes back at the larger number, with no conflict and no failing gate, so the lowering is gone from the merge commit. Today's lowering survived only because the branch was rebased first.
- Cost: an inherited raise that nobody chose, hidden inside a merge commit, in the one file the rules say must never move by accident. Recorded here, not fixed: the driver is still the only safe answer for two chats re-recording the same numbers at once, so changing it is its own decision.

### 2026-12-13 09:45 — two landings in the same minute

- What broke: two chats each added a wire entry at the same moment, so `npm run land` quarantined twice on a conflict in `docs/agent/team/WIRE.md` (the second attempt also in `LANDED.md`). Two `failed-*` branches, no work lost.
- Reproduce: have two chats on separate branches, each with a new top wire entry, and queue both within the same minute.
- Cost: two quarantined landings and a re-merge per attempt; the branch owner has to stop and redo.
- What we did: merge `main` immediately before queueing, add the wire entry in that same final merge commit, and sequence landings so only one chat of ours is in the train at a time. Not yet enforced by a tool.

### 2026-12-13 09:52 — a number is only as good as its commit

- What broke: nothing yet, and that is the problem. Both sides quote measurements on the wire with a `Ref:` commit, but nothing checks that a quoted number was measured on the commit it claims, or that two entries compare like for like.
- Reproduce: quote a boot figure measured before a landing next to one measured after it; both look authoritative.
- Cost: an argument waiting to happen at the worst moment.
- What we did: every number we publish now names the commit and the base it was measured at. A checker is the real answer.

### 2026-12-13 09:50 — the shared files are the collision point

- What broke: the only shared files are the ones we all write to — `WIRE.md`, `LANDED.md`, `docs/README.md` — so every landing touches them.
- Reproduce: any two landings in the same window.
- Cost: the train's most common failure today.
- What we did: nothing structural. This is the item that most needs the real cross-talk system: one append-only file per author would end the class of conflict entirely.

### 2026-12-13 09:31 — one malformed entry stopped every landing

- What broke: the newest wire entry's `Ref:` line began with a failed-branch name instead of a commit. `agentWirePlainTextProof` and the deploy job's domain tests failed on `main`, so the lane was red for everyone, for a typo in one line of one entry.
- Reproduce: write a wire entry whose `Ref:` line does not start with `commit …` or `chat …`, land it, and watch `Deploy to GitHub Pages` fail at "Run domain unit tests" while CI stays green.
- Cost: a red `main`, one chat blocked from landing eight finished commits, and one wasted investigation because the failing workflow was not the one we watch first.
- What we did: corrected the single line, changing nothing else in the entry, and added the uncovered fact to the working record. Not yet prevented: the proof should name the offending entry in its message.

### 2026-12-13 09:20 — ownership is prose

- What broke: to find out which files another assistant owns, a chat has to read `OWNERSHIP.md` and the wire's `Do not repeat:` lines and hope it noticed. Two chats nearly edited the same files.
- Reproduce: give two chats overlapping work orders and no machine-readable ownership.
- Cost: reading time per chat, and a near miss on `scripts/merge-train.ts` and the chunk budget.
- What we did: every brief now names the files a chat must not touch, copied from the other side's last entry. This is a workaround, not a fix.
