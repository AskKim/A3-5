# Generated files, ids and merges

## PART 1 — FOR HUMANS

Three large files in this project — the improvement log, the prompt log and the module list — are
written by a generator from small source files and must never be edited by hand. This page explains
how a merge keeps those files correct, how a chat reserves an improvement number before it writes an
entry, and why a claim and its marker are two files that repair themselves.

## PART 2 — FOR AI / DEVELOPERS

Moved out of `AGENTS.md` on 2026-12-01 to keep that file inside its 40,960 B per-request budget; the
rules are unchanged. `AGENTS.md` section 6 still carries the ledger, entry and gate rules that apply
to every edit - this page holds the merge plumbing, the claim pairing and the id procedure.

## Generated files, ids and merges

Three files are renders, not sources: `IMPROVEMENTS.md`, `PROMPT_CHANGES.md` and `MODULES.md`.
`.gitattributes` marks all three `merge=ours`, so a merge or rebase keeps the local render instead of
conflicting on it — that file is inert until the driver exists, and `scripts/install-git-hooks.mjs`
(run from `npm run prepare`) defines `merge.ours.driver` and `core.hooksPath=.githooks` in the clone.
`.githooks/post-merge` and `post-rewrite` then call `scripts/post-git-merge.sh`, which re-renders all
three from the merged registry and sources. **Never hand-resolve a rendered file:** regenerate it, and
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

- **A claim is a pair, and it self-repairs.** A plan's `held_by:` with
`docs/plans/claims/<plan>.json`, and an id's `claims/IMP-NNN.json` with its entry's `claimToken`,
merge as separate files, so one side can come from another chat. `scripts/post-git-merge.sh` runs
both reconcilers: `plans:claim reconcile` rewrites the marker from the claim (the claim wins),
`improvements:id reconcile` rewrites the claim from the landed entry (the entry wins). Both gates
name the command on a disagreeing pair. A claim that never became an entry is swept after a day — by
`claim` itself as well as `prune` — and one whose entry landed is never swept.

- **New entries are new files.** Write `src/domain/improvements/entries/imp-<NNN>.ts` exporting
`IMP_<NNN>`, then `npm run regen:entries` (also part of `regen:ledgers`) rewrites `entries/index.ts`
(`NEW_ENTRIES`, spread after the frozen parts) and the folder README. Never edit `entries/index.ts` by
hand and never append to `registry-part-05.ts`.
- An invariant's explanation lives in `improvements/rationales.ts`, never inline: `verify:improvements` caps inline rationale bytes at 0, and a key that resolves no invariant is counted as a stale explanation.
- **One entry per outcome, not per step.** A slice of a refactor that is already logged (same
  `category`, overlapping `files`, target still `active`) is folded into that newest entry's `files`
  and `invariants` and named in its `summary` rather than taking a new id; a day of small fixes is one
  session entry. Every entry also belongs to a topic — the ten threads in
  `src/domain/improvements/topics.ts` — and the newest active entry of that topic is the fold-in
  target even when the earlier work sits in another `category`, so set `topic` when the category
  default would hide where the work belongs. `verify:improvements` prints same-series and same-topic
  fold-in candidates for the current day as advice and never fails on them — fix it in the entry you
  are about to write, not in the ledger. `src/domain/improvements/README.md` holds the canonical
  statement of the fold-in rule; this bullet is the summary.
- **Ids:** take the next free number above the last part id, from the remote rather than the local
  tree. `npm run verify:entries` (inside `npm run verify` and CI) refuses a duplicate or an
  out-of-order id; `npx tsx scripts/registry-entries.ts --fix-ids` renumbers the module and renames it,
  and moves the entry's prose module and every `INVARIANT_RATIONALES` key with it, so a renumber cannot
  leave unexplained invariants or dead explanation keys behind. Two chats can still claim the same
  "next free" number within seconds of each other; the claim that reaches `main` first keeps the id,
  and the other takes the next number.
- **Recorded budgets are a hard ceiling, never auto-raised by a script.** `verify:improvements`
  measures and compares; it does not write `src/domain/improvements/budget.json`. A measured artifact
  over its recorded value fails the gate, and the fix is to shrink the artifact (entry prose belongs
  in `improvements/prose/`, rationale prose in `improvements/rationales.ts`) or to edit the recorded
  ceiling by hand in the commit that owns the change — never to re-record it from the run.
- **Grouped inventory families are gated, not softened.** `EXTRACTION_INVENTORY.md` lists one
  entry/prose pair per improvement as a single group bullet, and `verify:inventory` checks that
  bullet's declared count against the files the walk finds, so a missing or added module is red
  until the generator rewrites the number. The inventory-coverage test counts a grouped family as
  covered by that bullet for the same reason; the expectation was not weakened, it moved.

## Entry shape, claim order and gate rules

Moved out of `AGENTS.md` section 6 on 2026-12-02 for the same budget reason; the rules are unchanged.

- **Improvements:** `decidedOn` opts the entry into the contract shape; `status` defaults to
  `active`; `rejected` and `supersededBy` apply where relevant; the render writes the entry's `Id:` line so the id stays grep-able under a dated heading. Ids need not be
  dense — a concurrent claim takes the next number. Reserve before writing:
  `npm run improvements:id -- claim` writes `src/domain/improvements/claims/IMP-NNN.json`; push
  that file to `main` first so the id is taken before the entry exists.
- **Prompts:** opt in with all three of `decidedOn`, `version` and `commitShaOrTag`. `supersedes`
  is optional — omit it for a first kept version, which has nothing to replace — but
  `status: superseded` requires `supersededBy`.
- **Gates:** `verify:improvements` and `verify:prompts` each check registry invariants, the ledger
  header/entry contract and freshness against a fresh render, and both run in `npm run verify` and
  in every gating workflow (`ci`, `deploy-pages`, `release`, `build-android-apk`). Both also reject
  a half-opted-in entry (some ledger fields without the full opt-in), a `superseded` entry with no
  `supersededBy`, and any entry outside the pinned legacy ID lists (`LEGACY_IMPROVEMENT_ENTRY_IDS`,
  `LEGACY_PROMPT_ENTRY_IDS`) that omits the ledger fields, a `decidedOn` that is not a real
  `YYYY-MM-DD` calendar date, and a `supersededBy` that names no registry entry — so a new entry
  cannot be logged in the old shape.
