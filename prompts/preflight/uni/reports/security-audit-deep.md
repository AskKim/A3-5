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

## Run 3 — after the handoff, both prompts re-run (2026-12-01, `main@e818319`)

Reassessed the merged tree with fresh eyes and re-ran `security-setup` and `security-check` (release
depth) over it. Contents of both prompts were unchanged for this run. **Counts now: 0 CRIT, 4 HIGH,
2 MED, 2 INFO** (run 1/2: 0 / 7 / 9 / 4).

| Finding | Run 3 |
| --- | --- |
| H1 OCR fetches jsDelivr worker/core/data | **FIXED** — `public/ocr/{worker.min.js,tesseract-core-simd-lstm.wasm.js,eng.traineddata.gz}` ship at the app origin, both `createWorker` calls spread `OCR_ENGINE_PATHS` with `workerBlobURL: false` (`src/storage/ocrEngineAssets.ts`), `ocr/**` is out of the precache, and a same-origin `ocr-engine` CacheFirst route serves it after the first scan. `verify:hidden-omission` PASS — 131/131 precache entries, 117/117 chunks. The four `cdn.jsdelivr.net` strings left in `dist/` are dormant: the vendored worker, the library's own default-options module, and two prompt-text chunks. |
| H2 Print preview frame unsandboxed | **FIXED** — `sandbox="allow-same-origin"` + `referrerPolicy="no-referrer"`, no `allow-scripts`; `printPreview.render.test.tsx` pins both. |
| H3 No CSP on the shipped origin | **OPEN** (owner, boot-locked `index.html`) — unchanged by design; a `script-src 'self'` policy is reachable now that no third-party runtime code exists, but the inline boot guard and the font `onload` swap need hashes. |
| H4 Rulesets stop force-push only | **OPEN** (owner) — `GET /repos/AskKim/A3-5/rulesets` → `Main` and `Release`, each `deletion` + `non_fast_forward`, 0 bypass actors, no `required_status_checks` and no `pull_request`; no `v*` tag rule. A red `preflight` can still reach `main`. |
| H5 Release artefact name lies about signing | **FIXED** — `release.yml:265` names the debug-signed build `…-release-debug-signed.apk`. |
| H6 No Dependabot configuration | **PARTLY FIXED** — `.github/dependabot.yml` covers npm `/`, gradle `/android-wrapper`, github-actions `/`; alerts themselves are still disabled (`GET /dependabot/alerts` → 403 "Dependabot alerts are disabled"), so the config cannot produce a security-update PR yet. Owner setting. |
| H7 Workflows without `permissions:` | **FIXED** — all 34 workflow files declare a top-level block; `ci.yml` and `preflight.yml` are `contents: read`. |

### New in run 3

**H8 — The reference-library PDF preview renders a picked file in an unsandboxed frame.**
`src/components/HealthReferencePanel.tsx:1290` mounted `<iframe src={preview.objectUrl}>` around the
blob of a user-selected PDF with no `sandbox`: the document ran with the app origin, its DOM and its
IndexedDB in reach. Passes 1 and 2 read `PrintPreviewModal` and stopped there, which is exactly the
blind spot the patched prompts now name.
**Correction (same day, browser-tested): this was wrong, and the proposed fix broke the feature.**
A probe page rendered the same blob PDF in three frames — no `sandbox`, `allow-same-origin`, and
`allow-same-origin allow-scripts` — in the cloud Chrome: the unsandboxed frame renders the PDF, and
**both sandboxed variants show Chrome's broken-file icon**, so sandboxing a `blob:` PDF does not
harden it, it removes the preview. The frame was therefore reverted to no `sandbox` (keeping
`referrerPolicy="no-referrer"`) with a comment recording the measurement, and H8 is **withdrawn as a
false positive**: the renderer is Chrome's own PDF viewer (not page script), the document is the file
the user just picked, and the only hardening available is not mounting a frame at all. The rules now
draw that line — `sandbox` is checked on every frame that renders markup this app generates or parses,
not on a frame whose payload is a browser-rendered binary — and a prompt that demands a sandbox
"even when every current caller escapes" is what produced this. Counts below are unchanged at
0 CRIT / 4 HIGH; the open items are the four owner settings.

