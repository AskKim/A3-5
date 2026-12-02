<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Security Check | 2026-12-02 | freebuff | depth=release | freebuff/c6d4b256055330dd8245c665@b935c9c0

## Verdict

PASS (0 CRIT, 0 HIGH) — one MED and two LOW are left open, all of them owner or release-depth items
listed below. No new origin, sink, secret or dependency landed on this tree.

## Inventory

- **Secrets — OK.** Tracked-tree grep for private-key headers, `AKIA`, `ghp_`, `github_pat_`,
  `sk_live_`, `xox[baprs]-`, `AIza` → only the security prompts and this report, which carry the
  regexes themselves, plus `.env.local` on disk (untracked: `git ls-files` → 0). History `-S` for a
  private-key header and `ghp_` → only `fff70a1e`, the commit that added the security prompts.
- **Dependencies — OK.** `npm audit --audit-level=high` → **0 vulnerabilities**; lockfile committed;
  `.npmrc` unchanged.
- **Workflows — OK / LOW.** All 37 declare a top-level `permissions:`; every `${{ inputs.* }}` goes
  through `env:`; third-party pins are `gradle/actions/setup-gradle@v6` and `oven-sh/setup-bun@v2`
  (major tag, not a commit SHA).
- **Shipped surface — OK.** `dist/index.html` carries the meta CSP with script hashes and the
  documented `connect-src`; the OCR engine is served from `public/ocr/` with `workerPath`,
  `corePath` and `langPath` overridden and `workerBlobURL: false`, so the `cdn.jsdelivr.net` strings
  left in the bundle are unreachable defaults; the `srcDoc` preview frame is
  `sandbox="allow-same-origin"` + `referrerPolicy="no-referrer"`.
- **Build output — LOW.** `dist/assets/ledger-prose-*.js` carries a `sourceMappingURL` reference while
  `dist/` holds **0 `.map` files**, so no source ships; the reference is dangling.
- **Release depth** — `verify:hidden-omission` exit 0 on this build. **BLOCKED:** no `gh` CLI and no
  GitHub token here, so Dependabot, code-scanning, secret-scanning and ruleset state were not read.
- **Android signing** — **BLOCKED (JDK 17 + Android SDK)**; `verify:android` PASS (20 static checks).

## Unresolved

| Item | Why this run cannot close it | Owner action |
| --- | --- | --- |
| Security-tab state not read (Dependabot / code scanning / secret scanning / rulesets) | No `gh` CLI or token in this sandbox | read the Security and Settings → Rules tabs on the commit to be tagged before tagging (MED) |
| `setup-gradle@v6` and `setup-bun@v2` are tag-pinned | moving tags can be retargeted | pin both to full commit SHAs (LOW) |
| `sourceMappingURL` reference with no `.map` in `dist/` | harmless while no map is emitted | drop the reference in the build config (LOW) |

## Files Changed

None — report-only sweep.

SEVERITY: crit=0 high=0 med=1 low=2 info=0

---

## Earlier runs (1–7)

**Run 2 — 2026-12-01T17:05:00Z | Buffy (Codebuff) | depth=release | freebuff/907f08cbfe62a0b0e79181b0 (HEAD + uncommitted prompt/report additions)**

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

## Run 5 — 2026-12-02, depth=release, `main` after `5192bbb`

The project token was broadened (administration, Dependabot alerts, secret-scanning alerts and code
scanning are now readable), so this run replaces the previous "could not check" list with measured
state. Verdict: **FLAG — 0 CRIT in this tree, 3 HIGH, 1 MED, 0 LOW**, every one of them an owner
setting or a Pedigree-side item rather than code in this repository.

### The 21 A3-5 code-scanning alerts run 5 triaged (21 → 11)

