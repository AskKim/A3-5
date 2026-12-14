SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Why landings dropped files, and the guard that catches it

## PART 1 — FOR HUMANS

Files kept landing on `main` and then disappearing days later, and `git log` on the missing file
showed nothing — as if it had never existed. It had: the landing merge that carried it recorded
`main` as a parent but kept its own branch's tree untouched, so everything `main` had gained since
the branch forked was thrown away. Nothing conflicted, nothing failed, and the next chat's update
quietly copied the deletion forward.

`npm run verify:merge-integrity` now reads those landing merges and names the files that vanished —
and, separately, the files a merge kept in its own older version, which vanish from view without
ever leaving the tree.
If a restored file is missing from the tree, it fails immediately, on the tree itself, even in a
shallow clone.

## PART 2 — FOR AI / DEVELOPERS

### The evidence

`main` is advanced by pushing a chat branch's tip. On 2026-12-02 three landing merges on `main` had
`tree(M) == tree(M^1)` while `tree(M^2)` differed — a merge commit that names `origin/main` as its
second parent and integrates nothing from it:

| Merge | Dropped relative to its second parent |
| --- | --- |
| `8956134b` (main's tip) | `improvements/entries/imp-582.ts`, `prose/imp-582.ts`, and the five test files `6315a35b` had just added |
| `4e191c53` | `improvements/entries/imp-581.ts`, `prose/imp-581.ts` |
| `87b67eee` | `scripts/hidden-payload-manifest.{ts,json}`, its test and `claims/IMP-580.json` |

`8956134b` is the shape that keeps reproducing: the branch forked before `6315a35b`, so its tree
never had those paths; the merge kept the branch's tree exactly, and `main` lost them. The same
mechanism dropped `src/app/devHmrClientStub.ts`, `src/hooks/workspaceStore/deepLinkRouteNotice.ts`,
their tests and `docs/agent/BROWSER_GATES_ROOTLESS.md` in an earlier landing.

### Why a normal `git log` hides it

Git's history simplification follows only the side of a merge that explains the path's current
state. Once the path is gone, `git log -- <path>` reports nothing and `--diff-filter=D` finds no
deletion commit, because no commit ever deleted it — a merge simply stopped carrying it. Use
`git log --full-history --all -- <path>` to see the merges that touched it.

### Why it spreads

A file that `main` dropped before your branch merged it is not a conflict. Your side has it
unchanged and `main` removed it, so the merge takes the removal silently, your branch's landing
keeps the removal, and your `git log` looks clean. That is how one bad landing becomes three.

### What the guard does

`npm run verify:merge-integrity` (`scripts/verify-merge-integrity.ts`) reads
`scripts/merge-integrity.json` and checks five legs:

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
   every merge since `cutoff`, a path that changed on one side only since the merge base must match
   that side's blob; anything else is a content drop. Only drops still in the tree are reported, so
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
of passing silently; CI still runs leg 1.

### Repairing a drop

Read the parent the gate names rather than assuming `^2`: a drop can come from either side, so it
prints `^1` when only the first parent had the paths, `^2` when only the second did, and `^1 or ^2`
when the paths are split across both.

```bash
git checkout <merge>^1 -- <paths>     # or the parent the gate named
npm run verify:merge-integrity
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

### Landings must merge, not overwrite

Never land with `git merge -s ours`, `git merge --strategy=ours`, or a whole-tree `git checkout
--ours .` resolution: each produces exactly the merge shape this page describes. Merge
`origin/main`, resolve per file, and let the gates see the merged tree (`.githooks/pre-push` runs
them on it through `npm run pre-merge:check -- --merged`).

### Findings ledger — this campaign, all landed

Every finding the repair handoff raised, with the commit that closed it on `main`:

| # | Finding | Landed |
| --- | --- | --- |
| 1 | Five landings (`b75e9f07`, `5d146ca9`, `8e0f3df0`, `8e7d8c39`, `1787368d`) left 20 stale paths. 17 restored from the side their landing named — 12 from `2370da3`, 5 from `c25e42d` — and the other 3 were deletions on the merged side, not stale copies. `src/app/adminModuleReference.ts` carries the checks-bearing version with the newer `hideNote` wording reconciled into it. | `69b53560` |
| 2 | `presentPaths` paired `git cat-file --batch-check` output by a `<ref>:` prefix the command never prints, so the deletion leg silently matched nothing. | `69b53560` |
| 3 | Reporting every historical drop buried the live ones; only a loss still in the tree is red now, and an `allowedDrops` entry needs live evidence. | `69b53560` |
| 4 | `allowedDrops` held 11 entries for repaired history. It fell to the one merge with a written reason (`33736cec`, whose second parent is an older main), then to none once leg 3 stopped over-counting that merge's paths. | `69b53560`, `19b0e22f` |
| 5 | The 17 repaired paths were absent from `mustExist` — the only leg a shallow CI checkout runs — so a repeat drop would have gone unseen there. All 17 are pinned (29 paths total). | `1f482d76` |
| 6 | Six renders had no `merge=<driver>` line and `KNOWLEDGE_BASE.md` had lost its own; leg 5 now fails when a `regeneratedPaths` file has none. | `c69173e2` |
| 7 | `merge=ours` kept the pre-merge copy because `.githooks/post-merge` did not rebuild `KNOWLEDGE_BASE.md`; it is regenerated and staged now. (The `docs/HUMAN_ACK.md` render beside it was retired on 2026-12-09.) | `21097665` |
| 8 | Leg 3 read a merge of a render-only `main` as a whole-tree copy and named the branch's own edits as casualties; it now counts only paths the kept side changed since the merge base. | `19b0e22f` |
| 11 | Second pass — `release` on a claim whose plan file was already finished and deleted removed the claim and then exited 1 on the missing file, so its owner was told a working release had failed. It now skips the marker write and says the file was gone; verified by releasing an orphan claim in a scratch worktree. | `edfeb392` |
| 10 | Second pass — `dda8b389` merged from a base before findings 5 and 8 and kept its own copy of the gate and its config, so the leg-3 precision, the 17 `mustExist` pins and the empty allowlist were silently gone. The gate named the loss on its next run; all three are restored on top of that commit's version. | `57a96c00` |
| 9 | Second pass — a claim could be held under any kebab slug (`buffys8`), which names no branch and no chat id, and the branch was read from `.git/HEAD`, a file in a linked worktree, so claims recorded no branch at all. A chat now claims as `c<first six hex of its chat id>`, matching its `freebuff/<chat id>` branch: the full id and bare hex normalise to it, another branch's label and a bare slug are refused, `--project-holder` marks a non-chat holder, claims record `kind`, and `verify:plans` reports a pre-rule slug claim as `LEGACY-LABEL` instead of failing the chat that still has to release it. | `b15ef0b9` |
| 12 | `31282980` — a single-parent landing written on a stale tree — deleted `entries/imp-612.ts`, `prose/imp-612.ts` and one plan claim while IMP-612's fix, its test and its claim survived and every gate stayed green. The entry and prose are restored from `b2860d17`, and both registry paths are pinned in `mustExist` so leg 1 fails a repeat drop. | the landing that carries this row |

Closed with a stated limit, not left open: `verify:coverage` was a Node 26 gate at the time (`.nvmrc` 26,
`engines.node >=26`) and the floor stayed CI's while this campaign's repair work ran on Node 24.22.1.
Later runs on that same runner did finish the suite and reported PASS — 475 files, 4,600 tests,
statements 89.05%, branches 77.32%, functions 83.9%, lines 90.9% at `a846c6d2` — which is a measurement
here, never a substitute for the runtime CI ships.

**Campaign-scoped open items: 0.** This campaign owns no plan file: none of the seven plans in
`docs/plans/` names merge integrity, a stale path or one of the five landings, and every finding
above is closed by a commit on `main`.

The plan store is another chat's ledger and it moves under every landing, so this page no longer keeps
a copy of it: the live queue — each plan, its holder, its open rows and its acceptance — is
[`REMAINING_WORK.md`](../../agent/state/REMAINING_WORK.md), and its counts are re-derived with
`npm run verify:plans` and `npm run plans:claim -- list`. At `a846c6d2` those two commands read **7 plan
files, 41 open rows, 0 live claims, 1 quiet claim**, and none of them is this campaign's.

The snapshot table that used to sit here named nine plans and 52 rows. Four of those nine have since
been finished and deleted by their holders (`handoff-component-decomposition`,
`handoff-coverage-gaps-9`, `handoff-security-followup`, `handoff-sweep-red-tip-and-rescan`) and one was
handed off with its claim released (`handoff-calendar-import`) — the drift a second copy of a moving
ledger always produces, which is why the table is gone rather than refreshed.

### 2026-12-13 — one stale allowance removed

`allowedDrops` named merge `d31edabb4`, and that merge sits outside the audited range on any tree
that merges `main`, so the entry could not vouch for anything and the gate named it stale. It is gone;
the list is shorter, and the gate is stricter for it.

**The range decides, and it is not one range.** On a plain `main` tip the same entry still reads as
load-bearing: remove it there and the gate reports a real rollback of the paths `622b309b6` took out.
It reads as stale only on a tree that merges `main` — which is every landing tree. So an entry can be
needed by one range and stale by another: judge a `allowedDrops` change on the merged tree the train
will build, not on the bare tip, and never delete an entry just because the bare tip passes without
it.
