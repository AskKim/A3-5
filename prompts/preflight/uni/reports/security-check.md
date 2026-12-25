# Security Check | 2026-12-25T08:55:00Z | freebuff | depth=diff | scorecard-job4-sweep-2026-12-25@8565af041

## Verdict
PASS (flagged=0 unresolved=3) — no credential, advisory, workflow-permission, shipped-origin or import-trust regression on current main at `8565af041` (engine `0.1.0-alpha.5`). Tree-level scans re-run on `8565af041` are clean. Since the prior `10e732051` check, main changed 46 Phase-A scope files: `package.json` and `package-lock.json` now pin nine runtime dependencies to exact versions (same resolved versions; engine pin stays `0.1.0-alpha.5`), `backupSentences.ts` adds a storage-full restore refusal, and `webImageOptimizer.ts`/`useStartupHydration.ts`/UI files changed with no new origin, service worker, workflow, index or manifest. F1 and F7 are closed via the alpha.5 pin; F8 (LOW, owner decision on SHA pinning), F9 (INFO, documented native vault plaintext) and the 60 s time-boxed full-history secret scan remain open or blocked as recorded below.

## Inventory

- **Change surface:** HEAD is `8565af041`, the current `origin/main`; 46 Phase-A scope files changed since `10e732051` (including the dependency exact-pin edit in `package.json`/`package-lock.json`, `backupSentences.ts`, `webImageOptimizer.ts`, `crashLogger.ts`, `useStartupHydration.ts`, `onboarding.ts`, `useAnimalsCrud.ts`, `HubImportsPanel.tsx` and component/UI files). No workflow, `src/sw.ts`, `index.html`, manifest or `public/` change. Every code track below was re-run at tree level on `8565af041`.
- **Secrets and credentials:** tracked-tree regex scan for private-key headers, `AKIA…`, `ghp_…`, `github_pat_`, `sk_live_`, `xox[baprs]-`, `AIza…` and JWT-shaped `eyJ…eyJ` (excluding docs, preflight prompts/reports and vendored OCR payload) → one file only, two fake test `id_token` values at `src/app/__tests__/googleCalendarOffline.test.ts:125,229`; not credentials. Tracked `.env*`: `.env.example` only; no `*.jks`, `*.keystore`, `*.pem`, `*.p12`, `*.pfx`, `*.key` or `keystore.properties`. Full-history `git log -S` scan: BLOCKED (60 s time-box, not run here).
- **Dependency and supply chain:** `npm audit --audit-level=high` exit 0 → `found 0 vulnerabilities`. `package-lock.json`: 591 package entries, 585 resolved entries, 0 `http://` or non-HTTPS resolved URLs, 0 `git+`/`file:`/`link:` specifiers, integrity present on all 585 resolved entries. `package.json` pins `@askkim/offline-pwa-engine` `0.1.0-alpha.5`; submodule `packages/engine` at `c169fd134e9545969fc58eef957d659212bfaf93`. The diff since `10e732051` only removes `^` ranges from nine runtime dependencies; resolved versions are unchanged and no package was added or upgraded.
- **Workflow and permission drift:** 49 workflow files under `.github/workflows/`: all declare a top-level `permissions:` block, none uses `write-all`, and none has an active `pull_request_target` or `workflow_run` trigger (one commented example at `repo-ops.yml:81`; `deploy-pages.yml:170` only reads `workflow_runs` through the API). No workflow changed since `10e732051`. Prior release-depth note stays: `oven-sh/setup-bun@v2` and `gradle/actions/setup-gradle@v6` tag pins are F8, an owner policy decision.
- **Shipped web surface:** `dist/` was not rebuilt by this report step (the build step owns that). The existing build has 0 `*.map` and 0 `.env*` files and a CSP in `index.html` with the documented origins (`askkim.github.io`, Google/Microsoft OAuth and calendar hosts, Open-Meteo, GitHub, `www.gnu.org`, `schema.org`); no `https?://` origin was added in the 46-file diff — the only added URL-like string is a `https://myrabbitry.github.io` input placeholder. No service worker, cache or build-config change.
- **Data, crypto and import trust:** no new persistence, `crypto.subtle` call, storage adapter or importer/exporter trust change in the 46-file delta; `backupSentences.ts` only adds a storage-full restore sentence using the existing engine `isStorageFullError` check, and `webImageOptimizer.ts` removes code. Prior release-depth evidence carries: F1 (PDF Flate) and F7 (ZIP forged header) are closed by the alpha.5 engine pin; F2–F5 caps are in place; F6 PBKDF2 floor is 600,000; SVG is rejected before raster decode; OCR assets stay same-origin.

