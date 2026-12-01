<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Deep Security Audit — Site And Shipped Shell

Independent audit of the shipped app (not the prompt outputs), run 2026-12-01 on
`freebuff/907f08cbfe62a0b0e79181b0`. Two passes: pass 1 followed the app's own code paths
(secrets, sinks, origins, crypto, import, native shell, workflows, dependencies); pass 2 re-read
the same surface looking for what pass 1's framing hid (dependency runtime defaults, labels vs
behaviour, unsandboxed frames, governance tooling). GitHub reads used the repository token
(`actions` + `contents` read/write); security-tab endpoints need scopes this token lacks.

## CRIT

None proven. Nothing found gives an unauthenticated attacker code execution today.

## HIGH (7)

**H1 — OCR loads remote code and language data from jsDelivr; the app is not offline there.**
`src/storage/pedigreeOcrScanner.ts:209` and `src/storage/feedTagOcr.ts:90` call
`createWorker('eng', 1, { logger })` with no `workerPath` / `corePath` / `langPath`. In
`tesseract.js@7.0.0` those default to `https://cdn.jsdelivr.net/npm/tesseract.js@v7.0.0/dist/worker.min.js`,
`cdn.jsdelivr.net/npm/tesseract.js-core@…`, and `cdn.jsdelivr.net/npm/@tesseract.js-data/eng/4.0.0…`
(`node_modules/tesseract.js/src/worker/browser/defaultOptions.js:12`,
`src/worker-script/index.js:130`). Three consequences: the "100 % Offline" claim is false for
scanning; **third-party JavaScript executes in a same-origin Worker** with no SRI possible (the
worker is fetched as text and blob-loaded), so a CDN compromise runs attacker code beside the
herd database; and the panel is labelled "Tesseract.js Local OCR Worker"
(`src/components/PedigreeOcrScannerPanel.tsx:343`) while it is not local.
*Fix:* ship `worker.min.js`, the `tesseract-core-*.wasm.js` and `eng.traineddata.gz` under
`public/ocr/`, pass all three paths explicitly with `workerBlobURL: false`, then assert no
`jsdelivr` string survives in `dist/`.

**H2 — The print preview mounts generated HTML in an unsandboxed same-origin iframe.**
`src/components/PrintPreviewModal.tsx:2030-2033` renders `<iframe srcDoc={htmlContent}>` with no
`sandbox` attribute and then reads `contentDocument` (`:504`, `:671`), so the document has the
app's origin, its DOM and its storage. Scripts stay inert only because the 21 exporters escape
their fields (`escapeSafeHtml` appears in all 13 builders checked; `batchPrint.ts` alone escapes 40+
values). The print *stage* received a sanitiser (`printStagePresenters.ts:167`) while the larger
surface — the preview frame — received nothing. One future escaping miss is full local-data
exfiltration.
*Fix:* `sandbox="allow-same-origin"` (or `sandbox=""` and drop the `contentDocument` reads), and
add a test that a payload in an animal name cannot execute inside the frame.

**H3 — No CSP anywhere, which is why H1 was invisible.** `index.html` has no
`http-equiv="Content-Security-Policy"`; Pages cannot send headers. A meta policy would also have
turned H1 into a console error instead of silent success.
*Fix:* `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; worker-src 'self' blob:; connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com https://www.googleapis.com https://graph.microsoft.com https://oauth2.googleapis.com https://login.microsoftonline.com https://accounts.google.com">`
on a boot-locked file, so owner approval is required. `index.html`'s inline boot script and
`onload=` font swap need `'unsafe-inline'` (or hashes) — the reason to fix H1 first and tighten
`script-src` to `'self'`.

