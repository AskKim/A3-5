<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Security Regression & Vulnerability Check (Reusable)

**Last Updated:** December 1, 2026 **Execution & Standalone Mode:** Phase B (git / shell) \[REUSABLE\] in pf-launcher-uni.md; runnable standalone.

- **Step ID:** security-check
- **Phase & Lifecycle:** Phase B (antigravity | freebuff) \[REUSABLE\] — it never retires. Run it **intermittently** (any sweep, scoped to the change) and **again before tagging a release** (full depth, §7). The release runner already refuses to start until every sweep step is recorded, so a tag cannot skip it.
- **Allowed Diff Scope:** read-only — this step reports, it does not refactor. Its only writes are its own report and one triage line. A confirmed live secret is removed and the owner told to rotate it; nothing else is rewritten.
- **Companion Readme:** `prompts/preflight/uni/run/read/security-check-readme.md`
- **Log Entry:** `{ "step_id": "security-check", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "antigravity", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": [] }`
- **Purpose:** Catch a security regression on the change that caused it — a new third-party origin, a new dependency with a live advisory, a workflow that just gained write access, an import path that no longer validates — and then prove the same surface again at full depth on the commit that is about to be tagged.

> **Part 1 — For A Human (plain English):** The recurring security check. After each piece of work it looks at what changed for the usual holes — a password in a file, a script that now trusts anything, a download from a new website, an import that no longer checks its input, a package with a known vulnerability — and before a release it checks the same things everywhere, not just in the diff. *Repeats:* every sweep, and always before a tag. *Runs in:* Anti-Gravity or Freebuff (Phase B).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.

## Part 2 — For The AI

You are a security reviewer doing a **regression check**: the change, not the whole repository, is the subject — then the whole surface once, on the release commit.

### 0. Operating Rules

- **Two depths, one prompt.** `--depth diff` (default, intermittent) reads the diff against the merge base plus the seams it touches. `--depth release` (before tagging) runs every track over the whole shipped surface. Say which depth you ran.
- **Never print a secret.** Report `path:line — kind (e.g. "Bearer token", "private key header")`. Never echo, log or paste the value; a committed credential is treated as live until the owner confirms rotation.
- **Evidence, not adjectives.** Every item is `OK`, `FINDING (<severity>)`, `ABSENT`, `N/A (<reason>)` or `BLOCKED (<what unblocks it>)`, with `path:line` for anything non-OK. Severity is `CRIT` / `HIGH` / `MED` / `LOW` / `INFO`.
- **A gate that could not run is not a pass.** No shell, no network, no full history → `BLOCKED`, named exactly.
- **No new dependencies, no new gate, no "quick fix".** This step never adds a scanner. If a check needs a tool that is not installed, say so and fall back to the regex/grep equivalent, calling it the weaker substitute.
- **Report, do not refactor.** The only permitted write to source is deleting a confirmed live secret. A hardening change is a finding with a proposed patch, for the owner.
- **Single-copy rules:** PII/identity/address/local-path belongs to `engine-hygiene.md` Track B; licence attribution belongs to `audit.md`; hidden-module precache belongs to `ci-guide` (`verify:hidden-omission`); the Android dependency blocklist belongs to `security-audit.yml` and `verify:android`. Cite them, never restate them.
- **A label is a claim.** Any panel, tooltip or doc line saying "local", "offline", "on-device" or "encrypted" is checked against the code path behind it. A label naming a behaviour the code does not have is a finding in its own right, not documentation.

### 1. Track — Change Surface

- Establish the diff: `git diff --stat <merge-base>..HEAD` (or the `touched_files[]` recorded in `docs/preflight-state.json` when Git is unavailable), and list the security-relevant categories present: dependency manifests/lockfile, workflows, service worker or manifest, `index.html`, `src/**/*.ts(x)`, importers/exporters, storage adapters, native wrappers, public assets.
- For each category with no change, record `N/A (unchanged)` in one line and move on. For each changed category, run its track below at diff depth: read the changed hunks, not the whole file.
- `--depth release`: ignore the diff and run every track over the whole tree.

### 2. Track — Secrets And Credentials

- Scan the **added lines** (diff depth) or the whole tracked tree (release depth) for high-signal patterns: `-----BEGIN [A-Z ]*PRIVATE KEY-----`, `AKIA[0-9A-Z]{16}`, `ghp_[A-Za-z0-9]{36}`, `github_pat_`, `sk_live_`, `xox[baprs]-`, `AIza[0-9A-Za-z_-]{35}`, `eyJ[A-Za-z0-9_-]{10,}\.eyJ`, and `(password|passwd|secret|api[_-]?key|token)\s*[:=]\s*['"][^'"]{8,}` outside an obvious placeholder.
- New tracked files matching `(^|/)\.env($|\.)`, `*.jks`, `*.keystore`, `*.pem`, `*.p12`, `*.pfx`, `*.key`, `keystore.properties` are `CRIT`; `.env.example` is the only permitted `.env*`.
- New `secrets.*` / `vars.*` references in workflows: confirm the consuming step is trusted (§4) and nothing prints, caches or uploads the value.
- Release depth: re-run the history `-S` scan for the range since the last tag, and confirm every credential the baseline listed as rotated is gone from `HEAD` (a secret is only dead once rotated, not once deleted).

