<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Security Check | 2026-12-01T17:05:00Z | Buffy (Codebuff) | depth=release | run 2 | freebuff/907f08cbfe62a0b0e79181b0 (HEAD + uncommitted prompt/report additions)

Recurring scan, `release` depth, re-run after the 2026-12-01 `security-check.md` revision added the
built-bundle origin scan, the dependency-default pass, the frame check, the label check, the
shared-input caps and the artefact-name/signing pairing. Severities match
`reports/security-baseline.md` run 2 so the two reports agree instead of drifting.

## 1. Change Surface

- **Diff — N/A.** No feature diff. The uncommitted change is two prompts, their readmes, the manifest
  entry, the catalog test counts and these reports; none of it ships except the prompt text, which is
  already public in the repository.
- **Depth:** `release`, whole tree plus a real `npm run build`.

## 2. Secrets And Credentials

- **High-signal patterns — OK.** `ghp_`, `github_pat_`, `sk_live_`, `xox[baprs]-`, `AIza…`, `AKIA…`,
  private-key headers: zero hits outside the lockfile and the scanner's own regex.
- **Tracked credential files — OK.** Only `.env.example`; `.env.local` untracked and ignored.
- **Workflow secret use — OK.** Keystore decoded into `$RUNNER_TEMP`, deleted `if: always()`; no `echo`,
  no `set -x`, no secret in an artifact.
- **Release depth, since-last-tag history scan — N/A (repository has no tags).**

## 3. Dependency And Supply Chain

- **`npm audit --audit-level=high` — OK, 0 advisories** (`.npmrc` sets `audit=false`, so the flag is
  explicit). `package-lock.json` committed; no `http://` resolved URLs; 3 packages with install
  scripts, all pre-existing.
- **New dependency review — OK.** `tesseract.js`, `fflate`, `sql.js`, `workbox-*`, `lucide-react` are
  established, multi-maintainer packages.
- **Dependency runtime defaults — FINDING (HIGH), new check.** `tesseract.js@7.0.0` defaults
  `workerPath` to `https://cdn.jsdelivr.net/npm/tesseract.js@v7.0.0/dist/worker.min.js` and `langPath`
  to `cdn.jsdelivr.net/npm/@tesseract.js-data/eng/…`
  (`node_modules/tesseract.js/src/worker/browser/defaultOptions.js:12`,
  `src/worker-script/index.js:130`), and the app overrides neither (`pedigreeOcrScanner.ts:209`,
  `feedTagOcr.ts:90`). Confirmed in the built artefact:
  `grep -ro jsdelivr dist/assets/*.js` → `dist/assets/src-BQjaQ2rJ.js` carries the worker URL.
- **Policy — OK.** `npm ci` in CI, lockfile committed, no `--force`, `.npmrc` unchanged.

## 4. Workflow And Permission Drift

- **`permissions:` — FINDING (HIGH).** `ci.yml` and `preflight.yml` declare none; `ci.yml` runs on
  `pull_request`, forks included. The rest declare least-privilege blocks; no `write-all`.
- **Trigger trust — OK.** No live `pull_request_target`/`workflow_run`.
- **Script injection — FINDING (MED).** `preflight.yml:66` interpolates a dispatch input into shell.
- **Pinning — FINDING (LOW).** `setup-bun@v2` tag-pinned on the publish path; nothing floating.
- **Write paths — FINDING (MED).** `unzip.yml` pushes `git add .` to the default branch;
  `reusable-repo-transfer.yml` interpolates a token into a remote URL and force-pushes (dry-run
  default).

## 5. Shipped Web Surface

- **New outbound origin, source — FINDING (HIGH).** Current set: Google Fonts (unconditional),
  Open-Meteo (opt-in weather), Google Drive / OneDrive OAuth + app-folder (opt-in sync). Baseline is
  zero; every one needs either removal or a documented reason.
- **New outbound origin, bundle — FINDING (HIGH), new check.** The `dist/` host scan returns
  `jsdelivr.net` from the bundled tesseract default-options module. This is the check that would have
  caught the OCR loader in run 1 and did not exist then.
