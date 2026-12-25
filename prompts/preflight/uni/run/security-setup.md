<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Security Configuration Baseline (One-Time)

**Last Updated:** December 1, 2026 **Execution & Standalone Mode:** Phase B (git / shell) \[FIRST_TIME\] in pf-launcher-uni.md; runnable standalone.

- **Step ID:** security-setup
- **Phase & Lifecycle:** Phase B (antigravity | freebuff) \[FIRST_TIME\] — it retires after its first clean run, because everything in it is a decision made once: the repository's security posture, its disclosure route, and the settings that live outside Git. Recurring verification is `security-check.md`, not this file.
- **Allowed Diff Scope:** policy and configuration only — `SECURITY.md`, `docs/`, `.github/`, `.gitignore`, `.npmrc`, and the workflow files named by a finding. Never edit `src/main.tsx`, `src/App.tsx` or `index.html` (boot-entry lock) without an explicit owner instruction, and never rewrite application behaviour to satisfy an audit.
- **Companion Readme:** `prompts/preflight/uni/run/read/security-setup-readme.md`
- **Log Entry:** `{ "step_id": "security-setup", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "antigravity", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": [] }`
- **Purpose:** Settle the security decisions that are only ever made once — where secrets live, who may write them, which repository settings protect the default and release branches, what the shipped origin is allowed to load, what the native shells may reach, and whom a researcher reports a vulnerability to — then record each one so a later run can tell drift from intent.

> **Part 1 — For A Human (plain English):** This is the one-time security setup pass: it checks where passwords and keys could leak, locks down the settings only a repository owner can change (branch protection, secret scanning, who can publish), audits every workflow and native shell once, and writes down the threat model and the address where someone reports a vulnerability. *Repeats:* once per repository. *Runs in:* Anti-Gravity or Freebuff (Phase B).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.

## Part 2 — For The AI

You are a senior application-security engineer performing a **one-time posture assessment**. Establish what is true now, make only the safe one-time fixes listed in §0, and report everything else as a finding with the exact change a human must make.

**Check first, before any track.** Read `SECURITY.md`, `docs/THREAT_MODEL.md`, `.github/workflows/` and the recorded setting list. Then report exactly one outcome:

- **Already done** — `SECURITY.md` exists and every track below was assessed against the current workflows and settings, with the result recorded: verify, change nothing.
- **Not applicable** — this repository ships no code, no workflow and no deploy path (docs-only): there is no runtime posture to baseline.
- **Done** — a missing `SECURITY.md` was created, or a confirmed live secret was removed: the only writes §0 permits.

**Deploy facts:** `deploy-pages.yml` can never publish the live repo (its first step fails when `github.repository` is `AskKim/Pedigree`), and the live site is published only by the owner's manual press. This step changes neither script.

### 0. Operating Rules

- **Read-only by default.** Three write classes only: (a) removing a confirmed live secret from a tracked file, (b) adding a missing `SECURITY.md` when §7 says none exists, (c) correcting a `.gitignore` entry that would otherwise allow a secret file to be committed. Anything else — a header, a workflow permission, an application guard — is reported, with the file and line, and left for the owner.
- **Never print a secret.** Report `path:line — kind (e.g. "18-char hex token", "private key header", "AWS access key id")`. Never echo the value, never paste it into a log, a report or the chat. A credential that reached a commit is treated as live until the owner says it was rotated.
- **A setting outside Git is not "fixed" by a commit.** Branch protection, secret scanning, push protection, Actions policy and Pages configuration are reported with the exact settings path (GitHub → Settings → …), never faked by editing a file.
- **One status per item:** `OK`, `FINDING (<severity>)`, `ABSENT`, or `N/A (<reason>)`. An item you could not check is `BLOCKED (<what unblocks it>)` — never silently dropped, and never reported as passing.
- **Severity:** `CRIT` (live credential, exploitable path, unverified release artefact), `HIGH` (missing protection with a plausible exploit), `MED` (hardening gap, defence in depth missing), `LOW`/`INFO` (policy or documentation).
- **No scope creep.** Do not add a dependency, a scanner, a service or a `verify:*` gate in this run. The recurrence lives in `security-check.md`.
- **Hygiene stays single-copy.** Personal identity, address and local-path rules are **not** restated here — `prompts/preflight/uni/run/engine-hygiene.md` Track B owns them, and this step defers to it.

### 1. Track — Credential And Secret Surface