**MED-1 — No `v*` tag protection.** A released tag can still be moved or deleted (owner setting).
**MED-2 — No `SECURITY.md` and no threat model.** `security-setup` §7 authorises creating the file
from repository metadata; the disclosure *policy* behind it (response times, who rotates) is an owner
decision, so it stays recorded rather than invented. `GET /private-vulnerability-reporting` →
`{"enabled": false}`.
**INFO-1 — `x-access-token` appears in `dist/prompts-manifest.json`** and one prompt chunk: it is the
documentation template for workflow remotes, not a credential (the published prompt text is already
in the public repository).
**INFO-2 — `dist/` carries no `.md`, no source maps, no `.env`**; the only text files are `llms.txt`
and `robots.txt`, both intentional.

### Still could not check

Dependabot alert contents, code-scanning and secret-scanning alert state (403: `vulnerability_alerts`,
`security_events`, `secret_scanning_alerts`), Actions defaults and environments (`administration`),
Android signing fingerprint (no JDK 17 / Android SDK). `npm audit --audit-level=high` → 0
vulnerabilities, which is the weaker substitute for the advisory queue.

## Run 4 — the code-reachable items closed (2026-12-01, after `21d76c0`)

The owner asked for everything fixed. What a commit can fix is now fixed and verified; what it cannot
is recorded in one place instead of being re-litigated. **Counts: 0 CRIT, 3 HIGH, 1 MED, 2 INFO**
(was 0 / 4 / 2 / 2).

| Finding | Run 4 |
| --- | --- |
| H3 No CSP on the shipped origin | **FIXED** — `scripts/vite-plugin-csp.ts` injects a `<meta http-equiv>` policy into the **built** HTML only (`apply: 'build'`, `transformIndexHtml` post), with one `sha256-` source per inline script computed from that final string, plus `'wasm-unsafe-eval'` for sql.js. `script-src` has no `'unsafe-inline'`; `connect-src` names exactly the egress allowlist in `docs/THREAT_MODEL.md` §4; `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`. The plugin throws when it finds no hash to pin, so a silent regression fails the build. Verified in Chrome against `dist/`: the dashboard renders, `sql-wasm.wasm` instantiates, all three hashes match, and the only blocked request was the preview tunnel's own injected beacon. |
| MED-2 No `SECURITY.md`, no threat model | **FIXED** — `SECURITY.md` (supported versions, private-advisory route, 7-day/30-day expectations, safe harbour) plus `docs/THREAT_MODEL.md` §8 rewritten to the shipped policy and a new §10 that records every owner-only setting with the settings page that changes it. |
| H6 Dependabot configuration | **unchanged** — the config landed earlier; alerts are still disabled, which is an owner setting. |
| H4 Rulesets stop force-push only | **unchanged** — owner setting (`administration` not held by this token). |
| Private vulnerability reporting disabled | **unchanged** — owner setting; `SECURITY.md` now tells a reporter what to do meanwhile. |
| MED-1 No `v*` tag rule | **unchanged** — owner setting. |

Two notes for the next run. First, the font origin is gone for a reason worth recording: IMP-394 had
already self-hosted the faces, so this run's CSP could say `font-src 'self'` with no exception — a
policy written before that would have had to allow `fonts.gstatic.com`. Second, `imp-353`'s
`dataChunkKiB` pin is a shape token on `main` now, so a merge no longer needs a hand-edited number
there; the budget writer owns the value.

## Run 5 — the alerts the token can finally read (2026-12-02, `main` after `5192bbb`)

The broadened token read every security endpoint run 4 could not. **Counts: 0 CRIT in this tree,
3 HIGH, 1 MED, 0 LOW** — and for the first time no *unread* row: every one is an owner setting or a
Pedigree-side item.

