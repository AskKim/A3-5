<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# AI Baseline | 2026-12-03T02:54:00Z | Buffy (Codebuff, Freebuff) | freebuff/02e04065791bceafa64f341c@bae76063

## Verdict

PASS — flagged=0 unresolved=0.

## Inventory

- **Runner identity:** `freebuff` (declared); local Git, Node and npm are all present, so this run can execute shell steps rather than deferring them.
- **Toolchain:** `git 2.43.0`, `node v26.14.0` (the repo's required major, from `$HOME/.local/node26`; the system `node` on PATH is v24.22.1 and is not the runtime that ships), `npm 11.19.1`. `node_modules/` was already present, so `npm ci` was not re-run — the installed tree is the one the lockfile produced, not a fresh install.
- **Gates:** `npm run -s preflight:lint` printed `PREFLIGHT_LINT_OK` (lowercase names, mate links, dual-audience blocks, JSON schemas, anchors, clean paths, report ownership, triage freshness, gate coverage). `npm run -s lint` (`tsc --noEmit`) exited 0 on this tree.
- **No backend, no secrets:** `.env.example` exists and still reads `# No required environment variables.`
- **`/import/` and `/old/` unreachable:** on the dev server (`vite`, port 5056) both paths return **403**, including `/import/readme.txt`; `/` returns 200. No `src/` file or `index.html` imports `import/` or `old/`. (On `vite preview` the same paths return the SPA fallback 200 — that is the static server's catch-all, not a directory listing, and it is the dev-server promise this row checks.)
- **Build probe:** `npm run build` exited 0 and produced a 9,568,319-byte `dist` with a 151-entry precache, used by the Phase B browser rows.

## Unresolved

None.

## Files Changed

- `prompts/preflight/uni/reports/ai-baseline.md` (this report only; the launcher writes `docs/handoff-state.json`)

SEVERITY: crit=0 high=0 med=0 low=0 info=0
