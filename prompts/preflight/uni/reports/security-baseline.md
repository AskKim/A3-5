<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Security Configuration Baseline | 2026-12-02 | freebuff

**Sweep re-verification** on `freebuff/c6d4b256055330dd8245c665 @ b935c9c0`, over the full tree and
the built `dist/`. The one-time decisions are recorded in the runs below; this run re-checked every
track a shell can check and names the ones it could not.

## Verdict

FLAG (flagged=7, unresolved=7) — the code-side baseline holds on this tree (no tracked credential,
no secret in history, every workflow declares least privilege, the CSP ships, OCR and the preview
frame are same-origin); the open items are repository settings, one policy decision and two write
paths that a commit cannot or should not make from here. **None of the GitHub settings could be
re-measured in this sandbox**, so those rows are carried at their last measured severity, not
re-derived. FLAG is not a pass.

## Inventory

- **Track 1 tracked files — OK.** Tracked paths matching the credential patterns: `.env.example` and
  `.npmrc` only. `.env.local` exists on disk, is untracked (`git ls-files` → 0) and matched by
  `.gitignore:7` `.env*`. No `.jks`, `.keystore`, `.pem`, `.p12`, `.pfx`, `.key`,
  `keystore.properties`, `google-services.json` or `id_rsa*` is tracked.
- **Track 1 history — OK (weaker substitute).** `git log --all -S` for a private-key header and for
  `ghp_`: one hit each, both `fff70a1e` — the commit that added these security prompts, whose regexes
  contain those literals; no credential value. `gitleaks` / `trufflehog` are not installed.
- **Track 1 ignore audit — FINDING (LOW).** `.gitignore` covers `.env*`, `*.jks`, `*.keystore` but not
  `*.pem`, `*.p12`, `*.pfx`, `*.key` or `keystore.properties`.
- **Track 2 repository settings — BLOCKED (no GitHub client or token in this sandbox: `gh` is not
  installed).** Carried from the last API-verified run, not re-measured: rulesets `Main` and `Release`
  carry only `deletion` + `non_fast_forward` and require no status checks (HIGH); `AskKim/Pedigree`
  holds 3 Dependabot advisories — `cross-spawn` and two `minimatch` (HIGH); private vulnerability
  reporting is off on A3-5 (HIGH); there is no `v*` tag rule (MED).
- **Track 3 workflows — OK except two write paths.** All 37 files declare a top-level `permissions:`;
  every `${{ inputs.* }}` travels through `env:` (8 references, none interpolated into shell source).
- **Track 3 pinning — FINDING (LOW).** Third-party actions are `gradle/actions/setup-gradle@v6` and
  `oven-sh/setup-bun@v2`: major tags, not full commit SHAs.
- **Track 3 write paths — FINDING (MED, unchanged).** `unzip.yml` runs `git add .` and pushes to the
  default branch; `reusable-repo-transfer.yml` interpolates a token into a remote URL and force-pushes
  behind a dry-run default.
- **Track 4 shipped origin — OK.** `dist/index.html` carries the meta CSP (script hashes,
  `connect-src` = the documented allowlist, `object-src 'none'`, `base-uri 'self'`, `frame-src 'self'
  blob:`). `dist/` hosts: the app origin, `github.com`, `schema.org`, Google OAuth/Drive,
  Microsoft login/Graph, Open-Meteo, and `cdn.jsdelivr.net` only as tesseract's unreachable defaults.
  **0 `.map` files ship.**
- **Track 4 sinks and frames — OK.** The one `srcDoc` frame is `sandbox="allow-same-origin"` +
  `referrerPolicy="no-referrer"` (`PrintPreviewModal.tsx:2020-2030`), pinned by a render test; the
  `blob:` PDF frame's missing sandbox is the measured Chrome exception, not a finding.