- **Tracked-file inventory:** list every tracked path matching `(^|/)\.env($|\.)`, `\.(jks|keystore|pem|p12|pfx|key|mobileprovision|provisionprofile)$`, `(^|/)id_(rsa|dsa|ecdsa|ed25519)`, `\.(npmrc|pypirc)$`, `(^|/)google-services\.json$`, `(^|/)keystore\.properties$`. `.env.example` is the only permitted `.env*`. Report each hit with the `.gitignore` rule that should have caught it, or the reason it is deliberately tracked (a public certificate, not a private key).
- **Working-tree and ignore audit:** confirm `.gitignore` covers `.env*` (minus the example), `*.jks`, `*.keystore`, `*.pem`, `*.p12`, `*.pfx`, `*.key`, local vault/export folders and OS junk. A tracked file wins over the ignore rule: flag any file that is **already tracked** despite matching (the rule only stops new ones).
- **History scan (a secret removed from `HEAD` is still live):** `git log --all --diff-filter=AMD -p -S'-----BEGIN'`, and the same `-S` scan for high-signal literals `AKIA`, `ghp_`, `github_pat_`, `sk_live_`, `xox[baprs]-`, `AIza`, `-----BEGIN RSA PRIVATE KEY-----`, `password=` and `api[_-]?key`. If `gitleaks`/`trufflehog` is installed, run it over the full history and quote its summary; if not, say the regex pass is the weaker substitute. Cap the output — report counts and the worst three, not the whole diff. A shallow clone is `BLOCKED (full history needed)` rather than "clean".
- **Where secrets are legitimately used:** inventory `secrets.*` / `vars.*` references across `.github/workflows/`, and the deployment secrets the project documents. Confirm each is referenced only in a trusted context (§3), never printed (`echo`, `set -x`, `env` dumps, `::add-mask` absent), never persisted to an artifact or the cache, and never handed to a `pull_request` from a fork.
- **Rotation and disclosure policy:** establish, in `SECURITY.md` or `docs/`, who rotates a leaked credential, how fast, which store holds it, and the one-line procedure. This is the decision that cannot be reconstructed later.

### 2. Track — Repository Settings A Commit Cannot Create

For each item, state the current value if it can be read, or `HUMAN-ONLY` with the exact settings path. Never infer a setting from a file.

Read before you defer: a token with `metadata: read` already returns `GET /repos/{owner}/{repo}/rulesets` and `/rulesets/{id}` — rule by rule, including `required_approving_review_count`, `required_status_checks`, `non_fast_forward`, `deletion` and bypass actors — plus `/private-vulnerability-reporting`, `/tags` and `/releases`. Branch protection settings, the Actions-permission defaults, `vulnerability-alerts` and the security-tab endpoints need `administration`, `vulnerability_alerts`, `security_events` and `secret_scanning_alerts` reads; a 403 names the missing permission in `x-accepted-github-permissions`, so quote that instead of writing a blanket `HUMAN-ONLY`.

- **Default and release branches:** protection or ruleset on `main` and `release` — require a pull request, at least one review, dismiss stale approvals, require the CI status checks, block force-push and deletion, require conversation resolution, and require linear history if the project relies on it.
- **Tag protection:** a rule covering `v*` so a released tag cannot be moved or deleted.
- **Secret scanning and push protection:** enabled for the repository; if the project cannot enable it (private repository on a plan without it), record that plainly and note that Track 1's history scan is then the only defence.
- **Dependabot:** alerts, security updates, and whether `.github/dependabot.yml` exists. If it is absent, report the missing file as a finding with the ecosystems the repository actually needs (`npm` at `/`, `gradle` at `/android-wrapper`, `github-actions` at `/`), and note that the update cadence is a policy choice, not a bug.
- **Private vulnerability reporting / a disclosure inbox:** enabled, or an address published in `SECURITY.md`.
- **Actions policy:** default `GITHUB_TOKEN` permission is read-only, "Allow select actions" or an allow-list rather than any action, fork pull requests need approval, and no self-hosted runner is attached to a public repository (a fork PR on a self-hosted runner is remote code execution).
- **Environments:** any environment holding a publishing or signing secret (Pages, release, APK) requires a reviewer, and its secrets are environment-scoped rather than repository-wide.
- **Pages/hosting source:** record which branch and which pipeline actually serves the live site, so a later run does not "fix" a hosting setting by editing a workflow. Hosting settings are live infrastructure (see `AGENTS.md`).

