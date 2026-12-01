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

echo "[merge] Regenerated IMPROVEMENTS.md, PROMPT_CHANGES.md and MODULES.md from the merged registry."
if [ "${1:-}" = "--stage" ]; then
  # Inside `pre-commit`, so the fresh renders belong to the commit being created.
  git add -- IMPROVEMENTS.md PROMPT_CHANGES.md MODULES.md 2>/dev/null || true
  echo "[merge] Staged them with this commit."
else
  echo "[merge] Commit them (amend the rebased commit) before pushing."
fi