- **Track 5 native — OK / BLOCKED.** Manifest: `allowBackup="false"`, `dataExtractionRules` present,
  `usesCleartextTraffic="false"`, only the launcher activity exported. The debug signing fallback is
  named `…-release-debug-signed.apk`, so the artefact name matches what signed it. Dependency
  blocklist clear (`build.gradle.kts:172`); `verify:android` PASS (20 checks). APK certificate
  fingerprint **BLOCKED (JDK 17 + Android SDK)**.
- **Track 6 data and crypto — OK (unchanged).** AES-256-GCM + PBKDF2, per-envelope salt/IV, zero
  telemetry, OAuth tokens memory-only. OCR runs from `public/ocr/` with `workerBlobURL: false` and
  `workerPath`/`corePath`/`langPath` overridden in `src/storage/ocrEngineAssets.ts`.
- **Track 7 governance — OK.** `SECURITY.md` (supported versions, private-reporting route, 7-day /
  30-day expectations), `docs/THREAT_MODEL.md`, `.github/dependabot.yml`, `docs/HUMAN_ACK.md`.
- **Supply chain** — `npm audit --audit-level=high` → **0 vulnerabilities**; lockfile committed.

## Unresolved

| Item | Why this run cannot close it | Owner action |
| --- | --- | --- |
| Rulesets `Main` / `Release` require no status checks | repository setting; no GitHub token here | Settings → Rules → add the `CI` check as required on both rulesets (HIGH) |
| `AskKim/Pedigree` Dependabot: `cross-spawn`, 2 × `minimatch` | other repository; needs the API | Security → Dependabot on Pedigree, merge the updates (HIGH) |
| Private vulnerability reporting off on A3-5 | repository setting | Settings → Code security → enable private vulnerability reporting (HIGH) |
| No `v*` tag rule | repository setting | Settings → Rules → new tag ruleset covering `v*` (MED) |
| `unzip.yml` and `reusable-repo-transfer.yml` write paths | owner-only workflows; this sweep reports, it does not refactor | review both before the next use (MED) |
| `.gitignore` lacks `*.pem`, `*.p12`, `*.pfx`, `*.key`, `keystore.properties` | a commit would fix it, but this sweep is report-only | add the five patterns (LOW) |
| APK signing certificate fingerprint | no JDK 17 + Android SDK in this sandbox | record it from a signed build (INFO until then) |

## Files Changed

None — report-only sweep.

SEVERITY: crit=0 high=3 med=2 low=1 info=1

---

## Earlier runs

**Run 2** — `[FIRST_TIME]`, Phase B, `security-setup.md` after the 2026-12-01 prompt revision.
Run 1 was source-only; this run adds the built-output pass, the dependency-default pass, the frame
check and the label check that the revision introduced, and replaces the `HUMAN-ONLY` settings rows
that a repository token can actually read. Report mode: no repository file was created for
`SECURITY.md`, and no boot-locked file was edited.

## Track 1 — Credential And Secret Surface

- **Tracked-file inventory — OK.** Only `.env.example`; `.env.local` exists on disk but is untracked
  and matched by `.env*`. No `.jks`, `.keystore`, `.pem`, `.p12`, `.pfx`, `.key`, `keystore.properties`,
  `google-services.json`, `id_rsa*`.
- **Ignore audit — FINDING (LOW).** `.gitignore` covers `.env*`, `*.jks`, `*.keystore`, `*.apk`,
  `*.aab`, but not `*.pem`, `*.p12`, `*.pfx`, `*.key` or `keystore.properties`.
- **History scan — OK.** `git log --all -S` over 793 commits for private-key headers, `AKIA`, `ghp_`,
  `github_pat_`, `sk_live_`, `xox[baprs]-`, `AIza`, `password=`, `api[_-]?key`: the only hit is the
  scanner's own regex in `reusable-security-data.yml:104`. `gitleaks`/`trufflehog` not installed (regex
  pass is the weaker substitute).