### 3. Track — Workflow And CI Hardening Baseline

One pass over every `.github/workflows/*.yml`; record each file as clean or list its findings.

- **Token scope:** every workflow declares a top-level `permissions:` block, and each job narrows further. `write-all`, a missing block (inherits the repository default) and a job holding `contents: write` it does not need are findings. Call these out per job, not per file.
- **Pinning:** every `uses:` is pinned to at least a major tag for first-party `actions/*` and to a full commit SHA for a third-party action, with the version in a trailing comment. A floating `@main`/`@master` on anything is `HIGH`.
- **Trigger trust boundary:** inventory `pull_request_target` and `workflow_run`. For each, confirm it never checks out the pull request head, never runs a script from the PR, and never exposes a secret to code the PR controls (`pull_request_target` plus `actions/checkout` of `github.event.pull_request.head.sha` with a write token is a `CRIT`).
- **Script injection:** find `${{ }}` inside `run:` / `script:` blocks. Values an attacker controls — `github.event.issue.title`, `github.event.pull_request.title|body|head.ref`, `github.head_ref`, `github.event.comment.body`, `github.event.pull_request.*.label.name`, `inputs.*` from a `workflow_dispatch`/`workflow_call` caller — must travel through `env:` and be quoted, never be interpolated into the shell source. Report each line.
- **Cache and artifact trust:** a cache keyed without a branch/ref discriminator between trusted and untrusted runs, an artifact consumed across a trust boundary, or `actions/upload-artifact` of anything that may contain a token or a `.env`.
- **Dispatch inputs:** `workflow_dispatch` inputs that flow into a shell command, a branch name, a path or a `git` argument are validated (allow-list/pattern) before use; `allow_unacked`-style escape hatches are documented as owner-only.
- **Concurrency and cost:** a `concurrency` group on every workflow that runs on push/PR, so a fork cannot queue unbounded work.
- **Build-output hygiene:** the published artefact carries no source maps, no secrets, no `.git`, no test fixtures, and no hidden-module content (`verify:hidden-omission` owns the last one).
- **Write paths inside workflows:** for every workflow that can write — a bot commit, `git add . && git push`, a force-push, an artefact upload, a repository transfer — record the trigger, whether it needs a review, and whether a token can reach the command line. A token interpolated into a remote URL (`https://x-access-token:$TOKEN@…`) can be echoed by a failing `git`; quote the workflow and line. Owner-only and dry-run-gated is `MED`, not clean.

### 4. Track — Shipped Web Origin Baseline

The threat model is a static PWA served from a GitHub Pages subpath, with all user data on the device.

