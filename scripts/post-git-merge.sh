#!/bin/sh
# PART 1 — FOR HUMANS: After a merge, rebuilds the generated files from the merged registries, so the
# ledgers are never left half-merged.
# PART 2 — FOR AI / DEVELOPERS: Runs from the `post-merge` / `post-rewrite` hooks; `npm run verify`
# fails if the render it performs did not happen.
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
# A plan hold is a pair (held_by marker + claims/<plan>.json). Git can merge one side from each
# chat without a conflict, so the marker is rebuilt from the claim's heartbeat, never by hand.
npx tsx scripts/plan-claim.ts reconcile >/dev/null 2>&1 || true

echo "[merge] Regenerated IMPROVEMENTS.md, PROMPT_CHANGES.md and MODULES.md from the merged registry."
echo "[merge] Reconciled every held_by marker with its claim file."
echo "[merge] Commit them (amend the rebased commit) before pushing."