**H4 — Branch rules block deletion and force-push, nothing else.** Rulesets `Main`
(`~DEFAULT_BRANCH`) and `Release` (`refs/heads/release`) carry only `deletion` +
`non_fast_forward`, zero bypass actors. No PR, no review, no required status check, no linear
history, and no `v*` tag ruleset (the repository has no tags). A direct push to `main` lands
unreviewed and unbuilt; `Preflight CI` has been red on `main` (`7fdf439`, runs #382/#383) with
nothing stopping a merge.
*Fix:* add `pull_request` (≥1 approval, dismiss stale, resolve threads) and
`required_status_checks` (`CI`) to both branch rulesets; add a `v*` tag ruleset before the first tag.

**H5 — Release artefact can be debug-signed and is named "unsigned".**
`android-wrapper/app/build.gradle.kts:112-145` falls back to `signingConfigs.getByName("debug")`
when `ANDROID_*` secrets are absent, while `.github/workflows/release.yml:262` names the output
`…-release-unsigned.apk`. The name states the one thing that is not true, so a store upload or
sideload cannot be told apart from a debug-certified build.
*Fix:* fail the release job when `steps.keystore.outputs.signed != 'true'`, and name the artefact
`…-release-DEBUG-SIGNED.apk` if the fallback is ever kept.

**H6 — Dependency advisory response is off by default.** Dependabot alerts are disabled at the
repository (`GET /dependabot/alerts` → 403 `"Dependabot alerts are disabled for this repository."`),
`.github/dependabot.yml` does not exist, `.npmrc` sets `audit=false`, and
`.github/workflows/security-audit.yml:61` ends `npm audit --audit-level=high || echo "::warning::"`,
so no advisory can fail a build. Today's tree is clean (`npm audit` → 0), which is luck plus a
lockfile, not a control.

**H7 — Two gating workflows inherit the repository token default.** `ci.yml` and `preflight.yml`
declare no `permissions:` block, and `ci.yml` runs on `pull_request` (forks included). If the
repository default is write, a fork PR runs with a write token; the default cannot be read with
this token (`/actions/permissions` → 403).
*Fix:* add `permissions: contents: read` to both, and confirm the repository default is read-only.

## MED (9)

**M1 — Weather sends place names and coordinates to a third party.**
`src/storage/weatherForecast.ts:144` (`geocoding-api.open-meteo.com`) and `:236`
(`api.open-meteo.com`) receive the typed location and `lat`/`lon` (4 dp ≈ 11 m). Opt-in and
offline-safe per the module header, but it is a real off-origin request that the prompt reports
did not inventory.

**M2 — Hand-rolled print sanitiser.** `printStagePresenters.ts:167` strips tags and attributes with
five regexes; `<style>` content, `https:` beacons (`<img src=https://…>`), and CSS `url()` pass
through. Acceptable only while every input is app-generated; it is not a general HTML sanitiser.

**M3 — Share-target POST has no body cap.** `src/sw.ts` `parkSharedFiles` calls
`request.formData()` before any size check and stores up to three files of unbounded size in the
Cache API. A large shared file (or a same-origin POST to the app root) fills storage quota; the
import path's own 150 MB / 400 MB limits are never consulted at this hop.

**M4 — `preflight.yml:66` interpolates a dispatch input into shell source**
(`version="${{ github.event.inputs.version }}"`), then re-publishes it as a step output. Owner-only
trigger, so not remote; `:74` shows the correct `env:` form.

**M5 — Native backup vault stores plaintext snapshots.** `NativeBackupVault.kt` writes the
snapshot bytes into `filesDir/pedigree-vault/` with SHA-256 dedupe and 5-slot rotation but no
encryption, so a plaintext export leaves a second plaintext copy of the herd database on disk
outside WebView storage. `allowBackup=false` stops cloud backup; it does not stop a rooted or
forensically imaged device.

**M6 — Admin tooling can publish unreviewed content.** `unzip.yml` (`workflow_dispatch`,
`contents: write`) extracts any repo-root `*.zip` and runs `git add .` + `git push` to the default
branch; `reusable-repo-transfer.yml` builds an authenticated remote as
`https://x-access-token:$TOKEN@…` and force-pushes it. Both are owner-triggered and dry-run-gated
(mirror-push defaults to dry-run), but they are write paths with no review step, and a `git` error
can echo that URL.

**M7 — Private vulnerability reporting is disabled** (`GET /private-vulnerability-reporting` →
`enabled=false`) and no `SECURITY.md` exists, so a researcher has no intake at all.

**M8 — README privacy claim is broader than the code.** "100 % Offline & Private"
(`README.md:35`) against H1 (CDN OCR), M1 (weather) and Google Fonts. The store/privacy copy needs
the same correction as the code, or the code needs fixing first.

**M9 — `Preflight CI` is red on `main` and nothing requires it.** Runs #382/#383 on `7fdf439` fail
`Validate preflight JSON, anchors & integrity` (`npm run preflight:lint`), which rejects the
uppercase `prompts/preflight/uni/scripts/README.md`. `CI`, `Repo Guardrails` and `Build Android APK`
pass on the same commit. Paired with H4 (no required status check), a red gate reaches `main` and
stays there.

## LOW (4)

- **L1** `.gitignore` has no `*.pem`, `*.p12`, `*.pfx`, `*.key` or `keystore.properties` rule; it
  does cover `.env*`, `*.jks`, `*.keystore`.
- **L2** `oven-sh/setup-bun@v2` is tag-pinned on the Pages publish path (first-party floor is tags,
  third-party is SHA; this is the only third-party action).
- **L3** Google Fonts is still the only *unconditional* third-party origin
  (`index.html:100-110`), cached a year by the service worker (`src/sw.ts`).
- **L4** `index.html`'s inline boot guard and `onload=` font swap constrain any future CSP to
  `'unsafe-inline'` or hashes.

## Verified clean

No tracked secret material (only `.env.example`; `.env.local` is untracked and ignored), 793-commit
history scan clean, `npm audit` 0, no `pull_request_target`/`workflow_run` live trigger, all
`uses:` pinned at or above the first-party floor, no floating `@main`, ZIP/SQLite/PDF/CSV import
bounds present (`safeUnzipArchive`, `MAX_*` set, PDF 40 MB / 6 pages / 8 MB per stream), prototype
keys refused, CSV formula escaping, AES-256-GCM + PBKDF2 (210k default in `encryptedExport.ts`,
100k generic) with fresh 16-byte salt / 12-byte IV per envelope, OAuth tokens memory-only
(`cloudAppFolderSync.ts`), Android manifest hardened (`allowBackup=false`, `usesCleartextTraffic=false`,
`dataExtractionRules`, scoped non-exported `FileProvider`), origin-locked `WebMessageListener`
instead of `addJavascriptInterface`, print WebView with JS off and navigation blocked, asset
handler rejecting `..`/`.`/backslash/null segments, `nosniff` on every asset response, release
keystore decoded from secrets and deleted `if: always()`. `apple-wrapper/`, `ios-wrapper/` and
`desktop-wrapper/` hold contracts and READMEs only — no code ships from them, so their controls are
unverified rather than failing. The published `dist/prompts-manifest.json` (293 KB) carries the 34
prompt files, whose text is already in the public repository, and correctly excludes `reports/`.

## Could not check

- Dependabot alert contents, code-scanning and secret-scanning alert state — token lacks
  `vulnerability_alerts`, `security_events`, `secret_scanning_alerts` reads (403).
- Repository Actions default permission, branch-protection API, environments — `administration`
  read missing (403). Rulesets were readable and are reported above.
- `dist/` and APK byte-level inspection — no build in this pass; `verify:hidden-omission` not run.
- Android signing fingerprint — no JDK 17 / Android SDK.