- **Secret use — OK.** `secrets.*` references are confined to `release.yml` (keystore, keys) and
  `deploy-pages.yml`/`guardrails.yml` (`GITHUB_TOKEN`); none is echoed, none reaches an artifact, none is
  exposed to a fork PR. The keystore file is deleted `if: always()` (`release.yml:242-244`).
- **Rotation route — ABSENT.** No written rotate-a-leaked-credential procedure; see Track 7.

## Track 2 — Repository Settings A Commit Cannot Create

Read with the repository token (`metadata: read`): rulesets, tags, releases, private-reporting flag.
Still 403 for this token, with the missing permission named by GitHub itself: `administration` read
(branch-protection API, Actions defaults, `vulnerability-alerts`), `vulnerability_alerts` read,
`security_events` read, `secret_scanning_alerts` read.

- **`main` / `release` — FINDING (HIGH).** Rulesets `Main` (`~DEFAULT_BRANCH`) and `Release`
  (`refs/heads/release`), both active, zero bypass actors, each carrying only `deletion` +
  `non_fast_forward`. No PR rule, no review, no status check, no linear history. A direct push to
  `main` lands unreviewed and unbuilt.
- **Tag protection — ABSENT.** No tag ruleset; `GET /tags` → `[]` on both `AskKim/A3-5` and
  `AskKim/Pedigree`, so nothing is protected yet.
- **Secret scanning + push protection — BLOCKED (`secret_scanning_alerts` read).** Settings → Code
  security.
- **Private vulnerability reporting — FINDING (MED).** `enabled=false`, and Track 7 found no address
  either: a researcher has no intake.
- **Dependabot — FINDING (HIGH).** Alerts disabled at the repository
  (`GET /dependabot/alerts` → 403 `"Dependabot alerts are disabled for this repository."`) and no
  `.github/dependabot.yml`, so no ecosystem (`npm` at `/`, `gradle` at `/android-wrapper`,
  `github-actions` at `/`) is configured. Today's tree is clean (`npm audit` → 0), which is a lockfile,
  not a control.
- **Actions policy — BLOCKED (`administration` read).** `/actions/permissions` and
  `/actions/permissions/workflow` → 403; default token permission and action allow-list unreadable.
- **Environments — BLOCKED (`administration` read).** Signing/publishing secrets are repository-scoped
  as far as the workflow files show; whether a `release` environment gates them is not readable here.
- **Hosting source — noted.** Pages serves from `release` via `deploy-pages.yml`
  (`workflow_dispatch` only, Bun); no hosting change in this run.

## Track 3 — Workflow And CI Hardening Baseline

- **Token scope — FINDING (HIGH).** `ci.yml` and `preflight.yml` declare no `permissions:` block and
  `ci.yml` runs on `pull_request`, forks included. Every other workflow declares one; none uses
  `write-all`.
- **Trigger trust boundary — OK.** No live `pull_request_target` or `workflow_run`; the only
  `pull_request_target` text is a commented block at `repo-ops.yml:91`.
- **Pinning — FINDING (LOW).** No floating `@main`/`@latest`; `actions/*` at major tags (the stated
  floor); the only third-party action, `oven-sh/setup-bun@v2` on the publish path, is tag-pinned.
- **Script injection — FINDING (MED).** `preflight.yml:66` puts `${{ github.event.inputs.version }}`
  into shell source; `:74` shows the correct `env:` form. Owner-only trigger, so not remote.
- **Write paths — FINDING (MED).** `unzip.yml` (`workflow_dispatch`, `contents: write`) extracts any
  repo-root `*.zip` and runs `git add .` + `git push` to the default branch with no review.
  `reusable-repo-transfer.yml` assembles `https://x-access-token:$TOKEN@…` and force-pushes it
  (dry-run default true); a failing `git` can echo that URL.
- **Cache/artifact trust — OK.** No artifact crosses a fork boundary; no workflow uploads `.env` or a
  keystore.