- **Dependency runtime defaults — see §3.**
- **Injection sink — FINDING (MED).** `PrintPreviewModal.tsx:721` uses the five-regex
  `sanitizePrintStageHtml`; `<style>`, `https:` beacons and CSS `url()` pass through. Every exporter
  escapes today, so nothing user-controlled reaches it unescaped.
- **Embedded documents — FINDING (HIGH), new check.** `PrintPreviewModal.tsx:2030-2033` renders
  `<iframe srcDoc={htmlContent}>` with no `sandbox`; the component reads `contentDocument`, so the
  generated document shares the app origin and its IndexedDB.
- **CSP — FINDING (HIGH).** No `<meta http-equiv="Content-Security-Policy">`; `index.html` is
  boot-locked, so this is an owner-approved change, and it is the control that would have surfaced the
  jsDelivr load.
- **Labels as claims — FINDING (HIGH), new check.** "Tesseract.js Local OCR Worker"
  (`PedigreeOcrScannerPanel.tsx:343`) and `README.md:35` "100 % Offline & Private" are both untrue for
  the scan path while the CDN loader stands.
- **Shared-input caps — FINDING (MED), new check.** `src/sw.ts` `parkSharedFiles` buffers
  `request.formData()` with no per-file or total cap before writing up to three entries to the Cache
  API; the import limits (150 MB JSON / 400 MB expanded) are not applied at this hop.
- **Service worker — OK otherwise.** Generated precache, subpath scope, no token-bearing URL; release
  depth did not run `verify:hidden-omission` (tracked in §7 and below).

## 6. Data, Crypto And Import Trust

- **Persistence of secrets — OK.** No passphrase, key or token in any web storage; OAuth tokens are
  memory-only (`cloudAppFolderSync.ts`).
- **Crypto — OK.** AES-256-GCM + PBKDF2-SHA256, 210k (exports) / 100k (generic) iterations, fresh salt
  and IV per envelope, no hand-rolled RNG.
- **Import/restore hardening — OK.** ZIP bounds on declared and actual sizes, entry count and
  expansion; SQLite header check; PDF caps; prototype-key refusal; CSV formula escaping.
- **Egress — FINDING (MED).** Weather sends a typed place name and 4-dp coordinates to Open-Meteo; the
  cloud transports are opt-in and carry only the encrypted/selected payload.
- **Owner-action egress risk — FINDING (MED), new check.** `NativeBackupVault` keeps plaintext
  snapshots in `filesDir/pedigree-vault/`; a plaintext export therefore exists twice on disk.

## 7. Release Depth

- **Open alerts — PARTIAL.** Dependabot readable and **disabled** at the repository
  (`GET /dependabot/alerts` → 403 `"Dependabot alerts are disabled for this repository."`).
  Code-scanning and secret-scanning state stay `BLOCKED`: the token is refused `security_events` and
  `secret_scanning_alerts` reads.
