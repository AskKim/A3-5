# Security Check | 2026-12-24T20:31:24Z | freebuff | depth=diff | preflight-alpha4-sweep-2026-12-24@6344e6f86

## Verdict
PASS (flagged=0 unresolved=0) — no credential, advisory, workflow-permission, shipped-origin or import-trust regression in this sweep's change (the branch diff against `origin/main` is empty). Tree-level scans re-run on `6344e6f86` (engine 0.1.0-alpha.4, 71 files changed on main since the 16:51Z check point) are clean; the two items from the 2026-12-03 report (prompts prose bundle, bundled localhost tesseract string) are no longer present in the current build.

## Inventory

**Track — change surface.** `git diff --stat $(git merge-base HEAD origin/main)..HEAD -- src public index.html scripts package.json package-lock.json .github/workflows` is empty and `git log origin/main..HEAD` lists no commit: this run adds reports and state only. Every code track below is therefore checked at tree level and recorded `N/A (unchanged)` where the diff is the subject.

**Track — secrets and credentials.** Tracked-tree scan for `-----BEGIN … PRIVATE KEY-----`, `AKIA…`, `ghp_…`, `github_pat_`, `sk_live_`, `xox[baprs]-`, `AIza…` and JWT-shaped `eyJ…eyJ` (excluding docs, preflight prompts/reports and vendored OCR payload) → one hit only: `src/app/__tests__/googleCalendarOffline.test.ts:125,229`, a fake test `id_token` (`eyJhbGciOiJub25lIn0…`), not a credential. Tracked `.env*`: `.env.example` only; no `*.jks`, `*.keystore`, `*.pem`, `*.p12`, `*.pfx`, `*.key`, `keystore.properties`. OK.

**Track — dependency and supply chain.** `npm audit --audit-level=high` → 0 vulnerabilities (info 0, low 0, moderate 0, high 0, critical 0). `package-lock.json`: 591 package entries, 585 resolved entries, 0 `http://` or non-HTTPS resolved URLs, 0 `git+`/`file:`/`link:` specifiers, integrity present on all 585; install-script packages unchanged (`esbuild`, `fsevents`, `tesseract.js`). No manifest or lockfile change in the sweep branch diff. OK.

**Track — workflow and permission drift.** 49 workflow files under `.github/workflows/`: all declare a top-level `permissions:` block, none uses `write-all`, none has a `pull_request_target` or `workflow_run` trigger (one commented example in `repo-ops.yml:81`). No workflow changed in this sweep diff. Pre-existing (not in this diff) third-party tag pins: `oven-sh/setup-bun@v2` in `deploy-pages.yml` (recorded in `docs/security-baseline` prose) and `gradle/actions/setup-gradle@v6` in `release.yml` / `reusable-release.yml`; `actions/*` uses use major tags as policy allows. OK for diff depth.

**Track — shipped web surface.** Built `dist/` (8,136,746 bytes) has no source maps and no `.env` files. Headless browser runs on three capability paths made zero off-origin requests. CSP is injected at build by `scripts/vite-plugin-csp.ts` and appears in `dist/index.html` as `default-src 'self'; script-src 'self' 'sha256-…' 'sha256-…' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' https://geocoding-api.open-meteo.com https://api.open-meteo.com https://www.googleapis.com https://oauth2.googleapis.com https://graph.microsoft.com https://login.microsoftonline.com https://api.github.com; worker-src 'self' blob:; frame-src 'self' blob:; media-src 'self' blob: data:; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'`. URLs found in built JS/HTML/JSON/CSS are documented links/endpoints (`askkim.github.io`, Google/Microsoft OAuth and calendar hosts, Open-Meteo weather, GitHub, licence and framework URLs) with no new origin in this sweep diff. `dist/assets/prompts-manifest.json` ships prompt titles/summaries only; no `prompts-prose-*.js` bundle and no `localhost:3000/dist/tesseract.min.js` string are present in this build. `dist/THIRD_PARTY_NOTICES.txt` is emitted. OK.

**Track — data, crypto and import trust.** Sweep diff empty: no new persistence, `crypto.subtle` call, importer/exporter, worker or message-listener change. `MainActivity.kt:459-473` (in `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/`) keeps the origin-locked `WebViewCompat.addWebMessageListener` and rejects `addJavascriptInterface`; `index.html` remains boot-entry locked and unchanged. OK.

## Unresolved

None.

## Files Changed

`prompts/preflight/uni/reports/security-check.md`; `prompts/preflight/uni/reports/_triage.md` (one line appended). No source, gate, config or workflow edit.

SEVERITY: crit=0 high=0 med=0 low=0 info=0