| Finding | Run 5 |
| --- | --- |
| Code scanning, A3-5 | **21 open → 11, none with code work left.** IMP-484 and IMP-485 cleared the ten that were fixable (five `js/insecure-randomness`, the URL-scheme predicate, `js/double-escaping`, three importer sanitiser rows), as the scan at `58caf39b` confirms. Six remaining rows are the rule re-reporting the new sanitiser code's *shape*, and five are dismissal-class (dev-only config, two already-sanitised `src` values, two test assertions) — **0 dismissals recorded**, because this token cannot write `security_events`. |
| Code scanning, Pedigree | **20 open** on the older tree, plus two `actions/missing-workflow-permissions` rows A3-5 fixed long ago. The home repo's dev copy is the one that ships next. |
| Dependabot, A3-5 | **on, 0 open.** `cross-spawn` is absent from the lockfile and `minimatch` is 11.0.9. |
| Dependabot, Pedigree | **3 open**, one **CRITICAL**: `cross-spawn` command injection on Windows (`>=7.0.0 <7.1.0` → 7.1.0). Owner action on the home repo, recorded in the plan's owner row. |
| Secret scanning, A3-5 | **on, 0 open.** |
| Secret scanning, Pedigree | **1 open, HIGH**: `google_api_key`, `validity: unknown`, `publicly_leaked: true`, `multi_repo: true` since 2026-11-15 — `firebase-applet-config.json:4` at `b52a5fe`, copied into `export/part-01.md:1826`. Owner row `settings-rotate-leaked-key`. |
| Private vulnerability reporting | Pedigree **on**; A3-5 **off**, so `SECURITY.md`'s route does not exist in the repo every agent commit lands in. Owner row `settings-a3-5-security-toggles`. |
| Actions policy | default token **read**, PR approval **off** in both (H7 closed). `allowed_actions: all` and `sha_pinning_required: false` in both — **MED**, recorded in §10 of the threat model. |
| Rulesets / tag rules | `v*` tag rules present in both (MED-1 closed). A3-5 `Main`/`Release` stay loose on purpose; Pedigree `main` requires a PR and the CI check. |
| Webhooks / environments / secrets | No webhooks in either repo. Pedigree has one `github-pages` environment; A3-5 none. No Actions secrets in either, which is why a release APK is debug-signed by design. |

### What a commit could not fix, and where it is tracked

The leaked Pedigree key, that repo's three advisories, A3-5's disclosure toggle and the pinning
decision are owner settings; they now live as two register rows (`settings-rotate-leaked-key`,
`settings-a3-5-security-toggles`) rather than a plan, because the register is the only owner queue
and a finished handoff is deleted. Dismissing the four false positives needs `security_events:
write`, which this token does not hold by design.

## Run 6 — the surface a fresh pass found after the baseline (2026-12-03, `main@114da462`)

A new pass over the surfaces runs 1–5 did not read: bridge envelopes and the legacy window receiver,
the LAN pairing codec, the Markdown renderer the Admin pages use, the share inbox and the native file
envelope. Same evidence rule as every run above: each row names the line that decides it. **Counts:
0 CRIT, 0 HIGH, 1 MED, 3 LOW** — none of the four was in run 1–5. The print preview's frame and the
reference-library PDF frame were re-read and stay as they are: the first is sandboxed, the second is
the withdrawn false positive with its browser measurement recorded in run 3. What runs 1–5 left open
is owner state, not code — private vulnerability reporting off on A3-5, `allowed_actions: all`,
`sha_pinning_required: false`, four dismissal-class code-scanning rows — and it is re-read in
`docs/THREAT_MODEL.md` §10 rather than restated here.

**N1 (MED) — a rendered document can put any scheme into an `href`. FIXED in this run.**
`src/components/MarkdownLite.tsx` rendered `[label](target)` as `<a href={target}>` with no scheme
check. The documents it renders are the operator pages under `src/app/adminDocs/`, which are
agent-editable text, so a `javascript:`, `data:`, `vbscript:`, `file:` or protocol-relative `//host`
target reached an `href` from content that a commit — or a careless doc edit — controls. The shipped
CSP narrows this (`script-src 'self'` stops a `javascript:` navigation from executing) but does not
close it: nothing stops the page walking away from the app, or handing a `data:` document to the
browser. `SAFE_LINK_TARGET` now admits only `https`/`http`, `mailto`, an app-root path and a
fragment; anything else renders as its own text. `markdownLite.render.test.tsx` pins both directions
(four refused payloads, four allowed shapes).
*Why not a shared helper:* `sanitizeSafeExternalHttpUrl` (`src/engine/primitives/sanitization.ts:276`)
is right for a single external URL and rejects the app-root and fragment targets these pages use; the
guard belongs beside the renderer that needs it.

