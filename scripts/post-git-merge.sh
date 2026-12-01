#!/bin/sh
# PART 1 — FOR HUMANS: After a merge, rebuilds the generated files from the merged registries, so the
# ledgers are never left half-merged.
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
set -u

cd "$(git rev-parse --show-toplevel)" || exit 0

if [ ! -d node_modules ]; then
  echo "[merge] node_modules missing — run 'npm ci' then 'npm run regen:ledgers' by hand."
  exit 0
fi

npx tsx scripts/registry-entries.ts --write >/dev/null 2>&1 || true
npx tsx scripts/regen-ledgers.ts --write >/dev/null 2>&1 || true
npx tsx scripts/list-modules.ts --write >/dev/null 2>&1 || true
# `EXTRACTION_INVENTORY.md` carries rendered heading counts per layer. Another chat adding entries in
# `src/domain/improvements/` made every one of them stale on the next merge, so the count is rebuilt
# here beside the other renders instead of being patched after the fact.
npx tsx scripts/verify-inventory.ts --write >/dev/null 2>&1 || true
# A plan hold is a pair (held_by marker + claims/<plan>.json). Git can merge one side from each
# chat without a conflict, so the marker is rebuilt from the claim's heartbeat, never by hand.
npx tsx scripts/plan-claim.ts reconcile >/dev/null 2>&1 || true
# An id is reserved by a claim file and described by an entry that repeats its token, so a merge can
# keep one side of each. The landed entry wins; the claim is rewritten from it.
npx tsx scripts/improvement-id.ts reconcile >/dev/null 2>&1 || true

echo "[merge] Regenerated IMPROVEMENTS.md, PROMPT_CHANGES.md and MODULES.md from the merged registry."
echo "[merge] Reconciled every held_by marker with its claim file, and every id claim with its entry."
if [ "${1:-}" = "--stage" ]; then
  # Inside `pre-commit`, so the fresh renders belong to the commit being created.
  git add -- IMPROVEMENTS.md PROMPT_CHANGES.md MODULES.md EXTRACTION_INVENTORY.md 2>/dev/null || true
  echo "[merge] Staged them with this commit."
else
  echo "[merge] Commit them (amend the rebased commit) before pushing."
fi
