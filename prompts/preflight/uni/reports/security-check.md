# Security Check | 2026-12-03T13:20:00Z | freebuff | depth=diff | freebuff/c6d4b256055330dd8245c665@114da462

## Verdict
FLAG (flagged=2 unresolved=2) — no credential, advisory or workflow regression in the change; two shipped-surface items stay open.

## Inventory

**Track — change surface.** `git diff --stat $(git merge-base HEAD FETCH_HEAD)..HEAD` is doc/report only
(this sweep's own reports): no dependency manifest, workflow, service worker, `index.html`, storage
adapter or importer changed. Every code track below is therefore checked at tree level and reported
`N/A (unchanged)` where the diff is the subject.

**Track — secrets and credentials.** Tree-wide high-signal scan (`BEGIN … PRIVATE KEY`, `AKIA…`,
`ghp_…`, `github_pat_`, `sk_live_`, `xox[baprs]-`, `AIza…`) → only matches are the security prompt and
report prose themselves. No tracked `.env*` beyond `.env.example`, no `*.jks`/`*.keystore`/`*.pem`/
`*.p12`/`*.pfx`/`*.key`. OK.

**Track — dependency and supply chain.** `npm audit --audit-level=high` → **0 vulnerabilities** (all
severities). Lockfile resolved URLs are `https://registry.npmjs.org`, integrity present, no `git+`/
`file:`/`link:` shipped specifier, no `.npmrc` change. GitHub Dependabot open alerts: **0** (was 3 at
the 2026-12-01 baseline). OK.

**Track — workflow and permission drift.** All 34 workflows under `.github/workflows/` declare a
`permissions:` block; no `write-all`; no new `pull_request_target` or `workflow_run` trigger; no new
unpinned `uses:`. OK (the ruleset half is an owner-side setting, tracked by `security-setup`).

**Track — shipped web surface.** Built origins: `askkim.github.io`, `schema.org` (JSON-LD),
`googleapis.com` / `oauth2.googleapis.com` (calendar OAuth), `graph.microsoft.com` /
`login.microsoftonline.com` (OneDrive), `api.open-meteo.com` / `geocoding-api.open-meteo.com`
(weather) — all documented integrations, no font, analytics or third-party script origin. CSP meta
unchanged. `dist/` carries no source maps and no `.env`. Sharing caps unchanged (150 MB per file,
300 MB total, `MAX_JSON_BACKUP_BYTES`).

**Track — data, crypto and import trust.** No new persistence, `crypto.subtle` call or importer in the
diff; `verify:merge-integrity` and the import suites are green inside `verify:gates`.

## Unresolved

| Item | Severity | Why it is open | Owner action |
| --- | --- | --- | --- |
| `prompts/preflight/` text (including the state and manifest JSON schemas, 81 references) ships inside `dist/assets/prompts-prose-*.js` | MED | The step's own "must not leak" rule and `docs/THREAT_MODEL.md` disagree with what the build actually publishes | Declare the prose bundle shipped in the threat model, or narrow the rule to secrets only |
| `http://localhost:3000/dist/tesseract.min.js` appears in a bundled dependency script string | LOW | Build-time string from a dependency's embedded `package.json` scripts, not a runtime origin the app fetches | Confirm at each dependency bump; no code change |

## Files Changed
`prompts/preflight/uni/reports/security-check.md`

SEVERITY: crit=0 high=0 med=1 low=1 info=0