**N2 (LOW) — the legacy bridge receiver skips the origin check by construction. OPEN.**
`src/native/pedigreeBridge.ts:839` installs `window.__pedigreeBridgeReceive = (message) =>
handleIncomingNativeMessage(message)` for the shell's `evaluateJavascript` fallback, and
`handleIncomingNativeMessage` (`:683`) only checks an origin that is passed in — so this path checks
nothing, and the `origin === 'null'` exemption in the same guard would accept an opaque origin anyway.
Any script running in the page can therefore deliver an envelope the app treats as native
(`OPEN_EXTERNAL_FILE`, `NATIVE_BACK`, `CONTAINER_INFO_RESULT`). Same-origin script execution is
already a full compromise, which is why this is LOW rather than a hole; it is still a trust boundary
declared in the threat model and enforced on only one of its two paths.
*What it needs:* the fallback path to prove it is the shell — a per-session nonce the native side
sends once over the `WebMessageListener` and the JS receiver requires, or a single dispatcher with the
origin check written once and both callers going through it. Not invented in this run: the nonce
touches `MainActivity`/`WebViewAssetLoader` setup and the bridge conformance tests.

**N3 (LOW) — a LAN pairing code is an unauthenticated SDP. OPEN.**
`decodeGenericP2pSignalToken` (`src/engine/primitives/genericSync.ts:399`, through
`src/domain/p2pSyncProtocol.ts:164` and `src/storage/p2pLanChannel.ts:69`) base64-decodes a JSON
envelope and validates only `v`, `type` and a non-empty `sdp`. There is no signature, no expiry on
`createdAtIso`, and no binding to a device identity, so whoever can swap the pasted or scanned code —
the code travels through a chat, a note or a screenshot — sits in the middle of a session the user
believes is their own device. The DataChannel is DTLS-encrypted to whichever SDP was accepted, which
makes the substitution a clean MITM rather than a downgrade.
*What it needs:* a short authentication string the two screens compare (or a fingerprint of the
DTLS certificate shown beside the code), plus a freshness window on `createdAtIso`. Both are a
protocol/UI change, so they are recorded, not half-built.

**N4 (LOW) — an incoming native file envelope is not size-capped. OPEN.**
`normalizeIncomingFile` (`src/native/pedigreeBridge.ts:787`) copies `base64Data` into the file object
with no length check, `readBytes` decodes it (`src/app/ports/incomingFile.tsx:91`), and the
shell-reported `sizeBytes` is never compared with what was decoded. A share of a very large file —
or any caller of N2's receiver — buffers and decodes it before the import path's own
150 MB / 300 MB limits are consulted. The share-target inbox already caps its side
(`src/sw.ts:84-85`), so the native hop is the only unbounded one.
*What it needs:* a cap in `normalizeIncomingFile` that matches `MAX_EXTERNAL_IMPORT_TOTAL_BYTES` and
a decoded-length check in `readBytes`, with a diagnostic when an envelope is refused, so a large
share fails the same way a large import does.

### Verified clean in this pass

`postMessage`/`MessagePort` handlers were read one by one: the worker client validates response
shape, `crossTabSync` accepts only its own envelope kinds, the archive worker validates request
kinds, and the service-worker message listener acts on one literal (`SKIP_WAITING`) only. The share
inbox caps before buffering (`src/sw.ts:84-85,128-129`). Native filename, MIME type, snapshot id and
format extension all pass a Kotlin sanitiser (`FileAndExportBridge.kt:451`, `NativeBackupVault.kt:521`).
SQL is bound, not interpolated: no template-literal `exec` exists in `src/`. No dynamic `new RegExp`
takes untrusted input; the renderer's pattern is a constant. `sanitizeSafeExternalHttpUrl` and
`sanitizeSafeRasterImageDataUrl` are the only URL/image constructors, and the breeder showcase and
every exporter go through them.

## Run 7 — N2 and N4 closed, and what is left for the owner (2026-12-03, `main@37917947`)

