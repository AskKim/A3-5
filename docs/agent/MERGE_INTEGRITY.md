SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Why landings dropped files, and the guard that catches it

## PART 1 — FOR HUMANS

Files kept landing on `main` and then disappearing days later, and `git log` on the missing file
showed nothing — as if it had never existed. It had: the landing merge that carried it recorded
`main` as a parent but kept its own branch's tree untouched, so everything `main` had gained since
the branch forked was thrown away. Nothing conflicted, nothing failed, and the next chat's update
quietly copied the deletion forward.

`npm run verify:merge-integrity` now reads those landing merges and names the files that vanished.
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
`scripts/merge-integrity.json` and checks four legs:

1. **The tree.** Every path in `mustExist` — the files a landing has already dropped once — is
   present. History-free, so it also runs in CI's shallow checkout and turns `main` red on the
   landing that drops one again.
2. **The merges.** Every merge reachable from `HEAD` (else `origin/main`, else `FETCH_HEAD`) but not
   from `cutoff` is audited. `HEAD` comes first on purpose: the landings a push is about to carry
   exist only on the branch, so auditing `origin/main` alone would check every merge except the ones
   being landed — and a merge committed locally is exactly when a stale tree becomes a drop.
   A path the merge deleted is a drop when both parents had it, or when one parent added it after
   the merge base. A path absent from the merge base was deleted on purpose by one side, so it is
   not a drop. The failure names the merge, the paths, and whether the tree was a whole-parent copy.
   An `allowedDrops` entry is `{merge, paths, reason}` and excuses **only the paths it lists**:
   anything else the same merge dropped, or any file it still holds in the stale version, fails on
   its own. That is the difference between recording a loss and covering a merge — a one-path entry
   once stood in for a whole merge and let a stale `moduleHiderIds.ts` through behind it.
3. **The whole-tree copy.** A merge whose tree equals one parent's tree while the other parent
   differs is a whole-tree copy: the other side's edits inside files that still exist are gone, and
   no file vanished for leg 2 to notice. It fails on its own, naming the files the other side had
   changed. Proven on a synthetic repository where both sides edited one existing file and the merge
   kept one side with `git merge -s ours`; the gate named the file.
4. **The per-file revert.** A merge that keeps a mixed tree can still revert a single file: it
   resolves the path to the blob it had before the fork while the other side had changed it since,
   so the file stays, `git log` shows no deletion, and leg 2 sees nothing. The gate compares each
   side's changes after the merge base with the merge's own blob, and fails when the merge wrote the
   base blob back and the checked ref still holds it. `f437cb5d` is that shape: its `allowedDrops`
   entry recorded one lost path while the same merge put a stale `moduleHiderIds.ts` back. The leg's
   first full run named more of them, above all `b75e9f07`, which resolved 14 files main had changed
   — the advisory owner-check wording, the no-root sweep section and IMP-564's three wiring files —
   back to their pre-fork content.

   `ignorePathPrefixes` keeps the plan files under `docs/plans/` out of legs 2 and 4: a finished plan
   is deleted in the run that finishes it, so a merge carrying that deletion is the plan lifecycle,
   not a lost landing.

Legs 2–4 need real history. A shallow clone prints a `SKIP` line naming the shallow checkout instead
of passing silently; CI still runs leg 1.

### Repairing a drop

```bash
git checkout <merge>^2 -- <paths>     # take the versions the dropped side still had
npm run verify:merge-integrity
```

A revert has no deletion to undo, so take the other side's copy back instead:

```bash
git checkout <merge>^2 -- <paths>
npm run verify:merge-integrity
```

The gate reads the committed ref, so an uncommitted restore keeps reporting until it is committed.
When the other side's copy no longer builds — the `8e0f3df0` module-reference files still import
`MODULE_CHECK_LABELS`, which the module no longer exports — record those paths with that reason
rather than resurrecting a copy that breaks `tsc`.

Then merge `origin/main` again and land. If the deletion was intended — a real removal, not a merge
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