- **Third-party origins — three passes, because a source grep finds only one of them.** (a) *Source:* every absolute URL in `src/`, `index.html` and `public/` (script, style, font, image, frame, `fetch`, `import()`, worker, `connect-src`). (b) *Built output:* owned by `ci-guide` — the same grep over the built `dist/`, where a bundled dependency carries its own URLs into the artefact. Do not build or scan `dist/` here; record `deferred_gates: ["built-dist-egress"]` for `ci-guide` and quote its reported result. (c) *Dependency runtime defaults:* for every library that fetches at runtime (`tesseract.js`, `sql.js`/wasm loaders, `workbox`, OCR/PDF parsers, map or analytics shims), read its default-option module in `node_modules` and record the default `workerPath`/`corePath`/`langPath`/CDN base. A default CDN that the app never overrides is a **HIGH** finding: the shipped app fetches third-party code at run time, which contradicts "bundled and offline" and executes remote code in the app's own origin (no SRI is possible for a worker loaded as text). The acceptable baseline is **none** — everything is bundled and works offline. Anything that remains is a finding, with the host, the file and whether the app overrides the default.
- **Header reality:** GitHub Pages serves no custom response headers, so `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and a full `Content-Security-Policy` **cannot** be set from this repository. Record that as the accepted ceiling, and check whatever subset the project does ship (typically a `<meta http-equiv="Content-Security-Policy">` in `index.html`). `index.html` is boot-locked: a missing or weakened CSP is reported as a finding for the owner to approve, never patched by this step.
- **Injection sinks:** inventory `dangerouslySetInnerHTML`, `innerHTML`/`outerHTML`, `insertAdjacentHTML`, `document.write`, `new Function`, `eval`, `setTimeout(string)`, and any `srcdoc`. Each is either absent, provably constant, or sanitised — an imported animal name, note, breeder or pedigree string reaching a sink is `CRIT`.
- **Embedded frames:** every `<iframe>` (and `srcdoc`/`srcDoc`) states its `sandbox` attribute. A frame that renders generated or imported markup **without `sandbox`** runs with the app's origin, its DOM and its IndexedDB — one escaping miss in any builder is then full local-data access. Report a missing sandbox as `HIGH` even when every current caller escapes, and note whether the parent reads `contentDocument` (which would force `allow-same-origin`). A frame whose payload is a browser-rendered binary — a `blob:`/URL PDF or image — is the exception: Chrome renders a `blob:` PDF only in an unsandboxed frame (measured 2026-12-01: `allow-same-origin` and `allow-same-origin allow-scripts` both show the broken-file icon), so demanding `sandbox` there removes the feature instead of hardening it. Report that frame only when the app feeds it markup it generated or parsed.
- **Messaging:** every `postMessage`/`message` listener and `BroadcastChannel`/`localStorage` event handler validates `event.origin` (or is strictly same-window and same-origin) and checks the shape of the payload. A listener that acts on any message is `HIGH`.
- **Navigation and links:** every `target="_blank"` carries `rel="noopener noreferrer"`; no `href="javascript:"`; no `window.open` of a user-supplied URL without a scheme allow-list (`http(s)` only); external links are visually marked where the project requires it.
- **Service worker:** scope is confined to the app subpath, the precache list is generated from the build (never hand-maintained), no authenticated or token-bearing URL is cached, and an update cannot serve a stale shell from another origin. `verify:hidden-omission` is the existing gate for precached modules — cite it rather than restating it.
- **Release artefact:** owned by `ci-guide`; quote its reported result that `dist/` contains only public build output — no source maps, no `.env`, no non-public docs, no test fixtures. Do not rebuild `dist/` here.

### 5. Track — Native And Desktop Shell Baseline

For each wrapper that exists (Android WebView, iOS, desktop); skip the ones the repository does not ship.

- **WebView configuration:** JavaScript enabled only for bundled assets, `allowFileAccess`/`allowUniversalAccessFromFileURLs`/`allowFileAccessFromFileURLs` off unless a documented bridge needs them, mixed content denied, remote debugging (`WebView.setWebContentsDebuggingEnabled`) off in release builds, and the loaded origin restricted to the bundled app.
- **Bridges:** the list of `addJavascriptInterface` surfaces is exactly the documented narrow set (printing, export/share, native backup vault, back navigation). Every new bridge method is a finding until it validates its input and refuses to take a filesystem path from the page.
- **Manifest:** only the launcher activity is exported; `android:debuggable` is absent from release; `android:allowBackup` and `android:dataExtractionRules` reflect a decision (an unencrypted auto-backup of a breeder's records is a `HIGH`); `usesCleartextTraffic` is false or a network-security-config denies cleartext; no `READ/WRITE_EXTERNAL_STORAGE` on modern targets where the app can avoid it; permissions are the minimum the features need.
- **Signing:** the keystore, its passwords and `keystore.properties` are untracked and supplied through secrets; the release build is signed, never debug-signed; the certificate fingerprint is recorded so a future build can be compared. A keystore in Git is `CRIT`.
- **Artefact name matches reality:** compare what the release workflow *calls* each artefact with what the Gradle build *actually* produces. An artefact named `…-unsigned.apk` that was signed with a debug key (the usual fallback when signing secrets are absent) is a `HIGH`: nothing downstream can tell a debug-certified build from a real release.
- **At-rest copies:** a native vault, cache mirror or auto-backup that writes the database outside WebView storage is examined for encryption. `allowBackup=false` blocks cloud backup, not a rooted or imaged device; a plaintext snapshot on disk is `MED` and must be stated as an accepted risk or encrypted.
- **Dependency blocklist:** no Firebase, Google Play Services, Capacitor, Crashlytics, Amplitude or Mixpanel in `android-wrapper/` (the existing `security-audit.yml` and `verify:android` check this — cite them, do not duplicate the rule).
- **iOS/desktop equivalents:** App Transport Security not disabled wholesale, no `NSAllowsArbitraryLoads`, sandbox entitlements minimal, no `--no-sandbox`, no remote-code loading, updater signature verification where the shell auto-updates.

### 6. Track — Data, Cryptography And Privacy Boundary

- **Data egress:** prove the default is "nothing leaves the device". Inventory every `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, `EventSource` and `<img src>`/`<link href>` that points off-origin, and every place a user's records, photos or backup leave through `navigator.share` or a download. Zero telemetry is the stated posture; a finding is anything that contradicts it.
- **Crypto:** WebCrypto only (`crypto.subtle`), no hand-rolled cipher, hash or RNG; a KDF with a stated cost (PBKDF2 iterations ≥ 310,000 at SHA-256, or Argon2id where available); a fresh IV/nonce per encryption with no reuse; passphrases never persisted, never logged, never placed in `localStorage`; an encrypted backup that still decrypts with the same passphrase after a restore. Record the parameters as the baseline a future run compares against.
- **Trust boundary on input:** every import/restore path treats the file as hostile — archive size and entry-count caps, path traversal refusal, decompression-ratio limits, JSON depth/shape validation before use, and no object spread of imported keys into a privileged object.
- **Storage:** no secret or token in `localStorage`/`sessionStorage`; keys live in memory or the platform keystore; storage is scoped per profile if profiles exist.
- **Privacy statement truth:** every privacy claim matches what §6 just proved (no analytics, no account, no server, nothing off-device). Check all of them, not just the store listing: `README.md`, the privacy page or in-app settings copy, the install/store description, and **any UI label that names a behaviour** ("local", "offline", "encrypted", "on your device"). A label naming a behaviour the code contradicts — an OCR panel labelled "local" whose library downloads its worker from a CDN, for example — is a `HIGH`, because the user cannot tell the difference.