## Unresolved

| Item | Status | Owner / next step |
| --- | --- | --- |
| F8 third-party action tags | LOW open, owner decision | Pin `setup-bun`/`setup-gradle` to SHA if the no-SHA-pinning policy changes; currently matches `2026-12-09-no-action-sha-pinning`. Not a code fix. |
| F9 native vault plaintext | INFO tracked | Existing documented follow-up; no new regression. |
| Full-history secret scan | BLOCKED (60 s time-box) | Run gitleaks/trufflehog or a longer `git log -S`; partial counts only, not a clean verdict. |

## Files Changed

`prompts/preflight/uni/reports/security-check.md` only (report-only run; no source, gate, config or workflow edit). This run re-verified current main at `8565af041`.

SEVERITY: crit=0 high=0 med=0 low=1 info=1

---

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

---

# Security Check | 2026-12-25T05:13Z | freebuff | depth=release | freebuff/sec-scorecard@3ce5ea2dd29afdcd0ed8fbb9fe3fc6f351763f80

## Verdict
PASS (flagged=0 unresolved=2) — no credential, advisory, workflow-permission, shipped-origin or import-trust regression on current main. Tree-level scans re-run at release depth on `3ce5ea2dd` (engine `0.1.0-alpha.5`). F1 and F7 are closed via the alpha.5 pin; F2–F6 were fixed earlier. Two tracked items remain open but are not code-fixable here: F8 (LOW, owner decision on SHA pinning) and F9 (INFO, documented native vault plaintext). The full-history secret scan stays BLOCKED on a 60 s time-box.

## Inventory

**Track — change surface.** Release depth: every track below ran over the whole tree; no diff subject.

**Track — secrets and credentials.** Tracked-tree scan for private-key headers, `AKIA…`, `ghp_…`, `github_pat_`, `sk_live_`, `xox[baprs]-`, `AIza…` and JWT-shaped `eyJ…eyJ` (excluding docs, preflight prompts/reports and vendored OCR payload) → no hits. Tracked `.env*`: `.env.example` only; no `*.jks`, `*.keystore`, `*.pem`, `*.p12`, `*.pfx`, `*.key`, `keystore.properties`. `git log --all -S` for high-signal literals is BLOCKED on the 60 s time-box (partial counts only, not a clean verdict).

**Track — dependency and supply chain.** `npm audit --audit-level=high` → 0 vulnerabilities. `package-lock.json`: integrity present on all entries; no `http://`, `git+`, `file:` or `link:` specifiers. Engine pinned at `0.1.0-alpha.5`.

**Track — workflow and permission drift.** 49 workflow files under `.github/workflows/`: all declare a top-level `permissions:` block, none uses `write-all`, no active `pull_request_target` (one commented example in `repo-ops.yml:81`). No workflow changed in this run.

**Track — shipped web surface.** CSP injected at build by `scripts/vite-plugin-csp.ts`; no source maps or `.env` in `dist/`. No new origin. Prompts manifest ships titles/summaries only.

**Track — data, crypto and import trust.** F1 (PDF Flate) and F7 (ZIP forged header) are closed by the alpha.5 engine pin. F2–F5 caps in place; F6 PBKDF2 floor at 600,000. No new importer/exporter or storage adapter change in this run. SVG rejected before raster decode; OCR assets same-origin.

## Unresolved

| Item | Status | Owner / next step |
| --- | --- | --- |
| F8 third-party action tags | LOW open, owner decision | Pin `setup-bun`/`setup-gradle` to SHA if the no-SHA-pinning policy changes; currently matches `2026-12-09-no-action-sha-pinning`. Not a code fix. |
| F9 native vault plaintext | INFO tracked | Existing documented follow-up; no new regression. |
| Full-history secret scan | BLOCKED (60 s time-box) | Run gitleaks/trufflehog or a longer `git log -S`; partial counts only, not a clean verdict. |

## Files Changed

None (report-only run; no source, gate, config or workflow edit).

SEVERITY: crit=0 high=0 med=0 low=1 info=1