The two findings run 6 recorded as defence-in-depth gaps were code-reachable and are now closed with
tests that fail on the pre-fix tree. One design item stays open because it needs a product decision,
and the owner settings are unchanged. **Counts: 0 CRIT, 0 HIGH, 0 MED, 1 LOW + owner state** (run 6
was 0 / 0 / 1 / 3 + owner state).

**N2 (was LOW) — both native message entry paths now enforce the same validation. CLOSED.**
`handleIncomingNativeMessage` (`src/native/pedigreeBridge.ts`) still applies the origin policy the
`WebMessageListener` hands it, and now delegates the envelope itself to `deliverNativeEnvelope` — the
one validator both paths share, which parses the envelope, reports a malformed one
(`MALFORMED_NATIVE_ENVELOPE`), reports an unknown type (`UNKNOWN_NATIVE_ENVELOPE`) instead of dropping
it silently, and applies the incoming-file limits below. The origin-less fallback
`window.__pedigreeBridgeReceive` no longer calls that method at all: it calls
`handleLegacyNativeMessage`, which derives the source it is willing to trust — the call must come from
this document's own `window`, and that document's origin must equal `getExpectedOrigin()` — and refuses
everything else with `REJECTED_UNTRUSTED_SOURCE` before parsing anything. A foreign window, a
sandboxed frame and an opaque `null` document are therefore no longer a way around the listener's
check, and the `WebMessageListener`'s own `null`-origin exemption stays as it was (it is a real wrapper
frame, pinned by the existing suite).
*Tests:* four in `pedigreeBridge.test.ts` (`legacy native receiver validation`) — foreign window,
opaque document, malformed/unknown envelope, and a legitimate payload that still reaches the
incoming-file listeners with its fields intact. They fail on the pre-fix source (the method did not
exist and the global called the unvalidated entry point); the 38 pre-existing bridge/port tests stay
green, so the bridge is not narrowed into uselessness.

**N4 (was LOW) — the encoded payload is bounded before it is decoded. CLOSED.**
`MAX_INCOMING_BASE64_CHARS` is derived from the import path's own single-file ceiling —
`Math.ceil((MAX_JSON_BACKUP_BYTES * 4) / 3) + 4`, four characters per three bytes plus padding — so a
file the importer would accept is never refused at this hop. Two guards enforce it:
`normalizeIncomingFile` refuses an envelope whose `base64Data` exceeds the ceiling, or whose declared
`sizeBytes` exceeds `MAX_JSON_BACKUP_BYTES`, before the file object is handed to any listener
(`INCOMING_FILE_TOO_LARGE`); and `readNativeIncomingFileBytes`
(`src/app/ports/incomingFile.tsx`) checks the encoded length before `atob` runs, so even a port fed
bytes another way cannot make the page allocate a decoded buffer past the limit. The declared size is
never used to size an allocation — it is a claim, and the guard treats it as one.
*Tests:* the boundary is exercised at the port with an explicit ceiling (at-limit decodes, over-limit
refuses), plus a bridge test for a declared size two orders past the limit; all assert `atob` was not
called where the payload is refused, which is the allocation the finding was about. Three of them fail
on the pre-fix source.

**N3 (LOW) — LAN pairing codes are unsigned base64 SDP. OPEN, and it is a product decision.**
Nothing additive closes it honestly. A freshness window on `createdAtIso` is not safe to add blind:
pairing codes are pasted or scanned by hand, and a code that a user carries to another device and
pastes a few minutes later must keep working — the window would have to be a UX promise the app makes
("this code expires in N minutes"), shown in the UI, not a silent server-side rule. Single-use needs
state (a used-token set with its own storage and its own expiry) and pairing is deliberately
stateless. Binding to the session that generated it only helps if the receiving screen can compare
something the sender shows — a short authentication string derived from the DTLS fingerprint, or a
four-word code — which is new UI in two screens plus a conformance test. **The exact design question:**
does the owner want pairing to gain a verification step (SAS/fingerprint compare) and a stated expiry,
accepting the extra tap; or is out-of-band trust in the code (it travels through a chat or a QR the
user controls) the accepted posture, recorded rather than fixed? Until that is answered, the codec
stays as it is, and run 6's evidence stands.

