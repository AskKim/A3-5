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
# `.gitattributes` keeps the local copy of IMPROVEMENTS.md, PROMPT_CHANGES.md and MODULES.md so the
# merge never stops on a render. That is only safe because this script re-renders them from the
# merged sources straight afterwards; `npm run verify` fails if it did not run. Commit the result
# (amend the rebased commit) before pushing.
# No path through here may exit 0 with the renders stale. Git ignores a `post-merge` hook's exit
# status, so there the message is the alarm; `--stage` runs inside `pre-commit`, where a non-zero exit
# aborts the commit that would have carried the stale render. Every step's exit status is checked
# rather than discarded, which is how a merge kept the pre-merge ledger while printing success.
set -u

cd "$(git rev-parse --show-toplevel)" || exit 0

RENDERED="IMPROVEMENTS.md, PROMPT_CHANGES.md, MODULES.md, EXTRACTION_INVENTORY.md, KNOWLEDGE_BASE.md, docs/HUMAN_ACK.md, the generated agent carriers"
AGENT_CARRIERS="GEMINI.md FREEBUFF.md CLAUDE.md .github/copilot-instructions.md .cursor/rules/project.mdc .windsurfrules .clinerules .roorules .roo/rules/project.md docs/agent/AGENT_READING_MAP.md"

stale() {
  {
    echo ""
    echo "[merge] !!! STALE RENDERS — the merge is complete, but these files were not rebuilt:"
    echo "[merge] !!!   $RENDERED"
    echo "[merge] !!! $1"
    echo "[merge] !!! Do not commit, push or trust this tree until the render has run:"
    echo "[merge] !!!   npm ci && npm run regen:ledgers"
    echo "[merge] !!!   npx tsx scripts/list-modules.ts --write"
    echo "[merge] !!!   npx tsx scripts/verify-inventory.ts --write"
    echo "[merge] !!!   npm run knowledge:write"
    echo "[merge] !!!   node prompts/preflight/uni/scripts/human-ack.mjs --render"
    echo "[merge] !!!   npm run regen:agent-config"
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

must 'registry entries' npx tsx scripts/registry-entries.ts --write
must 'ledgers' npx tsx scripts/regen-ledgers.ts --write
must 'module list' npx tsx scripts/list-modules.ts --write
# `EXTRACTION_INVENTORY.md` carries rendered heading counts per layer. Another chat adding entries in
# `src/domain/improvements/` made every one of them stale on the next merge, so the count is rebuilt
# here beside the other renders instead of being patched after the fact.
must 'inventory counts' npx tsx scripts/verify-inventory.ts --write
# `KNOWLEDGE_BASE.md` and `docs/HUMAN_ACK.md` are renders like the ledgers are: a gate compares each
# against the tree, so a merge that does not rebuild them lands the pre-merge copy. Both were missing
# from this list, and on 2026-12-03 a sibling fix that added them was itself lost in a landing merge
# — which is the second reason they belong here rather than in one chat's habits.
must 'knowledge base' npm run -s knowledge:write
must 'owner-check doc' node prompts/preflight/uni/scripts/human-ack.mjs --render
# The platform rule carriers and the reading map's byte table are renders of AGENTS.md, the core digest
# and docs/agent/platforms/: `.gitattributes` keeps the local copy on conflict, so they are rebuilt here.
must 'agent config' npm run -s regen:agent-config
# A plan hold is a pair (held_by marker + claims/<plan>.json). Git can merge one side from each
# chat without a conflict, so the marker is rebuilt from the claim's heartbeat, never by hand.
must 'plan claims' npx tsx scripts/plan-claim.ts reconcile
# An id is reserved by a claim file and described by an entry that repeats its token, so a merge can
# keep one side of each. The landed entry wins; the claim is rewritten from it.
must 'improvement ids' npx tsx scripts/improvement-id.ts reconcile

echo "[merge] Regenerated IMPROVEMENTS.md, PROMPT_CHANGES.md and MODULES.md from the merged registry."
echo "[merge] Reconciled every held_by marker with its claim file, and every id claim with its entry."
if [ "${1:-}" = "--stage" ]; then
  # Inside `pre-commit`, so the fresh renders belong to the commit being created.
  if ! git add -- IMPROVEMENTS.md PROMPT_CHANGES.md MODULES.md EXTRACTION_INVENTORY.md KNOWLEDGE_BASE.md docs/HUMAN_ACK.md $AGENT_CARRIERS; then
    stale "staging the fresh renders failed."
  fi
  echo "[merge] Staged them with this commit."
else
  echo "[merge] Commit them (amend the rebased commit) before pushing."
fi
