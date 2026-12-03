# Environment baseline — re-run 2026-12-03

**Scope:** `freebuff/9fe8fb721c8e98b5ce19dbfd` @ `0.1.0-alpha.3`, HEAD `1c5e16a8`.

## Measured

| Item | Value |
| --- | --- |
| git | 2.43.0 |
| node | v26.14.0 (`.nvmrc` 26, `engines.node` >=26) |
| npm | 11.21.3 |
| `tsc --noEmit` | exit 0 |
| `node_modules` | present (no fresh `npm ci` in this run) |
| `.env.example` | "No required environment variables." |
| Preflight | `preflight:lint` → `PREFLIGHT_LINT_OK`; `gen-preflight --check` → manifest valid (31 steps), generated files in sync |
| `/import/`, `/old/`, `/import` | 403 each, dev server on `0.0.0.0:3114`; `/` and `/export/` 200 |

Every row above was taken on v26.14.0, the major CI installs from `.nvmrc` — not on the runtime the
container happened to ship. A baseline measured on another major is not the runtime that ships.

The `/import/` isolation probe is a plain `curl` against the dev server: the three staging paths answer
403 and the served routes answer 200, so the check distinguishes and stands as evidence. Earlier passes
recorded it BLOCKED after reading the SPA fallback's 200 as "proved nothing"; the deny rules in
`vite.config.ts` answer before the fallback, so the 403 is the check, not an absence of one.

## Open

- **MED — the runner is not the CI image.** The container shipped Node v24.22.1 while `engines.node`
  asks for >=26, so 26.14.0 was unpacked to `/tmp/node26` for the rows above. The measurements are on
  the right major, but they were not taken in the image CI uses; re-take the baseline there when a
  26 image is available.
- **INFO —** `node_modules` is the tree an earlier `npm ci` produced; this run installed nothing.

## Files Changed

`prompts/preflight/uni/reports/ai-baseline.md`

SEVERITY: crit=0 high=0 med=1 low=0 info=1