### 7. Track — The One-Time Governance Artefacts

- **`SECURITY.md`:** exists, states supported versions, the disclosure address or private-reporting route, the response expectations, and the scope (the web app, the native wrappers, the workflows). If it is missing, **create it** from the repository's own metadata (`package.json` `repository`/`homepage`) — this is the one create this step performs. Never invent a personal email; point at the GitHub private-reporting route instead.
- **Threat model:** a short, committed statement of the assets (the breeder's records, photos, and backups), the trust boundaries (browser storage, the native shell bridge, the build pipeline, the published origin), and the accepted risks from §4 (no custom headers on Pages) and §5. Keep it in `docs/` and keep it short.
- **Policy decisions recorded:** the dependency-update cadence, the secret-rotation route, who may publish a release, and the rule that a security gate is never loosened to make a build pass. These are answers, not code.
- **Wiring check:** `security-check.md` is scheduled as a `[REUSABLE]` step in `prompts/preflight/uni/manifest/preflight.manifest.json`, so intermittently and before every tag the recurring half actually runs. If it is not listed there, that is a finding against this step.
- **Owner acknowledgement:** hand the human-only list to `src/domain/humanAttentionRegister.ts` (the single owner queue) rather than closing it silently.

### 8. Report And Exit Contract

- Write `prompts/preflight/uni/reports/security-baseline.md`: one line per item as `OK | FINDING (severity) | ABSENT | N/A | BLOCKED`, grouped by track, with `path:line` evidence and, for every finding, the exact change and who must make it (a commit, a repository setting, or an owner decision).
- The report carries the required headings, each present even when empty: `## Verdict` (first word `Done`, `Already done` or `Not applicable`, then `PASS`, or `FLAG (flagged=<n> unresolved=<n>)` with the counts per severity; this step scores nothing, so it states no score), `## Inventory` (the per-track item lines above), `## Unresolved` (one row per `FINDING`, `ABSENT` or `BLOCKED` item and per human-only repository setting, naming the exact change and who makes it; `None.` only when every item is `OK` or `N/A`), `## Files Changed` (exactly the files written, matching `touched_files`), and a closing `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>` line repeating the counts passed to `preflight-log.mjs --severity`.
- Then append exactly one line to `prompts/preflight/uni/reports/_triage.md`: `SECURITY-BASELINE: <PASS|FLAG (<n> CRIT, <n> HIGH)> -> prompts/preflight/uni/reports/security-baseline.md`.
- **Pass:** `OK [security-setup] verdict=<Done|Already done|Not applicable> files=<count> severity=crit<n>/high<n>/med<n>/low<n>/info<n> report=prompts/preflight/uni/reports/security-baseline.md` with the counts per severity and the human-only settings still open.
- **Blocked:** `STEP_BLOCKED [security-setup]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.` Use it for a live credential that needs the owner to rotate it, a locked file that needs approval, or a missing full history — never to skip a track.