- **Rules and CI state — FINDING (HIGH/MED pair), new check.** Rulesets `Main` and `Release` carry only
  `deletion` + `non_fast_forward`; `Preflight CI` is red on `main` at `7fdf439` (runs #382/#383) on
  `npm run preflight:lint` (uppercase `scripts/README.md`). Nothing requires the check, so the red gate
  reaches `main` — the two halves are one finding, not two.
- **Artefact hygiene — OK at source level.** `dist/` carries no source maps and no secrets; the APK was
  not built here.
- **Artefact name vs signing — FINDING (HIGH), new check.** `release.yml:262` names the artefact
  `…-release-unsigned.apk`; `build.gradle.kts:112-145` falls back to the debug signing config whenever
  the `ANDROID_*` secrets are absent, so that name can describe a debug-signed package.
- **Signing — corroborated.** Keystore from secrets, deleted afterwards; certificate fingerprint
  unrecorded (`MED`); no Android SDK here, so the built certificate is `BLOCKED (JDK 17 + Android SDK)`.
- **`verify:hidden-omission` — BLOCKED (not run this pass).** The build succeeded
  (129 precache entries / 5,382 KiB); the gate itself was not executed.
- **Disclosure queue — ABSENT.** No `SECURITY.md`, so there is no stated intake to be empty or full;
  private vulnerability reporting is `enabled=false`.

## Summary

- **CRIT:** 0
- **HIGH:** 7 (the five from run 1 plus the jsDelivr OCR loader and the unsandboxed preview frame; the
  ruleset gap and the artefact-name/signing pair are counted once each)
- **MED:** 9 (injection shape, print sanitiser, unrecorded fingerprint, private reporting disabled,
  weather egress, share-target caps, plaintext vault, workflow write paths, red `main`)
- **LOW:** 4 (`.gitignore` secret patterns, `setup-bun` pin, fonts + privacy copy, inline-script CSP
  constraint)
- **BLOCKED:** code-scanning and secret-scanning alert state, Actions defaults and environments
  (`administration` read), `dist/`/APK byte inspection, `verify:hidden-omission`, Android signing
  verification
- **Verdict:** `FLAG (0 CRIT, 7 HIGH)` — the two additions are the ones that matter: a shipped feature
  executes third-party code from a CDN with the app's origin, and the preview frame that renders every
  generated document runs unsandboxed on that same origin.

SCOPE: full tree + `dist/` build (host scan, jsDelivr confirmation, precache counts, published
`prompts-manifest.json`) | `node_modules/tesseract.js` defaults | 35 workflows | 2 rulesets with rule
detail | 8 recent runs | `npm audit` (0) | Android manifest, Gradle signing, asset handler, ingress,
print, vault.

## Run 3 — 2026-12-01, `main@e818319`, depth=release

Change surface: the hardening commit (`6e50e5f`) plus the prompt set (`fff70a1`), merged. Verdict:
**FLAG — 0 CRIT, 4 HIGH** (was 0 / 7).

- §2 Secrets — **OK.** No credential in the added lines; `x-access-token` in
  `dist/prompts-manifest.json` is the documented remote template, not a value.
- §3 Dependencies — **OK.** No dependency added; the OCR assets are copies from packages the lockfile
  already pins. `npm audit --audit-level=high` → 0 vulnerabilities. Lockfile untouched.
- §4 Workflows — **OK.** `ci.yml` and `preflight.yml` gained `contents: read`; the dispatch input
  moved to `env:`; no new write scope, no new trigger, no new `uses:`.
- §5 Shipped web surface — **OK** for the change: no new origin, no new sink, `ocr/**` excluded from
  the precache and `verify:hidden-omission` PASS; share-inbox caps present at `src/sw.ts:74`.
  The one embed exception is `HealthReferencePanel`: a `blob:` PDF renders in Chrome only without
  `sandbox` (measured), so that frame carries `referrerPolicy` and no sandbox, by design.
- §6 Data/crypto/import — **OK.** Untouched by the change.
- §7 Release depth — **FINDING (HIGH)** ruleset has no required status checks (a red `preflight`
  reaches `main`); **FINDING (HIGH)** Dependabot alerts off; **FINDING (HIGH)** no disclosure route
  (`SECURITY.md` absent, private reporting off); **FINDING (HIGH)** no CSP; **OK** artefact name
  matches signing; **BLOCKED** signing fingerprint and APK inspection.
- §8 — this report and one triage line.

SCOPE: `git diff 41c873d..6e50e5f`, the merged tree's workflows, `src/sw.ts`, both frames,
`public/ocr/**`, `dist/` grep, rulesets and security-tab endpoints.

## Run 4 — 2026-12-01, depth=release

Verdict: **FLAG — 0 CRIT, 3 HIGH** (was 0 / 4).

- §5 Shipped web surface — **OK.** CSP shipped from the build with per-script hashes; verified against
  `dist/` in Chrome. `connect-src` = the documented egress allowlist; no `unsafe-inline` in
  `script-src`.
- §7 Release depth — **FINDING (HIGH)** ruleset without required checks; **FINDING (HIGH)** Dependabot
  alerts off; **FINDING (HIGH)** private reporting off. **OK** artefact name, **OK** disclosure
  document, **BLOCKED** signing fingerprint and APK inspection.