### Owner-decision items, unchanged and re-read

Not code, and not re-litigated here: **private vulnerability reporting off on A3-5** (`SECURITY.md`
routes to `/security/advisories`, which does not exist there); **`allowed_actions: all`** and
**`sha_pinning_required: false`** in both repositories; and the **four dismissal-class code-scanning
rows**, which need `security_events: write` this token does not hold. Each lives in
`docs/THREAT_MODEL.md` §10 with the settings page that changes it.

### Verification of this run (chunked, because one aggregate run overruns the shell)

`verify:coverage` over this tree exceeded the five-minute shell cap on every attempt (three runs,
375 s, 592 s and one that never completed), so the floor was measured as four bounded runs over every
test directory — `src/domain` (126 files, 51 s), `src/components` (89, 154 s),
`src/storage` + `src/hooks` (148, 115 s) and `src/engine` + `src/app` + `src/native` +
`src/features` + `src/utils` + `src/__tests__` (46, 18 s). **409/409 test files passed**, and the
four `coverage-final.json` maps were summed per counter — every file is instrumented in each chunk, so
the sums are the union, not an average. The figures below are the run on the merged tree (merge
`6637a3dd`, eight commits of other work in it), not the pre-merge one. Merged totals against the
configured floors:

| Scope | Statements | Branches | Functions | Lines | Floor (st/br/fn/ln) |
| --- | --- | --- | --- | --- | --- |
| global | 86.57 | 74.80 | 80.02 | 88.43 | 82/70/73/84 PASS |
| `src/domain/` | 93.05 | 78.41 | 92.52 | 94.95 | 89/75/87/91 PASS |
| `src/components/` | 77.87 | 71.04 | 69.38 | 79.69 | 69/62/59/71 PASS |
| `src/storage/` | 90.03 | 75.99 | 90.46 | 92.10 | 86/73/87/89 PASS |
| `src/hooks/` | 86.85 | 71.84 | 79.82 | 88.68 | 85/70/78/87 PASS |
| `src/engine/` | 86.58 | 76.43 | 91.40 | 89.17 | 81/70/89/83 PASS |

The two failures the earlier whole-suite attempts surfaced were re-run in isolation before this pass
(`archiveWorkerFallback`, `breedingScreen.deep`, `opfsStorage`) and passed; this measurement ran them
inside their chunks, where they passed again, so nothing was re-labelled to get here.

## Run 8 — the surfaces runs 1–7 had not read, and N3 made tamper-evident (2026-12-03, `main@5242322`)

A pass over the three surfaces no earlier run had read properly: the Kotlin shell *around* the
native bridge (share intake, activity entry points), the service worker *in front of* the share
target, and the archive reader *behind* the backup vault. Every row names the line that decides it.
**Counts: 0 CRIT, 0 HIGH, 2 MED, 3 LOW** — none of the five was in runs 1–7. Run 6's N3 is closed
below; the owner-setting rows are unchanged and re-read in `docs/THREAT_MODEL.md` §10.

**S1 (MED) — an incoming share was read to EOF before its own size cap. FIXED.**
`IncomingFileBridge.kt:91` ran `val bytes = readBytes(uri)` and only then consulted
`if (bytes.size <= MAX_PAYLOAD_BYTES)` (`:93`); `readBytes` was `stream.readBytes()`, which grows a
`ByteArrayOutputStream` until EOF. `MainActivity` is exported with `ACTION_VIEW`/`ACTION_SEND`
filters for `content://` streams (`AndroidManifest.xml:62-79`, `MainActivity.kt:139-141`, `:165`), so
any app on the device could hand the shell a multi-GB stream and kill it with an `OutOfMemoryError`
— an `Error`, so the surrounding `catch (_: Exception)` never saw it — or hand it an endless stream
and hang the main thread (ANR). The read is now `readBytesBounded` (`:137`): a fixed 64 KiB buffer
loop capped at `MAX_PAYLOAD_BYTES + 1`, returning `IncomingFileRead.Complete` / `TooLarge`; an
over-cap stream is closed unread, forwarded as metadata only, and no `sizeBytes` the read did not
establish is claimed. The provider's `OpenableColumns.SIZE` is used only as a cheap pre-check
(`:95`), never as the guarantee.

