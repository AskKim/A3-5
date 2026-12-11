#!/bin/sh
# PART 1 — FOR HUMANS: After a merge, rebuilds the generated files from the merged registries, so the
# ledgers are never left half-merged. When it cannot rebuild them it says so in a loud block and exits
# non-zero — it never lets a merge look finished with a stale ledger in the tree.
# PART 2 — FOR AI / DEVELOPERS: Runs from the `post-merge` / `post-rewrite` hooks, and from
# `pre-commit` with `--stage`; `npm run verify` fails if the render it performs did not happen.
# The `pre-commit` call is what covers a merge committed by hand after resolving conflicts, which
# never fires `post-merge`.
# Rebuild the rendered files from the merged registry, after a merge or a rebase.
#
# `.gitattributes` keeps the local copy of MODULES.md so the merge never stops on a render. That is only safe because this script re-renders them from the
# merged sources straight afterwards; `npm run verify` fails if it did not run. Commit the result
# (amend the rebased commit) before pushing.
# No path through here may exit 0 with the renders stale. Git ignores a `post-merge` hook's exit
# status, so there the message is the alarm; `--stage` runs inside `pre-commit`, where a non-zero exit
# aborts the commit that would have carried the stale render. Every step's exit status is checked
# rather than discarded, which is how a merge kept the pre-merge ledger while printing success.
set -u

cd "$(git rev-parse --show-toplevel)" || exit 0

# The last step reloads the binding rules: a merge that changes AGENTS.md, GEMINI.md or
# prompts/master_system_prompt.md leaves every session's rules receipt stale, and `verify:agent-config`
# then fails on work that did nothing wrong (2026-12-10, a landing merge). Reloading here makes the
# receipt match the merged tree, so the gate only fails a session that really skipped the load.
RENDERED="MODULES.md, EXTRACTION_INVENTORY.md, KNOWLEDGE_BASE.md, docs/agent/REMAINING_WORK.md, the generated agent primers, the rules receipt"
AGENT_PRIMERS="GEMINI.md FREEBUFF.md CLAUDE.md .github/copilot-instructions.md .cursor/rules/project.mdc .windsurfrules .clinerules .roorules .roo/rules/project.md docs/agent/AGENT_READING_MAP.md docs/agent/PLATFORM_RULES_FINDINGS.md"

stale() {
  {
    echo ""
    echo "[merge] !!! STALE RENDERS — the merge is complete, but these files were not rebuilt:"
    echo "[merge] !!!   $RENDERED"
    echo "[merge] !!! $1"
    echo "[merge] !!! Do not commit, push or trust this tree until the render has run:"
    echo "[merge] !!!   npm ci"
    echo "[merge] !!!   npx tsx scripts/list-modules.ts --write"
    echo "[merge] !!!   npx tsx scripts/verify-inventory.ts --write"
    echo "[merge] !!!   npm run knowledge:write"
    echo "[merge] !!!   npm run plans:index -- --write"
    echo "[merge] !!!   npm run regen:agent-config"
    echo "[merge] !!!   npm run rules:load"
    echo "[merge] !!! then commit the result (amend a rebase, or stage it)."
    echo "[merge] !!! .githooks/pre-commit refuses a commit from this tree until it has."
    echo ""
  } >&2
  exit 1
}

if [ ! -d node_modules ]; then
  stale "node_modules is missing, so tsx cannot run the render tools."
fi

must() {
  name=$1
  shift
  if ! "$@" >/dev/null 2>&1; then
    stale "the step '$name' failed: $*"
  fi
}

must 'module list' npx tsx scripts/list-modules.ts --write
# `EXTRACTION_INVENTORY.md` carries rendered heading counts per layer, so another chat adding a
# module makes every one of them stale on the next merge; the count is rebuilt here beside the other
# renders instead of being patched after the fact.
must 'inventory counts' npx tsx scripts/verify-inventory.ts --write
# `KNOWLEDGE_BASE.md` is a render like the ledgers are: a gate compares it against the tree, so a
# merge that does not rebuild it lands the pre-merge copy. It was missing from this list, and on
# 2026-12-03 a sibling fix that added it was itself lost in a landing merge — which is the second
# reason it belongs here rather than in one chat's habits.
must 'knowledge base' npm run -s knowledge:write
# `docs/agent/REMAINING_WORK.md` is the same kind of render: its tables are built from `docs/plans/`
# and the claim files, so a landing that adds or deletes a plan rewrites it. `.gitattributes` keeps
# the local copy of that page during a merge, which is only safe because it is rebuilt here from the
# merged plan files; without this step the merge leaves a page listing plans that already landed
# (2026-12-11, several chats were quarantined on that conflict).
must 'remaining work' npm run -s plans:index -- --write
# The platform rule primers, the reading map's byte table and its skip-table ledger figures, and the
# survey page's primer sizes are renders of AGENTS.md, the core digest and docs/agent/platforms/:
# `.gitattributes` keeps the local copy on conflict, so they are rebuilt here — and every figure is
# measured from the files this script just rebuilt above, which is why a merge can no longer leave a
# page quoting a size the render moved.
must 'agent config' npm run -s regen:agent-config
# The merged rule files are now the ones on disk, so the session receipt is reloaded against them:
# without this, `verify:agent-config` reports every merge that touched a binding document as a
# skipped load until someone runs the command by hand.
must 'rules load' npm run -s rules:load
# A plan claim is a pair (claimed_by marker + claims/<plan>.json). Git can merge one side from each
# chat without a conflict, so the marker is rebuilt from the claim's heartbeat, never by hand.
must 'plan claims' npx tsx scripts/plan-claim.ts reconcile

echo "[merge] Regenerated MODULES.md from its source."
echo "[merge] Reconciled every claimed_by marker with its claim file."
echo "[merge] Re-loaded the binding rules and refreshed the session receipt."
if [ "${1:-}" = "--stage" ]; then
  # Inside `pre-commit`, so the fresh renders belong to the commit being created. Only paths that
  # exist are staged: one missing pathspec fails the whole `git add`, and that failure turns a merge
  # (or this hook's own fixture, which carries no plans and so no `REMAINING_WORK.md`) red for a file
  # the render simply did not write.
  rendered=""
  for file in MODULES.md EXTRACTION_INVENTORY.md KNOWLEDGE_BASE.md docs/agent/REMAINING_WORK.md $AGENT_PRIMERS; do
    if [ -e "$file" ]; then rendered="$rendered $file"; fi
  done
  # shellcheck disable=SC2086 # the list is built as one space-separated argument list above
  if ! git add -- $rendered; then
    stale "staging the fresh renders failed."
  fi
  echo "[merge] Staged them with this commit."
else
  echo "[merge] Commit them (amend the rebased commit) before pushing."
fi