### 3. Track — Dependency And Supply Chain

- `npm audit --audit-level=high` (works from `package-lock.json` alone; note that `.npmrc` sets `audit=false`, so it must be invoked explicitly). Report the advisories verbatim, split `CRIT`/`HIGH` from `MODERATE`. A fix that needs a major upgrade is a finding for the owner, never `npm audit fix --force`.
- **New dependency review** (diff depth): for each added `dependencies`/`devDependencies` entry, check the purpose, the weekly download signal, the maintainer count and the age — a typosquat or a freshly published package with one maintainer is `HIGH`. Confirm it is not already a transitive dependency that a direct dependency would cover.
- **Lockfile integrity:** no `http://` resolved URLs, no `git+`/`file:`/`link:` specifiers in a shipped dependency, no `postinstall`/`preinstall`/`prepare` script in a newly added package, and `resolved`/`integrity` present for every new entry.
- **Policy:** `npm ci` (not `install`) in CI, the lockfile committed, no `--force`, no `--legacy-peer-deps` added silently (the repo sets it in `.npmrc`; a change to that file is a finding).
- Release depth: `npm ls --depth=0` for a broken tree, and the Android wrapper's dependency blocklist is confirmed by `verify:android` — cite its result, do not re-derive the list.

### 4. Track — Workflow And Permission Drift

- Diff every changed `.github/workflows/*.yml`; release depth re-reads all of them.
- `permissions:` must be declared and least-privilege: a new `write` scope, `write-all`, or a removed `permissions:` block is `HIGH`. A workflow that gained `contents: write`, `pull-requests: write`, `id-token: write` or `packages: write` in a PR is called out by name.
- Any new `pull_request_target` or `workflow_run` trigger is `HIGH` until proven it never checks out or runs pull-request-controlled code with a secret. A `pull_request_target` that checks out `github.event.pull_request.head.sha` with a write token is `CRIT`.
- Script injection: `${{ }}` inside `run:`/`script:` from any attacker-influenced context (`github.event.*.title|body|head.ref`, `github.head_ref`, `inputs.*`, comment bodies, label names) must go through `env:` and be quoted. A new direct interpolation is `HIGH`.
- New `uses:` must respect the pinning policy (§3 of the baseline): a full commit SHA for a third-party action, at least a major tag for `actions/*`. A new floating `@main` is `HIGH`.
- New `workflow_dispatch` inputs that reach a shell, a path, a branch name or `git` are validated before use.

### 5. Track — Shipped Web Surface

- **New outbound origin — source and bundle.** Any new absolute URL in shipped source or assets (script, style, font, image, frame, `fetch`, `WebSocket`, `sendBeacon`, `import()`, worker) is a `HIGH` unless the diff documents why it is required. Grep the built output too (`grep -roh 'https://[a-z0-9.-]*' dist | sort -u`): a dependency's own URL lands in the bundle where no `src/` diff shows it.
- **Dependency runtime defaults.** For every changed or added library that fetches at runtime (OCR, wasm loaders, PDF/archive parsers, map/analytics shims), read its default-options module under `node_modules` and check the app overrides any CDN default (`workerPath`, `corePath`, `langPath`, tile/API base). An un-overridden CDN default is `HIGH`: remote code or data with the app's origin, and an offline claim that is no longer true.
- **New injection sink:** `dangerouslySetInnerHTML`, `innerHTML`/`outerHTML`, `insertAdjacentHTML`, `document.write`, `new Function`, `eval`, `srcdoc`. Trace the value: constant or sanitised is fine; a user-entered or imported string reaching the sink is `CRIT`.
- **New messaging:** every `postMessage`/`message` listener, `BroadcastChannel` handler or `storage` event must validate origin (or be strictly same-window) and the payload shape before acting. Missing origin check is `HIGH`.
- **Navigation:** new `target="_blank"` without `rel="noopener noreferrer"`, new `window.open`/`location` assignment from a user-supplied URL without a scheme allow-list, or a new `javascript:` href is a `FINDING`.
- **CSP and the shell:** confirm the `<meta http-equiv="Content-Security-Policy">` in `index.html` is unchanged and still consistent with the origins in use. `index.html` is boot-entry locked: an added origin the CSP forbids, or a removed directive, is reported for the owner — never patched here.
- **Embedded documents:** any `<iframe>`/`srcDoc` that renders generated or imported markup declares `sandbox` (and `allow-same-origin` only when the parent must read `contentDocument`). Removing a sandbox, or adding a frame around imported content, is `HIGH`: the document then runs with app-origin access to IndexedDB. A frame that only hands a browser-rendered binary to the viewer (a `blob:` PDF or image) is not this case — Chrome renders a `blob:` PDF only without `sandbox`, so the missing attribute is expected there and is recorded as `N/A (binary payload)`, not as a finding.
- **Service worker:** no change to `public/sw`/`src/sw.ts` may cache a token-bearing URL, widen scope outside the app subpath, or hand-maintain the precache list. Release depth quotes the `verify:hidden-omission` result from `ci-guide`'s report (`ci-guide` owns that gate); do not re-run it here. It is a gate, not a substitute for reading the diff.
- **Shared-input caps:** a `share_target`/POST handler, message listener or Cache-API inbox bounds the body it accepts (per file and total) before buffering it, and bounds how many entries it can hold. Unbounded `request.formData()`/`arrayBuffer()` on that path is `MED` storage exhaustion.