**S2 (LOW) — the "strictly `BuildConfig.DEBUG`" developer panel was reachable in a release build. FIXED.**
`MainActivity.kt:61-66` states the invariant; `openDeveloperPanel` (`:730`) had no debug guard, and
three release paths reached it — the 5-corner tap (`:99-101`), the origin-locked bridge's
`OPEN_DEV_PANEL` (`:587-589`) and `handleDiagnosticsShortcutIntent` (`:720-727`, called from
`onCreate` `:156` and `onNewIntent` `:164`). Because the activity is exported, another app could
`startActivity` a component-targeted `OPEN_DIAGNOSTICS` intent at it. The gate now lives in
`openDeveloperPanel` itself (`DEV_PANEL_REFUSED`), so a future caller cannot reintroduce the hole,
and the diagnostics shortcut additionally requires the intent to be addressed to this shell's own
package (which the real launcher shortcut is, via `res/xml/shortcuts.xml`).

**S3 (MED) — any website could post into the share inbox, and an open tab fed it into restore. FIXED.**
`src/sw.ts:137-152` accepted any POST whose pathname was the scope root, checking only the method
and the URL — never `Origin`, `Sec-Fetch-Site` or `mode`. `intakeSharedFiles`
(`src/domain/shareTargetIntake.ts:152-221`) capped size only and parked up to three files, and
`applyShareIntakeNotice` (`src/app/ports/incomingFile.tsx:272-280`) immediately delivered them into
`handleBackupArchiveUpload(file, 'replace')` (`ImportExportHubScreen.tsx:975-1000`) — the
restore/Replace dialog. A `no-cors` cross-site `FormData` POST is safelisted (no preflight), so a
drive-by page could make that prompt appear, labelled as launched, on a device that never shared
anything. `isForeignShareRequest` (`shareTargetIntake.ts:128`) now refuses an explicit
`cross-site`/`same-site` value or a foreign or `null` `Origin` with the new `foreign-origin` reason
**before any body is read** (`:251`), so nothing is parked and auto-delivery cannot fire; a
header-less POST — what the OS share sheet produces — stays accepted, and a same-origin page POST
still works. *Limitation:* the header matrix could not be measured on a real device here, so the rule
refuses only what a cross-site page provably sets.

**S4 (LOW) — a share body with no `content-length` was buffered in full before any cap. FIXED.**
`src/sw.ts:124-131` → `request.formData()` (`shareTargetIntake.ts:161`) after
`isDeclaredShareBodyTooLarge` returned false for a missing length (`:53-60`), so the caps bounded
what was *stored*, not what was *parsed*. `readBoundedShareBody` (`:155`) now counts bytes through
the stream, cancels one chunk past `maxTotalBytes + SHARE_BODY_HEADER_ALLOWANCE_BYTES` and returns
`too-large`, and the buffered bytes go back through a `Response` so the multipart boundary survives.

**S5 (LOW) — the portable vault inflated every archive entry before verifying any of it. FIXED.**
`src/features/backup-vault/portableVault.ts:106` called fflate's raw `unzipSync(input)` with no
options, so every entry was inflated before the `vault-backup.json` lookup (`:107`) and the SHA-256
check (`:137-141`); `:111`, `:113` and `:116` then `JSON.parse`d unbounded strings. Every other
archive path in the tree already goes through `safeUnzipArchive` (`src/domain/backupArchive.ts:1033`,
`src/domain/backupVault.ts:578`, `src/engine/primitives/crypto.ts:303`), which is the shape this now
takes: an entry filter admitting only `vault-backup.json`, an eight-entry cap, the per-entry ceiling
and `MAX_JSON_BACKUP_BYTES` on both JSON branches. Reachability was low — the function is re-exported
at `src/app/pedigreeAppWiring.ts:411` and no screen calls it — which is why it is LOW rather than the
same-class N4 at MED.