- **Concurrency — OK.** Every push/PR workflow declares `concurrency` with `cancel-in-progress`.
- **CI state — FINDING (MED).** `Preflight CI` is red on `main` at `7fdf439` (runs #382/#383) failing
  `Validate preflight JSON, anchors & integrity` → `npm run preflight:lint`, which rejects the
  uppercase `prompts/preflight/uni/scripts/README.md`. `CI`, `Repo Guardrails` and `Build Android APK`
  are green on the same commit. Nothing requires the check, so the red gate blocks nothing.
- **Build-output hygiene — OK, with one correction.** No source maps in `dist/`; no secrets. The
  published `dist/prompts-manifest.json` (293 KB) carries the 34 prompt files, whose text is already in
  the public repository; `reports/` is excluded from the catalog and absent from the manifest (`INFO`).

## Track 4 — Shipped Web Origin Baseline

- **Third-party origins, source pass — FINDING (HIGH).** Google Fonts
  (`index.html:100-110`, `fonts.googleapis.com` + `fonts.gstatic.com`) is the only *unconditional*
  third-party origin, and it is cached for a year by `src/sw.ts`. Opt-in network paths also exist:
  Open-Meteo geocoding + forecast (`weatherForecast.ts:144,236`), Google Drive
  (`www.googleapis.com`, `oauth2.googleapis.com`, `accounts.google.com`), OneDrive
  (`graph.microsoft.com`, `login.microsoftonline.com`).
- **Third-party origins, built-output pass — FINDING (HIGH), new.** `dist/assets/src-BQjaQ2rJ.js`
  contains `jsdelivr.net/npm/tesseract.js@v7.0.0/dist/worker.min.js`, and
  `dist/assets/PromptsDirectoryScreen-*.js` carries the language-data and core defaults. Source grep
  cannot see this: it arrives inside the dependency. **The OCR feature loads remote JavaScript and
  language data from jsDelivr** because `createWorker('eng', 1, { logger })` passes no
  `workerPath`/`corePath`/`langPath` (`pedigreeOcrScanner.ts:209`, `feedTagOcr.ts:90`). That is remote
  code executed in a same-origin Worker with no SRI possible, an offline claim that is false for
  scanning, and a "Tesseract.js Local OCR Worker" label (`PedigreeOcrScannerPanel.tsx:343`) that is
  wrong. Keystore: `dist/sw.js` precaches 129 entries / 5,382 KiB, none third-party.
- **Header reality — ceiling accepted, CSP absent — FINDING (HIGH).** Pages sends no custom headers, so
  HSTS/`X-Content-Type-Options`/`Referrer-Policy`/`Permissions-Policy` cannot be set from the repo.
  `index.html` has no `<meta http-equiv="Content-Security-Policy">` either, so there is no policy at
  all; a `default-src 'self'` meta policy would have made the jsDelivr load a console error instead of
  a silent success. `index.html` is boot-locked — reported for owner approval, not patched.
- **Injection sinks — FINDING (MED).** One sink: `stageEl.innerHTML = sanitizePrintStageHtml(bodyHtml)`
  (`PrintPreviewModal.tsx:721`), a five-regex sanitiser (`printStagePresenters.ts:167`). It passes
  `<style>` content, `https:` beacons and CSS `url()` through. All 13 export builders escape their
  fields (`escapeSafeHtml`; `batchPrint.ts` alone escapes 40+ values), so nothing user-controlled
  reaches it unescaped today.
- **Embedded frames — FINDING (HIGH), new.** `PrintPreviewModal.tsx:2030-2033` renders
  `<iframe srcDoc={htmlContent}>` with **no `sandbox`** and the component then reads
  `contentDocument` (`:504`, `:671`). The preview document therefore runs with the app's origin, DOM
  and IndexedDB. The print *stage* got a sanitiser; the larger surface got none, and one future
  escaping miss is full local-data access.
- **Messaging — OK.** No `postMessage`/`message` listener in the page accepts an unchecked origin;
  `pedigreeBridge`/`platformBridge` listen on the injected native object, and the Android side enforces
  `isMainFrame && sourceOrigin == activeOrigin` (`MainActivity.kt:449-465`).
- **Navigation — OK.** No `javascript:` hrefs; external links go through
  `sanitizeSafeExternalHttpUrl` (https-only allow-list); `window.open` targets are constant.
- **Service worker — FINDING (MED), new.** Precache is generated, scope is the app subpath, no
  token-bearing URL. But the `share_target` POST handler (`src/sw.ts` `parkSharedFiles`) calls
  `request.formData()` and stores up to three files **with no size cap** — the import path's own
  150 MB/400 MB limits are never consulted at this hop.
- **Release artefact — OK at source level.** No source maps, no `.env`, no non-public docs in `dist/`.

## Track 5 — Native And Desktop Shell Baseline

Only the Android WebView shell ships code: `apple-wrapper/`, `ios-wrapper/` and `desktop-wrapper/`
contain contracts and READMEs only, so their controls are unverified rather than failing (`LOW`).

- **WebView configuration — OK.** `addJavascriptInterface` is never used
  (`MainActivity.kt:61,449`); the bridge is an origin-locked `WebMessageListener`
  (`isMainFrame && sourceOrigin == activeOrigin`); `setWebContentsDebuggingEnabled(BuildConfig.DEBUG)`
  only; `MIXED_CONTENT_NEVER_ALLOW`; Safe Browsing enabled when supported.
- **Manifest — OK.** Only the launcher activity is exported; `allowBackup=false`;
  `dataExtractionRules` excludes root/database/sharedpref for both cloud backup and device transfer;
  `usesCleartextTraffic=false`; `FileProvider` `exported=false` scoped to `cache/exports/`; permissions
  are `INTERNET` + optional `POST_NOTIFICATIONS`; `queries` limited to https/CustomTabs/mailto.
- **Asset origin — OK.** `PedigreeAssetPathHandler` rejects `.`/`..` segments, backslashes and null
  bytes, and sends `X-Content-Type-Options: nosniff`; SPA fallback only for extension-less paths.
- **Ingress — OK.** `IncomingFileBridge` caps payloads at 4 MiB, forwards metadata only beyond that,
  and sanitises names to 120 chars.
- **Print — OK.** The offscreen print WebView sets `javaScriptEnabled = false`,
  `allowFileAccess/ContentAccess = false`, and `shouldOverrideUrlLoading` always returns `true`.
- **Signing — FINDING (HIGH).** `build.gradle.kts:112-145` falls back to
  `signingConfigs.getByName("debug")` when the `ANDROID_*` env vars are absent, while
  `release.yml:262` names the output `…-release-unsigned.apk`. The name states the one thing that is
  not true; a sideloaded or store-uploaded build cannot be told apart from a debug-certified one. The
  certificate fingerprint is also unrecorded (`MED`).
- **At-rest copies — FINDING (MED), new.** `NativeBackupVault.kt` writes snapshot bytes into
  `filesDir/pedigree-vault/` with SHA-256 dedupe and 5-slot rotation but **no encryption**, so a
  plaintext export leaves a second plaintext copy of the herd database on disk.
- **Dependency blocklist — OK.** No Firebase/Play Services/Capacitor/Crashlytics/Amplitude/Mixpanel;
  `verify:android` and `security-audit.yml` own the rule.

## Track 6 — Data, Cryptography And Privacy Boundary

- **Data egress — FINDING (MED).** Nothing leaves the device by default; the opt-in paths are the
  weather geocoder (typed place name + 4-dp coordinates ≈ 11 m) and the two cloud app-folder
  transports (memory-only OAuth tokens, `cloudAppFolderSync.ts`).
- **Crypto — OK.** WebCrypto only; AES-256-GCM with PBKDF2-SHA256, 210,000 iterations for exports
  (`encryptedExport.ts:25`), 100,000 generic (`crypto.ts:320`), fresh 16-byte salt and 12-byte IV per
  envelope, envelope parsing clamped at ≥10,000 iterations; passphrases are never persisted.
- **Import trust — OK.** `safeUnzipArchive` bounds archive bytes (250 MB), entry count (5,000), entry
  size (150 MB) and total expansion (400 MB) on declared *and* actual sizes; SQLite header validated;
  PDF capped at 40 MB / 6 pages / 8 MB per stream; prototype keys (`__proto__`, `constructor`,
  `prototype`) refused; CSV formula cells escaped.
- **Storage — OK.** No secret or token in `localStorage`/`sessionStorage`/IndexedDB; weather cache and
  reminder config only. OAuth tokens are memory-only.
- **Privacy claims — FINDING (HIGH).** `README.md:35` says "100 % Offline & Private" and the OCR panel
  says "Local OCR Worker"; both are contradicted by the jsDelivr loader (Track 4). The store/privacy
  wording needs the same correction, or the loader needs removing first.

## Track 7 — The One-Time Governance Artefacts

- **`SECURITY.md` — ABSENT.** Not created in this report-mode run: supported versions and a response
  promise are the owner's statements, not an agent's.
- **Threat model — ABSENT.** No committed statement of assets (records, photos, backups), boundaries
  (WebView storage, native bridge, build pipeline, published origin, the OCR CDN now in the picture) or
  accepted risks (no custom headers on Pages, debug-signing fallback, plaintext native vault).
- **Policy decisions — ABSENT.** No dependency-update cadence, no rotation route, no publish authority,
  no "a security gate is never loosened to make a build pass" line.
- **Wiring — OK.** `security-check` is a `[REUSABLE]` Phase B step in
  `manifest/preflight.manifest.json` and the release runner refuses to start until every sweep step is
  recorded, so the recurring half runs before a tag.
- **Owner acknowledgement — queued.** The human-only list below is handed over rather than closed here.

## Summary

- **CRIT:** 0
- **HIGH:** 7 — no `permissions:` in `ci.yml`/`preflight.yml`; OCR loads remote code from jsDelivr
  (missed in run 1); unsandboxed `srcDoc` preview frame (missed in run 1); no CSP; rulesets require no
  PR/review/check; release artefact can be debug-signed and is named "unsigned"; no `SECURITY.md` and
  Dependabot alerts disabled with a warning-only audit.
- **MED:** 9 — `preflight.yml:66` injection; regex print-stage sanitiser; signing fingerprint
  unrecorded; private vulnerability reporting disabled; weather coordinates to a third party (missed in
  run 1); share-target body uncapped (missed in run 1); plaintext native vault (missed in run 1);
  `unzip.yml`/mirror-push write paths; `Preflight CI` red on `main`.
- **LOW:** 4 — `.gitignore` secret patterns; `setup-bun` tag pin; Google Fonts + privacy copy;
  `index.html` inline script constrains any future CSP.
- **HUMAN-ONLY (403; unreadable with this token):** secret scanning + push protection, Actions default
  token permission and allow-list, environment reviewers, security-tab alert contents.
- **Owner actions (measured, still human-only):** enable Dependabot alerts, enable private
  vulnerability reporting, add `pull_request` + `required_status_checks` to both rulesets, add a `v*`
  tag ruleset, fail the release when signing is absent, fix `preflight:lint` on `main`.

SCOPE: 793 commits (2 high-signal history patterns) | 35 workflow files (permissions/triggers/pinning/
injection/write paths) | `index.html`, `src/` (10 sink patterns, frames, every `https://` origin) |
`dist/` after a real build (host scan, jsDelivr confirmation, precache 129/5,382 KiB,
`prompts-manifest.json` publication) | `android-wrapper/` manifest, Gradle signing block, asset handler,
ingress, print and vault | `node_modules/tesseract.js` default-option module | `npm audit` (0) |
GitHub API (2 rulesets with rule detail, 8 recent runs, tags, releases, private-reporting flag).

## Run 3 — 2026-12-01, `main@e818319` (re-run after the hardening handoff)

Depth: release. Verdict: **FLAG — 0 CRIT, 4 HIGH, 2 MED, 2 INFO** (was 0 / 7 / 9 / 4).

- §1 Credential surface — **OK.** No tracked `.jks`/`.keystore`/`.pem`/`id_*`/`keystore.properties`;
  the only matches are `.env.example` and `.npmrc` (both permitted). `.gitignore` still covers the
  secret shapes; no secret-shaped literal found in the changed hunks.
- §2 Settings outside Git — **FINDING (HIGH)** rulesets `Main`/`Release` block only
  `deletion` + `non_fast_forward`; **FINDING (MED)** no `v*` tag rule; **FINDING (HIGH)** Dependabot
  alerts disabled; **FINDING (HIGH)** `private-vulnerability-reporting` `enabled=false`;
  **BLOCKED (administration read)** Actions defaults, environments, branch-protection API.
  **OK** `.github/dependabot.yml` (npm, gradle, github-actions).
- §3 Workflow baseline — **OK.** All 34 workflows declare `permissions:`; no `pull_request_target`,
  no `workflow_run` trigger in use, no floating `@main`/`@master`; the six `${{ }}` occurrences in
  `run:` blocks are `steps.*` outputs and `runner.*`, not attacker-controlled contexts.
- §4 Shipped web origin — **OK** on origins: the bundle's remaining `cdn.jsdelivr.net` strings are
  dormant defaults and vendored text (H1 FIXED, `verify:hidden-omission` PASS 131/131).
  **Withdrawn:** the `HealthReferencePanel` PDF frame is deliberately *not* sandboxed — tested in
  Chrome, a `blob:` PDF renders only in an unsandboxed frame (both sandbox variants show the
  broken-file icon), so the earlier change was reverted and the frame keeps `referrerPolicy` only.
  **FINDING (HIGH)** no CSP `<meta>` in `index.html` — boot-locked, owner approval.
- §5 Native shell — **OK** on artefact naming (`…-release-debug-signed.apk`);
  **BLOCKED (JDK 17 + Android SDK)** signing fingerprint; **BLOCKED** APK byte inspection.
- §6 Data/crypto/privacy — **OK.** `npm audit --audit-level=high` → 0 vulnerabilities; share inbox
  caps 150 MB/file and 300 MB total before `formData()`; no new off-origin request.
- §7 Governance — **FINDING (MED)** `SECURITY.md` absent and no threat model committed; wiring of
  `security-check` into the manifest is **OK**.
- §8 — this report and one triage line.

SCOPE: 34 workflow files, `index.html`, `src/**/*.tsx` frames and sinks, `dist/` (post-build grep),
`package-lock.json` audit, `git ls-files` secret inventory, rulesets/private-reporting/Dependabot/
tags/releases endpoints.

## Run 4 — 2026-12-01 (code-reachable items closed)

Verdict: **FLAG — 0 CRIT, 3 HIGH, 1 MED, 2 INFO** (was 0 / 4 / 2 / 2).

- §2 Settings outside Git — **FINDING (HIGH)** rulesets still lack `required_status_checks` and
  `pull_request`; **FINDING (HIGH)** Dependabot alerts disabled; **FINDING (HIGH)**
  `private-vulnerability-reporting` `enabled=false`; **FINDING (MED)** no `v*` tag rule.
  All four are now recorded with their settings page in `docs/THREAT_MODEL.md` §10.
- §4 Shipped web origin — **OK.** The built page carries the CSP described in run 4 of the deep audit;
  `script-src` is hash-based with no `unsafe-inline`, and `connect-src` matches §4's allowlist.
- §7 Governance — **OK.** `SECURITY.md` exists with versions, route and expectations; the threat model
  exists and states the shipped policy rather than "no CSP today".
