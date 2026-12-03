# Environment baseline — re-run 2026-12-03

**Scope:** `freebuff/02e04065791bceafa64f341c` @ `0.1.0-alpha.3`.

## Measured

| Item | Value |
| --- | --- |
| git | 2.43.0 |
| node | v26.14.0 (`.nvmrc` 26, `engines.node` >=26) |
| npm | 11.21.3 |
| `tsc --noEmit` | exit 0 |
| `node_modules` | present (no fresh `npm ci` in this run) |
| `.env.example` | "No required environment variables." |
| Preflight | `preflight:lint` OK |

`/import/` and `/old/` isolation was not re-probed: the dev-server 403 check needs a running server and its SPA fallback answers 200, so it proved nothing last time. Recorded as BLOCKED rather than repeating a check that cannot distinguish.

## Files Changed

`prompts/preflight/uni/reports/ai-baseline.md`

SEVERITY: crit=0 high=0 med=0 low=0 info=0
