# AI Baseline — 2026-12-29 — freebuff — main @ 234b35186

## Verdict

Done — PASS. Local environment baseline recorded.

## Inventory

| Item | Value |
| --- | --- |
| Git | available; HEAD `234b35186`; branch `freebuff/30d65b9f221e5a8ae54266f8` tracking main work, state stamped for `main` |
| Node | v24.22.1 — WARN: unsupported major vs `.nvmrc` 22 / engines >=22; CI uses 22.x |
| npm | 11.19.1 |
| `npm ci` | exit 0 from committed lockfile |
| Submodule | `packages/engine` initialized at `5e0758a27` |
| Dev server | none started for this phase; no background servers left |
| Typecheck (`modularity-check`) | `npm run lint` exit 0 |
| Build | `npm run build` exit 0; 184 files, 7,033,200 B |

## Unresolved

| Finding | Why | Owner action |
| --- | --- | --- |
| Node 24.22.1 host | Cannot switch Node major in this sandbox; CI installs 22.x | Trust CI 22.x for the shipped gate |

## Files Changed

`prompts/preflight/uni/reports/ai-baseline.md`

SEVERITY: crit=0 high=0 med=0 low=0 info=1