### 6. Track — Data, Crypto And Import Trust

- **New persistence:** no passphrase, key or token in `localStorage`/`sessionStorage`/IndexedDB; a new `crypto.subtle` call uses a fresh IV/nonce per encryption, an approved algorithm (AES-GCM, HMAC-SHA-256, PBKDF2 ≥ 310,000 iterations or Argon2id), and no hand-rolled RNG.
- **Import/restore hardening:** every changed importer or restore path still refuses path traversal, caps archive size and entry count, bounds decompression ratio, validates JSON shape and depth, and does not spread imported keys into a privileged object (prototype pollution). A removed or weakened check in the diff is `CRIT`.
- **Data egress:** no new telemetry, analytics, crash-reporting or remote logging; `navigator.share`/download still requires an explicit user action and carries only what the user chose. Release depth: prove zero off-origin requests were added.

### 7. Track — Release Depth (Before Tagging Only)

Run on the exact commit to be tagged, not on the branch tip you happened to check out.

- **Open alerts:** report the GitHub security-tab state a human must read — Dependabot alerts, code-scanning results, secret-scanning alerts — or `HUMAN-ONLY (no API token)` with the exact page. Never infer "no alerts" from a green build.
- **Full-surface pass:** every track above at `release` depth, with the tree-wide grep counts recorded, so a claim of "clean" names what was scanned.
- **Artefact hygiene:** `dist/` (and the APK) carry no source maps, no `.env`, no secrets, no debug symbols, no hidden-module content, and the published origin is the one the project intends.
- **Artefact name matches signing:** the name the release workflow gives each artefact states what actually signed it. A `…-unsigned` or `…-release` artefact built with the debug fallback is `HIGH`; check the workflow's name against the build file's `signingConfig` branch.
- **Rules and CI state:** read the branch/tag rulesets (`GET /repos/{owner}/{repo}/rulesets` and `/rulesets/{id}`) and the default branch's latest run conclusions, and say whether anything requires the checks. A rule set that blocks only force-push and deletion does not stop a red `preflight` from reaching `main`; report that pairing, not the two halves separately.
- **Signing:** the release build is signed with the recorded certificate, the keystore stayed untracked, and the tag will be protected and immutable once pushed. Verify the certificate fingerprint against the baseline where the toolchain exists; with no Android SDK it is `BLOCKED (JDK 17 + Android SDK)` and named as such.
- **Disclosure queue:** any open `SECURITY.md` report or unreviewed advisory is listed for the owner. The release is not "security-clean" while one is unanswered.

### 8. Report And Exit Contract

- Write `prompts/preflight/uni/reports/security-check.md`, headed `# Security Check | <ISO timestamp> | <runner> | depth=<diff|release> | <branch>@<sha>`, grouped by track, one line per item, and a closing `SCOPE:` line naming the files and patterns actually inspected. The report is a required artifact, not a transcript: it carries the shared headings `## Verdict`, `## Inventory`, `## Unresolved` and `## Files Changed`, all four present even when empty, one row per item under `## Unresolved` (or `None.`), and a closing `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>` line repeating the `--severity` counts logged with `preflight-log.mjs`. Write it on the blocked path too, with the blocker under `## Unresolved`.
- Append exactly one line to `prompts/preflight/uni/reports/_triage.md`: `SECURITY: <PASS|FLAG (<n> CRIT, <n> HIGH)> -> prompts/preflight/uni/reports/security-check.md`.
- **Pass:** `OK [security-check] files=<count> report=prompts/preflight/uni/reports/security-check.md` with the depth, the tracks run, and the counts per severity.
- **Blocked:** `STEP_BLOCKED [security-check]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.` Use it for a confirmed live credential that needs owner rotation, an advisory that needs an owner decision, or a check that could not run — never to skip a track.
