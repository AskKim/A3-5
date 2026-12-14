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

One file is a render, not a source: `MODULES.md`. `.gitattributes` marks it `merge=ours`, so a merge or rebase keeps the local render instead of conflicting on it — that file is
inert until the driver exists, and `scripts/install-git-hooks.mjs` (run from `npm run prepare`)
defines `merge.ours.driver` and `core.hooksPath=.githooks` in the clone. `.githooks/post-merge` and
`post-rewrite` then call `scripts/post-git-merge.sh`, which re-renders it from the merged sources. **Never hand-resolve a rendered file:** regenerate it, and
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
- **A landing is gated on the tree it would land.** `main` has one writer: `scripts/merge-train.ts`
  (`.github/workflows/land-queue.yml`) drains `queue-*` in FIFO order, rebuilds the renders and runs
  `verify:gates` on the merged tree before fast-forwarding `main`, quarantining a failure to
  `failed-*` instead of landing it. `.githooks/pre-push` is only a fast local guard — it blocks a
  direct push to `main` and a push carrying conflict markers — and
  `npm run pre-merge:check -- --merged` stays available as an opt-in diagnostic of the merged tree.

- **A plan claim is a pair, and it self-repairs.** A plan's `claimed_by:` with
`docs/plans/claims/<plan>.json` merge as separate files, so one side can come from another chat.
`scripts/post-git-merge.sh` runs `plans:claim reconcile`, which rewrites the marker from the claim
(the claim wins); `verify:plans` names the command on a disagreeing pair. The improvement id claims
this bullet used to cover retired with the registry, and a decision has no id to reserve: it is one
row in one file.

- **A prompt guardrail is a decision row.** A substring that a `/prompts/` file must keep, or must
never regain, is an `invariants` entry on a `gated` row in `docs/decisions/decisions.json`, checked
by `npm run verify:decisions`. There is no prompt ledger to add an entry to.
- **Recorded budgets are a hard ceiling, never auto-raised by a script.** `verify:chunks` measures and
compares; it never writes a cap from the run. A measured artifact over its recorded value fails the
gate, and the fix is to shrink the prose or to move the ceiling by hand in the commit that owns the
change.
- **App-wide decisions are not ledger entries.** They are `soft`/`rule`/`gated` rows in
`docs/decisions/decisions.json`, gated by `npm run verify:decisions`; nothing there is generated, so
there is no render to re-run and no id to protect.

## Decision rows and prompt guardrails

Prompt guardrails are ordinary `gated` rows in `docs/decisions/decisions.json`, checked by
`npm run verify:decisions`, and routine prompt edit history lives in git — there is no prompt ledger
to opt into, render or hand-resolve.

### Decision row fields

The field that says how binding a row is is `level`, not `status`.

| Field | Values | What it means |
| --- | --- | --- |
| `level` | `soft`, `rule`, `gated` | `soft`: a decision or preference, no gate. `rule`: binding policy, read from `where`. `gated`: a named `gate`, or `invariants`, fails when the row drifts. |
| `status` | `active`, `superseded` | `active`: in force. `superseded`: a later row replaced it, and it gates nothing. |
| `supersededBy` | an existing decision `id` | Required on a `superseded` row and refused on an `active` one. Name a live row, not another replaced row. |

`npm run verify:decisions` reads all three, plus ids, dates, `where` paths, gate names and the
invariants on an active `gated` row.