**N3 (run 6 LOW) — LAN pairing codes are unsigned SDP. CLOSED as tamper-evident.**
`decodeP2pGenericSignalToken` still cannot tell who wrote a code, and it still cannot: the code
travels through a chat or a screenshot, so any signature would travel with it. What a commit can do
is make a substitution *visible*, and it now does: the SDP each device builds carries its own DTLS
certificate fingerprint, so `extractSdpDtlsFingerprint` / `deriveP2pPairingSas`
(`src/domain/p2pSyncProtocol.ts`) hash the **two fingerprints the handshake really used** into an
eight-character code, and the pairing panel in `SchedulerGantt.tsx` shows it on both screens with the
instruction to compare before syncing. An attacker who answers a different offer produces a
different pair of fingerprints, so the two devices display different codes instead of silently
pairing with the relay. *Residual, recorded rather than guessed:* the comparison is a user action,
not a blocking gate — a hard confirm step (and a stated expiry shown beside the code) is a UX
decision the owner has not made, and the code paths stay exactly as they are until it is.

### Owner-decision items, unchanged and re-read

Not code, and not re-litigated here: **private vulnerability reporting off on A3-5**; **`allowed_actions: all`**
and **`sha_pinning_required: false`** in both repositories; the **six dismissal-class code-scanning
rows**, which need `security_events: write` this token does not hold; Pedigree's three Dependabot
alerts and its one `google_api_key` secret-scanning alert. Each lives in `docs/THREAT_MODEL.md` §10
with the settings page that changes it.

### Verification of this run

Every TypeScript guard is pinned by a test that fails on the pre-fix source: six share-intake tests
(origin matrix, refused share never parked, chunked body over the cap), six vault-cap tests (entry
count, a declared 2 GB entry refused before inflate, an oversized JSON payload, the honest round trip
still restoring), six pairing-code tests (normalisation, determinism, the token round trip, a
substituted offer, a description with no fingerprint) and two rendered-drawer tests (the code shown,
and changed when the answer is swapped) — the two render tests were run against the pre-fix component
and failed, as the share and vault tests were run against the pre-fix intake and reader.

The gates, the build and the chunk graph are green (`verify:gates`, `build`, `verify:chunks`,
`verify:hidden-omission`). The aggregate `verify:coverage` again overran the five-minute shell on
this tree, so the floor was measured as four bounded runs over every test directory — `src/domain`
(129 files, 1,286 tests), `src/components` (120, 1,155), `src/storage` + `src/hooks` (149, 1,311)
and `src/engine` + `src/app` + `src/native` + `src/features` + `src/utils` + `src/__tests__`
(50, 554): **448/448 test files and 4,306/4,306 tests passed**, and the four `coverage-final.json`
per-counter maps were summed per file (every file is instrumented in every chunk, so the sums are
the union). One component test (`herdScreenPrintAndArchive`) failed inside its chunk under parallel
load and passed alone and on the chunk's rerun; it is not in this slice's changed files and nothing
was re-labelled to get here. Measured against the configured floors:

| Scope | Statements | Branches | Functions | Lines | Floor (st/br/fn/ln) |
| --- | --- | --- | --- | --- | --- |
| global | 88.40 | 76.70 | 83.49 | 90.28 | 87/75/82/89 PASS |
| `src/domain/` | 93.08 | 78.77 | 92.57 | 95.03 | 92/77/91/94 PASS |
| `src/components/` | 84.03 | 76.30 | 77.14 | 85.74 | 83/75/76/84 PASS |
| `src/storage/` | 90.13 | 76.07 | 90.46 | 92.21 | 89/75/89/91 PASS |
| `src/hooks/` | 86.85 | 71.84 | 79.82 | 88.68 | 85/70/78/87 PASS |
| `src/engine/` | 86.64 | 76.52 | 91.40 | 89.24 | 85/75/90/88 PASS |

Those four chunks ran on this branch's tip before the final sync merge; the merged tip re-ran
`verify:gates`, `build`, `verify:chunks` and `verify:hidden-omission` green afterwards, and the
coverage floor itself was not re-measured across that last merge — CI owns it on `main`.

The Kotlin changes are **statically verified only**: `verify:android` passes (20 wrapper checks) and
no APK or Kotlin compile is possible on this host (no `kotlinc`, no JDK 17, no Android SDK), so the
bounded-share path and the three panel entry points need one click-through on a machine with the SDK
before a release tag.
