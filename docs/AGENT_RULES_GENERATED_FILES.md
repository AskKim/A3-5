# Generated files, ids and merges

## PART 1 — FOR HUMANS

Three large files in this project — the improvement log, the prompt log and the module list — are
written by a generator from small source files and must never be edited by hand. This page explains
how a merge keeps those files correct, how a chat reserves an improvement number before it writes an
entry, and why a claim and its marker are two files that repair themselves.

## PART 2 — FOR AI / DEVELOPERS

Moved out of `AGENTS.md` on 2026-12-01 to keep that file inside its 40,960 B per-request budget; the
rules are unchanged. `AGENTS.md` section 6 still carries the ledger, entry and gate rules that apply
to every edit - this page holds the merge plumbing and the prompt-entry procedure.

## Generated files and merges

Two files are renders, not sources: `PROMPT_CHANGES.md` and `MODULES.md`. `.gitattributes` marks both
`merge=ours`, so a merge or rebase keeps the local render instead of conflicting on it — that file is
inert until the driver exists, and `scripts/install-git-hooks.mjs` (run from `npm run prepare`)
defines `merge.ours.driver` and `core.hooksPath=.githooks` in the clone. `.githooks/post-merge` and
`post-rewrite` then call `scripts/post-git-merge.sh`, which re-renders both from the merged registry
and sources. **Never hand-resolve a rendered file:** regenerate it, and
commit the result (amend the rebased commit). `npm run verify` still fails if that render never ran.
A render that cannot run — `node_modules` missing, or any step exiting non-zero — prints a
`STALE RENDERS` block and exits 1 instead of warning and exiting 0, and in `--stage` mode that
refuses the commit, so a merge cannot end looking clean with the pre-merge ledger in the tree.

- **Two more generated files merge mechanically, because a conflict in either has one safe answer.**
  `scripts/chunk-budget.json` is `merge=budget`: `scripts/merge-chunk-budget.mjs` keeps the larger
  number per key and unions the chunk lists, so a merge between two chats' re-records cannot land a
  loosened ceiling. Every budget is compared upward, so max never hides a regression and the next
  `--write-budget` tightens it again. `prompts/preflight/uni/reports/_triage.md` is `merge=union`: it
  is an append-only log, and two runs appending at the same offset should keep both lines. Both
  attributes are inert until `npm run prepare` defines the drivers, the same as `merge=ours`.
- **A push is gated on the tree it would land.** `.githooks/pre-push` runs
  `npm run pre-merge:check -- --merged`, which merges the fetched `origin/main` into a throwaway
  worktree at `HEAD` and runs the gate chain on that result — the tree nobody tested while both sides
  were green alone. It skips (with a printed reason) when `node_modules` is missing or the remote is
  unreachable, and refuses only a red merged tree or a merge conflict. Hosted pushes may not run local
  hooks, so the same check stays available by hand.

- **A plan claim is a pair, and it self-repairs.** A plan's `held_by:` with
`docs/plans/claims/<plan>.json` merge as separate files, so one side can come from another chat.
`scripts/post-git-merge.sh` runs `plans:claim reconcile`, which rewrites the marker from the claim
(the claim wins); `verify:plans` names the command on a disagreeing pair. The improvement id claims
this bullet used to cover retired with the registry, and a decision has no id to reserve: it is one
row in one file.

- **A new prompt entry is a registry entry.** Add the `PromptChangeEntry` to
`src/domain/promptRegistry.ts`, then `npm run regen:ledgers` rewrites `PROMPT_CHANGES.md` from the
registry. Never hand-edit the ledger and never resolve a merge on it by hand.
- **One entry per kept prompt version, not per edit.** A revision that lands is one entry with its
`decidedOn`, `version` and `commitShaOrTag`; `supersedes` is optional, `status: superseded` requires a
`supersededBy`, and an invariant's rationale stays with its entry so a later reader can see why the
substring is pinned.
- **Recorded budgets are a hard ceiling, never auto-raised by a script.** `verify:prompts` measures and
compares; it never writes a cap from the run. A measured artifact over its recorded value fails the
gate, and the fix is to shrink the prose or to move the ceiling by hand in the commit that owns the
change.
- **App-wide decisions are not ledger entries.** They are `soft`/`rule`/`gated` rows in
`docs/decisions/decisions.json`, gated by `npm run verify:decisions`; nothing there is generated, so
there is no render to re-run and no id to protect.

## Prompt entry shape and gate rules

Moved out of `AGENTS.md` section 6 on 2026-12-02 for the same budget reason; the rules are unchanged.

- **Prompts:** opt in with all three of `decidedOn`, `version` and `commitShaOrTag`. `supersedes`
  is optional — omit it for a first kept version, which has nothing to replace — but
  `status: superseded` requires `supersededBy`.
- **Gates:** `verify:prompts` checks the registry invariants, the `PROMPT_CHANGES.md` header/entry
  contract and freshness against a fresh render, and runs in `npm run verify` and in every gating
  workflow (`ci`, `deploy-pages`, `release`, `build-android-apk`). It rejects a half-opted-in entry
  (some ledger fields without the full opt-in), a `superseded` entry with no `supersededBy`, and any
  entry outside the pinned `LEGACY_PROMPT_ENTRY_IDS` list that omits the ledger fields, a `decidedOn`
  that is not a real `YYYY-MM-DD` calendar date, and a `supersededBy` that names no entry — so a new
  revision cannot be logged in the old shape. `verify:decisions` does the same job for the decision
  rows.