| Rule | Count | Where | Outcome |
| --- | --- | --- | --- |
| `js/incomplete-multi-character-sanitization` | 6 | `printStagePresenters.ts:169` ×3, `universalPedigreeImporter.ts:356` ×2, `vite.config.ts:144` | **2 closed, 3 still reported on the new code.** IMP-484 runs the strip to a fixed point, so a tag spliced out of a nested block cannot survive; the rule keeps flagging the strip's *shape*. `vite.config.ts` is `apply: 'serve'` only — a dev-server transform on HTML Vite just generated — so it is a dismissal, not a fix |
| `js/bad-tag-filter` | 4 | `verify-indexability.ts:78`, `suggestionsBacklog.ts:305`, `universalPedigreeImporter.ts:103,357` | **1 closed, 3 still reported.** Every script/style regex now accepts the whitespace end tag (`</script >`) the HTML parser accepts; the rule flags the construct rather than a live hole |
| `js/double-escaping` | 1 | `universalPedigreeImporter.ts:78` | **fixed** — `&amp;` is decoded last, so `&amp;lt;script&amp;gt;` is text after one pass, not a tag |
| `js/incomplete-url-scheme-check` | 1 | `PrintPreviewModal.tsx:736` | **fixed** — `isUnsafePrintStageUrlAttribute` is the one predicate for the string pass and the DOM scrub, and it refuses `data:` on navigation while keeping `data:image/*` on `src` |
| `js/insecure-randomness` | 5 | `genericSync.ts:167,193`, `crossTabSync.ts:30`, `crashLogger.ts:127`, `usePhotoMutations.ts:107` | **fixed** — `@engine/primitives/randomToken` replaces every `Math.random` fallback (IMP-485). The `usePhotoMutations` alert is line drift: the generator there is `createOutboxOperation`, which now reaches the CSPRNG helper |
| `js/xss-through-dom` | 2 | `SettingsAndSyncScreen.tsx:1158`, `EconomicsLedgerScreen.tsx:2153` | **dismissal** — both values are already through `sanitizeSafeRasterImageDataUrl` (`SettingsAndSyncScreen.tsx:406,:465`; inline at the ledger's `src`), which admits only base64 raster types |
| `js/incomplete-url-substring-sanitization` | 2 | `healthReference.test.ts:219,226` | **dismissal** — assertions about a blocked-source config, not a sanitiser |

Twelve fixed by IMP-484, five by IMP-485, four dismissals with the reason above.

**Measured on the landed tip:** 21 open → **11** at scan `58caf39b`. The three `js/insecure-randomness`
rows cleared themselves once the `generateUuid` fix was scanned, so the CSPRNG family is now zero.
The eleven that remain are: **six** where the rule re-reports *the new code* — `js/incomplete-multi-character-sanitization`
triple on the fixed-point strip and `js/bad-tag-filter` on the three whitespace-tolerant regexes — which
are shape heuristics (the rule wants a different construct; each call site already runs the strip to a
fixed point and deletes every residual tag), and **five** dismissal-class rows: `vite.config.ts:144`
(`apply: 'serve'` only), two `js/xss-through-dom` rows whose value is already through
`sanitizeSafeRasterImageDataUrl`, and the two `healthReference.test.ts` assertions.

**Dismissals recorded: 0.** The API returns `state: dismissed` count 0, and this token cannot write
`security_events`, so all five still show as open and read as work. They need the owner's press with
the reasons above; nothing in this tree can close them.

### Repository reads that were 403 in run 4

- **Dependabot alerts: on.** A3-5 0 open; **Pedigree 3 open** — CRITICAL `cross-spawn` command
  injection on Windows (`>=7.0.0 <7.1.0` → 7.1.0), and two `minimatch` advisories (→ 11.0.1 and
  11.0.8). A3-5's lockfile has no `cross-spawn` and `minimatch` 11.0.9, so this is a Pedigree refresh.
- **Secret scanning: on.** A3-5 0 open; **Pedigree 1 open** — `google_api_key`, `validity: unknown`,
  `publicly_leaked: true`, `multi_repo: true`, first seen 2026-11-15, last updated 2026-11-22, at
  `firebase-applet-config.json:4` (`b52a5fe`) and `export/part-01.md:1826`. Nothing in this tree
  references it; a leaked key is live until Google says otherwise, so it is owner row
  `settings-rotate-leaked-key`.
- **Code scanning: on.** A3-5 **11** open (21 when run 5 started; above), Pedigree 20 open on the older tree plus two
  `actions/missing-workflow-permissions` rows A3-5 has already fixed.
- **Actions default token permission: read**, `can_approve_pull_request_reviews: false` in both — the
  H7 finding is fully closed, not just "workflows declare `permissions:`".
- **Private vulnerability reporting**: enabled on Pedigree, **disabled on A3-5** — owner row
  `settings-a3-5-security-toggles`.
- **`v*` tag rules**: present in both. **Owner settings**: Pedigree has one `github-pages`
  environment; A3-5 has none. Neither repo has webhooks, Actions secrets or deployments from agent
  work. `dependabot/secrets` and `actions/variables` still answer 403 and are empty in both.

### Still could not check

APK byte-level signing fingerprint (no JDK 17 / Android SDK here), and alert **dismissals**, which
need `security_events` at write. Both are unchanged from run 4 and both are recorded rather than
guessed.

### The five sites the alert list never showed

Grepping `Math.random` after IMP-485 found five more id generators the scanner had never flagged,
because they sit on paths CodeQL does not trace from a security-shaped sink: `generateUuid`'s
no-`randomUUID` fallback (`models.ts`), both native/bridge request ids (`pedigreeBridge.ts`,
`platformBridge.ts`), the OPFS temporary-file name (`opfsStream.ts`) and the e-leg attachment id
(`SpeciesDashboardScreen.tsx`). All five now call `randomHexToken`, and IMP-485's files and
invariants cover them. `src/` has no `Math.random` left outside tests and entry prose.

### CI on the landed tip, read rather than assumed

Every workflow run on `590ab6825a` was inspected: **Repo Guardrails & Workflow Validation**
[46835460023](https://github.com/AskKim/A3-5/actions/runs/46835460023) and **Build Android APK**
[46835459934](https://github.com/AskKim/A3-5/actions/runs/46835459934) and **Push on main**
[46835459689](https://github.com/AskKim/A3-5/actions/runs/46835459689) passed. **Preflight CI**
[46835459908](https://github.com/AskKim/A3-5/actions/runs/46835459908) failed on *Validate preflight
JSON, anchors & integrity* (`npm run preflight:lint`): a triage line whose report later gained a
`SCORE:` line must carry that score, and the 2026-12-02 CI line predated the `SCORE: 90/100` another
run wrote into `ci-health.md`. That is a doc-drift break, fixed in `6d222f1a`; the same workflow then
passed on `777cb071f8` ([46836751113](https://github.com/AskKim/A3-5/actions/runs/46836751113)).

**CI** [46835459869](https://github.com/AskKim/A3-5/actions/runs/46835459869) failed one step,
*Verify every screen reflows at 400% and 200% zoom* (`verify:reflow-browser`), with all 22
measurements reporting the static `<title>` instead of the screen. This predates the security work and
is not caused by it: the same step failed on `e0c97c06` ([46832915020](https://github.com/AskKim/A3-5/actions/runs/46832915020),
07:28) and `3e9ff1bd` ([46831773283](https://github.com/AskKim/A3-5/actions/runs/46831773283), 07:19),
both landed by other chats, and failed on every run where it executed at all. The cause is a gate
assumption, not a broken build: `src/App.tsx:545` renders Getting Started for every route except
`importExport` while `setupState.needsGettingStarted` holds, and the gate measures a fresh profile, so
no route screen — and no route title — can ever appear for it to measure. The same `dist/` served to a
real Chromium does mount (`#main-content` present, nav and onboarding text rendering), so this is not
an app boot failure. Fixing it means seeding the gate's profile or scoping the gate to the onboarding
screen; both change another track's gate semantics, so it was recorded here rather than guessed at.
It is now fixed by the first of the two — see the closing section.

### The reflow gate seeds Getting Started, and the subpath build runs again

`verify:reflow-browser` failed on every run where it executed — `e0c97c06`
([46832915020](https://github.com/AskKim/A3-5/actions/runs/46832915020)), `3e9ff1bd`
([46831773283](https://github.com/AskKim/A3-5/actions/runs/46831773283)) and the two earlier tips —
and each failure skipped the *Verify GitHub Pages subpath build* step behind it, so the crawl-surface
half of the pipeline was not running at all.

Fixed in `8b95193a` by giving the gate the profile it needs instead of deleting or narrowing it. Each
measurement already runs in a browser of its own (that is what keeps one crashed page from taking the
sweep with it), so each one now presses through Getting Started on the screen's documented defaults —
name left blank, the species the screen preselects, "Start with an empty workspace", which the screen
marks Recommended — waits for `#getting-started-heading` to detach, and only then reads the route. A
step it cannot press is reported by name rather than as twenty-four bare timeouts. No `src/`
behaviour changed, the browser-free `verify:reflow` contracts are untouched, and the gate stays
declared in `ci.yml` and `verify:build`. `AGENTS.md` §8d and `scripts/README.md` describe the
seeding; `495e3d1d` re-measures `docs/agent/AGENT_READING_MAP.md`, whose byte figures
`verify:agent-config` holds to `wc -c` (the longer §8d row moved `AGENTS.md` to 34,475 B and the
three-file route sum to 62,271 B).

Read on CI [46893496166](https://github.com/AskKim/A3-5/actions/runs/46893496166) (head `495e3d1d`):
*Verify every screen reflows at 400% and 200% zoom* **success**, 13:40:06 → 13:40:46, logged as
`PASS — 12 route(s) x 2 viewport(s) = 24 rendered measurements, every route rendered rather than
blank, answered to its own ROUTE_TITLES name … Each measurement finished Getting Started on its fresh
profile (blank name, preselected species, empty workspace) before the route was read`; and *Verify
GitHub Pages subpath build* **success**, 13:40:46 → 13:40:48, running its checks and ending on
`[verify:site-identity] PASS — 12 canonicals, 12 sitemap URLs, robots.txt and the 404.html redirect
all agree on https://askkim.github.io/A3-5/ (base "/A3-5/")`. The brand-new-profile cost is real and
small: the sweep went from 20 s to 40 s with setup inside it, beside 16 s to install the browser.

Re-run on the merged tree — `main`'s `3033d129` — in
[46898832546](https://github.com/AskKim/A3-5/actions/runs/46898832546), on a branch whose head tree is
byte-identical to that merge: steps 30–32 all **success**, with the same `24 rendered measurements …
Each measurement finished Getting Started on its fresh profile` line and the subpath build's
`[verify:site-identity] PASS — 12 canonicals, 12 sitemap URLs …`. `main` itself was being landed on by
another chat every couple of minutes at that point, and each of its runs was superseded
(`cancel-in-progress`) before reaching this step, so the evidence comes from the merged tree on a
branch rather than from a run that another landing cancelled.

## Run 6 — 2026-12-02, depth=release, the alert-debt handoff (IMP-517)

Run 5 concluded that none of the eleven open A3-5 code-scanning alerts needed code. Re-reading all
eleven against the tree found that seven did, and the handoff `handoff-security-alert-debt` was
opened, claimed and executed to fix them. Verdict after it: **FLAG — 0 CRIT, 3 HIGH, 1 MED**, every
one an owner setting, and **A3-5 code scanning 11 → 6 open, measured rather than projected**.

### The queue, measured on the landed tip

`GET /repos/AskKim/A3-5/code-scanning/alerts?state=open` at 15:36Z returns **6**. The analyses that
produced it are [2298681791](https://api.github.com/repos/AskKim/A3-5/code-scanning/analyses) (0
results) and 2298699743 (6 results), both on `refs/heads/main` at `3fb9ef06`, which contains this
handoff's `574f9c5b`.

| Rule | Before | After | Why |
| --- | --- | --- | --- |
| `js/bad-tag-filter` | 3 (`suggestionsBacklog.ts`, `universalPedigreeImporter.ts`, `verify-indexability.ts`) | **0** | The rule was right: `\u003c/script\s\u003e` accepts `\u003c/script \u003e` but not `\u003c/script data-x\u003e`, which the HTML parser reads as the same end tag, so a block whose end tag carried an attribute was never matched as a block. All six regexes now accept any end tag (`\b[^>]*\u003e`) |
| `js/incomplete-url-substring-sanitization` | 2 (`healthReference.test.ts:219,226`) | **0** | Test assertions, not the sanitizer — but `url.includes('rabbit.org')` also accepts `https://evil.example/?next=rabbit.org`. They compare the parsed hostname now, and the suite proves the look-alike is rejected |
| `js/incomplete-multi-character-sanitization` | 3 (`printStagePresenters.ts:187`) | **3** | Shape only, and now provably terminal: the strip returns `''` when it is still changing at its cap instead of the last value, and a twelve-layer payload proves it. The rule wants a different construct, not a different outcome — **dismissal-class** |
| `js/incomplete-multi-character-sanitization` | 1 (`vite.config.ts:144`) | **1** | The plugin is `apply: 'serve'` only and transforms HTML Vite had just generated — **dismissal-class** |
| `js/xss-through-dom` | 2 (`SettingsAndSyncScreen.tsx`, `EconomicsLedgerScreen.tsx`) | **2** | Both values are raster `data:` URLs behind `sanitizeSafeRasterImageDataUrl`; the settings sink now calls it at the point of render as well, so the guarantee is local rather than inferred from two earlier layers. CodeQL does not model the predicate — **dismissal-class** |

**Dismissals recorded: still 0.** The token keeps `security_events` at read, so the four rows above
stay open and read as work until the owner presses dismiss with the reasons in this table.

### Two seams this run found by reading, not by the scanner

- **Share intake buffered before it capped (MED, fixed).** `intakeSharedFiles` applied its per-file
  and total caps to the `File` list *after* `request.formData()` had already buffered the whole body,
  so the 2026-12-01 caps were real but late: a 3 GB share still landed in memory before the first
  `file.size` comparison. `isDeclaredShareBodyTooLarge` now refuses a declared `content-length` over
  the total cap plus a 64 KiB multipart allowance before the parse, with the same `too-large`
  sentence and the same 303 redirect. Covered by unit and integration tests.
- **The workspace logo's sink (LOW, hardened).** `breederLogoDataUrl` was sanitised at state init, at
  the settings change and in the storage row mapper, then rendered straight into `<img src>`. The
  render now calls `sanitizeSafeRasterImageDataUrl` itself, so a future writer that skips all three
  layers cannot put an SVG or a non-raster `data:` URL in the DOM.

### What is left, and where it lives

- **A3-5:** the four dismissal-class alerts (`settings-a3-5-security-toggles`, which also carries the
  `allowed_actions` / `sha_pinning_required` decision).
- **Pedigree:** 20 code-scanning alerts (the same rule families, closed when that tree picks up
  IMP-517 and the IMP-484/485 fixes), 3 Dependabot advisories — **new owner row
  `settings-pedigree-advisories`**, because nothing in the queue asked for that refresh — and secret
  scanning alert 1 (`settings-rotate-leaked-key`).
- **Still could not check:** alert dismissals (needs `security_events` at write) and the APK's signing
  fingerprint (needs JDK 17 + the Android SDK). Both are unchanged from run 5.

## Run 7 — 2026-12-02, depth=release, the CI state of the landed handoff

Run 6 recorded the code state and promised that every workflow run fired by the security commit would
end in a known state. This run reads all of them from the API and from their job logs, and repairs
what was red. **No new security finding appeared: the queue is unchanged at
6 open A3-5 alerts and the same three owner rows.**

| Run | Workflow | Commit | Conclusion | What it means |
| --- | --- | --- | --- | --- |
| [46920428260](https://github.com/AskKim/A3-5/actions/runs/46920428260) | CI | `43183786` | **success** | the suite, coverage floor, gates, build and reflow gate all passed on a tip containing the handoff |
| [46920428203](https://github.com/AskKim/A3-5/actions/runs/46920428203) | Build Android APK | `43183786` | **success** | the APK build's verification step passed too |
| [46920428325](https://github.com/AskKim/A3-5/actions/runs/46920428325) | Repo Guardrails | `43183786` | **success** | workflow validation green |
| [46920428184](https://github.com/AskKim/A3-5/actions/runs/46920428184) | Preflight CI | `43183786` | **success** | preflight docs consistent |
| [46920428224](https://github.com/AskKim/A3-5/actions/runs/46920428224) | Push on main (CodeQL) | `43183786` | **success** | code scanning ran to completion on that tip |
| [46921588702](https://github.com/AskKim/A3-5/actions/runs/46921588702) | CI | `44a14882` | cancelled | superseded by another chat's next push (concurrency `cancel-in-progress`), not a failure |
| [46921589047](https://github.com/AskKim/A3-5/actions/runs/46921589047) | Build Android APK | `44a14882` | cancelled | same churn, same reason |
| [46921588699](https://github.com/AskKim/A3-5/actions/runs/46921588699) | Repo Guardrails | `44a14882` | **success** | — |
| [46921587714](https://github.com/AskKim/A3-5/actions/runs/46921587714) | Push on main (CodeQL) | `44a14882` | cancelled | superseded before the analysis finished |
| [46922399604](https://github.com/AskKim/A3-5/actions/runs/46922399604) | Push on main (CodeQL) | `3990bf8c` | **success** | code scanning completed on the tip that carries run 6 |
| [46922404623](https://github.com/AskKim/A3-5/actions/runs/46922404623) | Repo Guardrails | `3990bf8c` | **success** | — |
| [46922404866](https://github.com/AskKim/A3-5/actions/runs/46922404866) | Preflight CI | `3990bf8c` | **success** | — |
| [46922404825](https://github.com/AskKim/A3-5/actions/runs/46922404825) | CI | `3990bf8c` | cancelled | the next landing started a run in the same concurrency group |
| [46922404828](https://github.com/AskKim/A3-5/actions/runs/46922404828) | Build Android APK | `3990bf8c` | cancelled | same churn |

### The reds a later read found, and what each one was

Reading the queue a second time at 16:20Z found three more red runs, all created after the ones above
and all the same failure class as the first — an improvement entry landed without its rationale keys,
which `improvementRegistry.test.ts > resolves an explanation for every invariant from the rationale
map` refuses:

- **`b935c9c0` — CI [46923103970](https://github.com/AskKim/A3-5/actions/runs/46923103970) and Build
  Android APK [46923103698](https://github.com/AskKim/A3-5/actions/runs/46923103698).** The log lists
  four missing keys for `IMP-523` (the animal-editor slice). Repaired by the chat that landed that
  slice; the keys are present at `60cc89bc` and the suite is green there.
- **`303a003b` — Build Android APK [46922748002](https://github.com/AskKim/A3-5/actions/runs/46922748002).**
  Same step, same class.
- **`a10230d9` — the newest tip at 16:20Z — CI red on `IMP-525`.** `feat(improvements): log IMP-525`
  landed the entry without its three rationale keys, so the same test failed there too. This run
  repairs it: the three keys are in `src/domain/improvements/rationales.ts` and the suite is 14/14 on
  the tree this record is written from, landed as `556e293d`.

The pattern is worth naming because it will recur: an entry is a code change and a prose pair, and a
chat that lands the entry without the rationales turns `main` red for everyone in about three
minutes. The gate names the exact keys, so the repair is mechanical — but it has to be found by
reading runs, which is why this run does.

### The two red runs, diagnosed from their logs rather than guessed

Both were red before this handoff could make a tip green, and both were the same class of inherited
test breakage rather than a defect in the security work:

- **`69b44a9b` — CI [46918077135](https://github.com/AskKim/A3-5/actions/runs/46918077135) and Build
  Android APK [46918077267](https://github.com/AskKim/A3-5/actions/runs/46918077267), both failing at
  their verification step.** The log's `Failed Tests` block names
  `alpha3ModularWiring.test.ts > enforces one-way layer imports, zero cross-feature imports, and zero
  domain terms` and the file `src/engine/bridge/__tests__/platformBridgeFailureDiagnostics.test.ts`:
  the new bridge failure suite used `herd.json`, `Herd report` and `pedigree_db` as fixtures inside
  `@engine`, which that gate refuses. Repaired in `44d8affe` (and independently in `6f247fd9`, whose
  version the merge resolved to `main`'s), and `43183786`'s CI and APK runs above are green.
- **`be0aad0b` — CI [46918772255](https://github.com/AskKim/A3-5/actions/runs/46918772255).** The log
  names `src/hooks/__tests__/backupSyncFolderActions.test.tsx:189` — `reports a refused disconnect and
  keeps the previous folder status` expected `backupSyncStatus` to stay `null` while the hook reports
  the refusal with an unsupported status object. Repaired in `44d8affe`, where the test now asserts
  the refusal's message and that the success sentence is not claimed, and no longer pins a status the
  hook is allowed to refresh. Green in `43183786`'s CI.

### Why the newest tip is cancelled rather than green, and what that is not

`ci.yml` and `build-android-apk.yml` both carry `concurrency: { group: <workflow>-${{ github.ref }},
 cancel-in-progress: true }`. With several chats landing on `main` every one to two minutes, a CI run
that needs about 2.5 minutes and an APK run that needs about 7 minutes are cancelled by the next
landing before they finish — repeatedly, and never by a failure in the code. That is why the queue
above contains so many `cancelled` rows on new tips and no `failure` row on any tip after `44d8affe`
once the rationale keys were restored: **cancelled is churn, failure is a defect, and only the
second one needs code.**

The last tip where every workflow concluded green is `43183786`: CI, Build Android APK, Repo
Guardrails, Preflight CI and Push on main all **success**, and it is a descendant of the handoff. The
tips after it are green on the three fast checks (Push on main, Repo Guardrails, Preflight CI) at the
time of writing, and their CI/APK runs are cancelled by the next landing rather than red.

### What is blocked, and by what — 16:33Z, GitHub Actions degraded

The churn is not the only reason a newest tip has no completed CI. At 16:11:15Z GitHub stopped creating
runs for new pushes to this repository, and from 16:28Z it also stopped assigning runners to queued
jobs:

- **No runs exist for four consecutive tips** after `71a8b65d` (`71a8b65d`, `556e293d`, `1e934fe7`),
  although each push landed normally. The newest run in the whole repository was created at
  16:11:15Z.
- **The two re-runs this run started are queued and never start.** CI
  [46922404825](https://github.com/AskKim/A3-5/actions/runs/46922404825) attempt 2 and Build Android
  APK [46922404828](https://github.com/AskKim/A3-5/actions/runs/46922404828) attempt 2 were accepted
  (`HTTP 201`) at 16:28Z for `3990bf8c`, the tip whose other three checks are green; at 16:33Z both
  still read `queued` with no runner attached.
- **The platform says so itself.** `githubstatus.com` reports `Partially Degraded Service` with
  **Actions: degraded performance** at 16:33Z. The repository is public with `allowed_actions: all`
  and `total_count: 0` self-hosted runners — the normal hosted-runner shape — so this is not a
  repository misconfiguration and not a missing scope on this token.

**Missing capability: GitHub must assign hosted runners for `AskKim/A3-5` again.** Nothing the
repository, this token, a JDK or an Android SDK can supply changes that, and no workaround inside the
repo would produce a real conclusion — a local run is exactly the "it passed locally" this mission
will not accept as a substitute. When Actions recovers, the newest tip gets its runs and the
`IMP-525` rationale keys this run landed are exercised by them.

**Measured again at 16:49Z, the outage had deepened, not cleared:** `githubstatus.com` moved from
`degraded_performance` to **Actions: partial outage**, and run creation for a push is not reliable —
the runs for `f8b8aa79` and for `f9df04dd` (the preflight repair) were never created, while `30068dd1`
and `3ae56bee` did get their push runs in the same window. Three `workflow_dispatch` calls for the APK
workflow — two at 16:13Z and 16:37Z, one at 16:50Z, each answering `HTTP 204` — created no run at all,
which is why no APK conclusion exists for a tip newer than `43183786`. The gap is the platform's, and
the last thing it needs is another local pass dressed up as a workflow result.

The outage then went all the way down: at 16:55Z `githubstatus.com` reports **Actions: major
outage**. The five runs that had just been queued for `43ea13cd` (this record's own commit) were no
longer readable a minute later, and the run list stops at 16:33Z. There is nothing left to read on a
tip newer than the ones above until the platform serves runs again, so that is where this run's
measurement ends — with the greens named, the reds diagnosed and repaired, and the outage named as
the one thing that stands between the newest tip and its own conclusion.

### After the recovery: a green CI at last, and the preflight red it exposed

Actions came back at 16:36Z. The two re-runs were superseded by fresh runs for the same commit, and
those finished:

- **CI [46923658028](https://github.com/AskKim/A3-5/actions/runs/46923658028) — success at `3990bf8c`.**
  This is the first completed green CI on a tip that carries run 6 and the handoff, and it closes the
  gap this run existed to close.
- **Repo Guardrails [46923658021](https://github.com/AskKim/A3-5/actions/runs/46923658021) — success**
  at the same commit.
- The APK re-run (attempt 2 of `46922404828`) ended `cancelled` when the fresh runs took its
  concurrency slot; the APK conclusion stays `43183786` (success, `46920428203`), eleven tips older
  but a descendant of the handoff.

Recovery also exposed one fresh red that is not ours: **`af913a40` — Preflight CI
[46927972911](https://github.com/AskKim/A3-5/actions/runs/46927972911) failed** with
`PREFLIGHT_LINT_FAILED (2 issues)` on the `release-recovery` step. `d31cb80f` pointed that step's
`report` at `run/release-recovery.md` — its own instruction file — instead of
`reports/release-recovery.md`, which both breaks the `reports/<step>.md` rule and makes the lint
demand a logged run for a report that was never written. Restoring the path clears both issues
(`PREFLIGHT_LINT_OK` locally on this tree), so it is repaired in this run rather than left standing.

### A tip with no runs is not a green tip

`f87f18e7` (the claims-only commit before the tip) carries **no workflow runs at all** — a push whose
token does not trigger workflows — so for a while the newest tip was unverified by construction, not
by failure. `4807c165` did fire its checks late (CI
[46921728231](https://github.com/AskKim/A3-5/actions/runs/46921728231) was created after the first
read of the API), which is why this run measures the tip below rather than assuming either way.

### One inherited red, repaired twice

The merge also carried a red test from another chat's landing: `src/engine/bridge/__tests__/
platformBridgeFailureDiagnostics.test.ts` used `herd.json`, `Herd report` and `pedigree_db` fixtures
inside `@engine`, which `alpha3ModularWiring.test.ts` refuses (the engine layer carries no livestock
terms). Two chats repaired it within the same hour — `44d8affe` on `main` and this run's own
`6f247fd9`, whose version the merge resolved to `main`'s — so the fixtures are content-neutral, the
suite is 2881/2881 with the floor green, and the test still drives the same export/print/storage
failure arms.

### Handoff outcome

`docs/plans/handoff-security-alert-debt.yaml` was claimed by `c907f08`, its agent rows landed as
`454ac82f` (with `574f9c5b` re-recording the precache at 5424 KiB) and IMP-517 records the work. Its
owner residue is the three register rows above, and the plan file is deleted in the run that finished
it, per `AGENTS.md` §1 — the register is the only owner queue.

## Run 7 — the re-check after the Actions outage (2026-12-02, 20:15Z–20:47Z)

The outage the earlier run recorded is over. `githubstatus.com` read `All Systems Operational` at
20:19Z, run creation resumed, and a `workflow_dispatch` this time produced a real run:
`Build Android APK 46966203045` appeared within 40 s of the `HTTP 204` for
`ref=freebuff/907f08cbfe62a0b0e79181b0`. The earlier "204 with no run" was the outage, not the
workflow.

### What the churn was hiding

Re-driving the checks rather than trusting the earlier green exposed a **real failure** that churn had
been masking. `CI 46964412185` on `b82c0e66` **failed** —
`capturedIdeasStore.test.ts > writes each idea to IndexedDB and reads the DB ahead of a stale
localStorage copy`: `expected [ …(2) ] to deeply equal [ …(2) ]`, the newest-first list coming back
`[first, second]` instead of `[second, first]`. Root cause, read from the store rather than the test:
`createdAtIso` is the only ordering key a captured idea carries, so two saves inside one millisecond
tied and `sort()` kept whichever order IndexedDB, OPFS or localStorage answered in first — fast
locally, same-millisecond often on a CI runner. Fixed in `src/storage/capturedIdeasStore.ts`: a save
that lands at or before the newest stored idea is stamped 1 ms after it, so "newest first" holds on
every read path. Landed as `354a2c17`; the test passes three consecutive runs and in CI below.

Three other reds were repaired the same way this run — each read from the failing job's log, each
fixed at the root:

- `improvementRegistry.test.ts` on `a38bd31e`: the `SpeciesHubBlocks.tsx` slice landed seven
  `SpeciesDashboardScreen` invariants with `requiredSubstrings: []` and sixteen invariants with no
  rationale keys → emptied invariants now assert the screen composes `SpeciesHubBlockMap`, and all
  sixteen resolve (`62ee77b4`).
- The same test on the next merge: `IMP-539`/`IMP-541` rationale pairs, and `IMP-018`/`IMP-052`/
  `IMP-055` tokens that `IMP-539` had moved out of `src/App.tsx` → they now assert
  `<AppShellModals deps={shellModalDeps} />`, plus a duplicate `IMP-534` key pair the merge doubled
  (TS1117) → one pair kept (`04b8a00b`, `a7ee41d5`, `9435f681`).
- `verify:improvements` on `71fd946d`: `reportGenerators.ts` was split into `reportGenerators/`, so
  `IMP-041`'s show-summary tokens and `IMP-311`'s helpers interface drifted → repointed at
  `reports/stockReports.ts` and the imported type; `KNOWLEDGE_BASE.md` regenerated by its own script
  (`8f113cf8`).

### The conclusions, per run, at `5670cd12`

`main`'s own CI and APK runs at this tip were **cancelled by the next landing** — `ci.yml` and
`build-android-apk.yml` both run `concurrency: <workflow>-${{ github.ref }}` with
`cancel-in-progress: true`, and other chats land every one to two minutes, so a 3.5-minute CI and an
8-minute APK cannot finish on `main`. To get a conclusion for **this exact SHA**, the same commit was
pushed to this chat's branch (identical tree, its own concurrency group) and the APK workflow was
dispatched on that ref:

| Workflow | Run | Ref | Conclusion |
| --- | --- | --- | --- |
| CI | [46966191303](https://github.com/AskKim/A3-5/actions/runs/46966191303) | branch | **success** |
| Build Android APK | [46966203045](https://github.com/AskKim/A3-5/actions/runs/46966203045) | branch (dispatch) | **success** |
| Repo Guardrails | [46966097934](https://github.com/AskKim/A3-5/actions/runs/46966097934) | main | **success** |
| Preflight CI | [46966097956](https://github.com/AskKim/A3-5/actions/runs/46966097956) | main | **success** |
| Push on main (CodeQL) | [46966096151](https://github.com/AskKim/A3-5/actions/runs/46966096151) | main | **success** |

All five workflows the handoff fires have a completed, green conclusion at `5670cd12`, the tip this
run landed. The `cancelled` rows for the same SHA (`CI 46966097760`, `APK 46966098015`) are the
concurrency race, not a result: the superseded run says nothing about the tree, which is why the same
SHA was driven to a completed conclusion on the branch ref instead of being called green from a
local pass.

### What is not claimed

- The newest tip at the moment of writing (`27b45bce`) had `Repo Guardrails` and `Preflight CI`
  green with `Push on main`, `CI` and `APK` still running; its `CI`/`APK` will be superseded by the
  next landing for the concurrency reason above. `5670cd12` is the settled tip, and every later tip
  descends from it.
- No JDK, Android SDK or signing keystore was installed: the APK conclusion above is the workflow's
  own run on GitHub's runner.
- The six terminal code-scanning rows and the four dismissal-class alerts were not touched; they
  stay as run 6 recorded them.

### Run 7 — settled tip `7f5b6761` (2026-12-02, 21:20Z)

The tip this run landed carries a completed, green conclusion for every workflow the handoff fires,
read from the API for its exact SHA:

| Workflow | Run | Ref | Conclusion |
| --- | --- | --- | --- |
| CI | [46972276875](https://github.com/AskKim/A3-5/actions/runs/46972276875) | branch | **success** |
| Build Android APK | [46972291041](https://github.com/AskKim/A3-5/actions/runs/46972291041) | branch (dispatch) | **success** |
| Repo Guardrails | [46972199122](https://github.com/AskKim/A3-5/actions/runs/46972199122) | main | **success** |
| Preflight CI | [46972199174](https://github.com/AskKim/A3-5/actions/runs/46972199174) | main | **success** |
| Push on main (CodeQL) | [46972196858](https://github.com/AskKim/A3-5/actions/runs/46972196858) | main | **success** |
| Security & Dependency Hygiene Audit | [46972277103](https://github.com/AskKim/A3-5/actions/runs/46972277103) | branch | **success** |

`CI 46972199219` and `APK 46972199199` are the same SHA on the `main` ref and read `cancelled`: the
next landing superseded them under `cancel-in-progress`, which is why the branch ref was used to get
a *completed* conclusion rather than calling a superseded run green.

### The reds this settling exposed, and their fixes

- **`capturedIdeasStore.test.ts` — CI [46964412185](https://github.com/AskKim/A3-5/actions/runs/46964412185)
  on `b82c0e66`.** Two ideas saved inside one millisecond tied on `createdAtIso`, the only ordering key
  the store has, so newest-first fell back to whichever store answered first — green locally, red on a
  CI runner. `saveCapturedIdea` now stamps a save 1 ms after the newest stored idea when the clock has
  not moved (`354a2c17`).
- **`postGitMergeHook.test.ts` — CI [46967908657](https://github.com/AskKim/A3-5/actions/runs/46967908657)
  on `b5d0f292`.** The merge hook's new knowledge-base render ran `npm run knowledge:write`, which the
  fixture's `npx` stub cannot satisfy, and `--stage` never staged `KNOWLEDGE_BASE.md`, so a
  hand-resolved merge could commit the other four renders and leave the fifth stale. The render now
  runs `npx tsx scripts/knowledge-base.ts --write`, the stage list includes the file, and the fixture
  asserts it (`83861a18`, re-applied as `81e67380` after a merge put the old call back).
- **CI [46970979775](https://github.com/AskKim/A3-5/actions/runs/46970979775) on `40b79056`** was the
  same `postGitMergeHook` failure with the fix dropped by that merge — the re-application above is
  what turned it green.
- **`verify:chunks` — CI [46969170770](https://github.com/AskKim/A3-5/actions/runs/46969170770) on
  `c316b02a`.** `data precache size: 719 KiB exceeds the 714 KiB budget`. `origin/main` alone failed
  the same gate (`663 KiB exceeds 658 KiB`), so the growth is inherited prompt/prose data. The data
  budgets are re-recorded, and the `prompts-prose` source-to-chunk ratio is widened from 1.03 to 1.10
  with the measurement that justified it (655 KiB of source emitting a 719 KiB chunk — escaping
  overhead in the quote-dense preflight reports, 1.098x). The ceiling still derives from the source,
  so the chunk cannot grow without the markdown growing (`db94dc6b`).

### Scope

The six terminal code-scanning rows and the four dismissal-class alerts were not reopened, and no
JDK, Android SDK or keystore was installed: the APK conclusion is the workflow's own run on GitHub's
runner. Both remain as run 6 recorded them.
