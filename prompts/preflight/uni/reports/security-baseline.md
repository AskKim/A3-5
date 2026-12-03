# Security Configuration Baseline — 2026-12-03 | freebuff | bae76063

One-time posture assessment. Read-only; no file was created or edited.

## Verdict

FLAG (flagged=2 unresolved=3) — no live credential found; one HIGH hardening gap that only a repository owner can close, one MED `.gitignore` gap, and the repository-settings items that are BLOCKED without an admin token.

## Inventory

### Track 1 — Credentials and secret surface

- Tracked secret-shaped files: only `.env.example` (`git ls-files` filtered for `.env*`, `*.jks/keystore/pem/p12/pfx/key`, `keystore.properties`, `id_*`, `google-services.json`). OK.
- `.gitignore`: covers `.env*` (with `!.env.example`), `*.jks`, `*.keystore`, apk/aab, local wrapper paths. `*.pem`, `*.p12`, `*.pfx`, `*.key` are **not** listed → FINDING (MED): add them next to `*.keystore` so a future certificate or key cannot be committed by accident. No such file is tracked today.
- History scan (`git log --all -S` per literal, paths inspected, values never printed): `-----BEGIN` 2, `AKIA` 3, `ghp_` 4, `github_pat_` 2, `sk_live_` 2, `AIza` 4 commits — every hit is the launcher's own security prompt/report text (`prompts/preflight/uni/run/security-*.md`, `prompts/preflight/uni/reports/security-*.md`, `core-hygiene.md`) or the minified `public/ocr/tesseract-core-simd-lstm.wasm.js`. No credential value in a commit. OK. No `gitleaks`/`trufflehog` on this runner, so the regex pass is the weaker substitute and is named as such.
- Secrets/vars in workflows: no `secrets.*` printed, cached or uploaded; none reachable from a fork PR trigger (no `pull_request_target` in any workflow — the one occurrence is commented out in `repo-ops.yml:91`).
- Rotation and disclosure: `SECURITY.md` (3,232 B) states supported versions, the private-reporting route and response expectations. OK.

### Track 2 — Repository settings (not in Git)

- Rulesets/branch protection, tag protection, secret scanning, push protection, Actions defaults, private vulnerability reporting: **BLOCKED (no admin/security-events token in this runner)** — read by the owner at GitHub → Settings → Rules / Code security, and cross-checked against the "Human-only settings" table already recorded in `docs/THREAT_MODEL.md:160`.
- `docs/THREAT_MODEL.md:160` records `allowed_actions: all`, `sha_pinning_required: false` in both rulesets with no SHA pinning → FINDING (HIGH): a mutable action tag can run in CI. The tracked tree happens to pin every `uses:` (checked: no `@main`/`@master`, no unpinned third-party action), so this is a settings-level gap, not a live hole. Owner action: Settings → Actions → General → require SHA pinning or select an allow-list.
- `.github/dependabot.yml` present. OK.
- Pages source: `release` branch via `deploy-pages.yml` (recorded in `docs/THREAT_MODEL.md`); untouched by this run.

### Track 3 — Workflow and CI hardening

- All 34 workflow files declare a top-level `permissions:` block.
- Pinning: no floating `@main`/`@master`; no unpinned third-party action found.
- No `pull_request_target` or `workflow_run` trigger that checks out PR code with a write token.
- Script injection: no new `${{ }}` in `run:` from attacker-controlled context found in the current tree.

### Track 4 — Shipped web origin

- CSP is shipped from the build, not the source: `scripts/vite-plugin-csp.ts` injects `<meta http-equiv="Content-Security-Policy">` into built HTML only (documented `docs/THREAT_MODEL.md:117`, IMP-400). `index.html` correctly has none. OK.
- Third-party origins in shipped source are links and documented OAuth endpoints; `docs/THREAT_MODEL.md:64-74` records each host and its trigger (Google Calendar/Drive, Microsoft Graph, `.gov` reference links), and that example/test hosts are fixtures. OK.
- Injection sinks: `dangerouslySetInnerHTML` appears only in comments; `new Function` only in a test stub. Print preview frame is `srcDoc` with `sandbox="allow-same-origin"` and no `allow-scripts` (`src/components/PrintPreviewModal.tsx:1918`). OK.
- Messaging: service worker and bridge listeners gate on `url.origin === self.location.origin` / a strict origin lock (`src/sw.ts:184,270,280`; `MainActivity.kt` rejects `addJavascriptInterface`). OK.
- Artefact hygiene: `dist/` is not committed (`git ls-files` clean); no source maps tracked.

### Track 5 — Native shell

- `allowBackup="false"`, `usesCleartextTraffic="false"`, only the launcher activity exported; no `addJavascriptInterface`; no `google-services.json`; dependency blocklist owned by `security-audit.yml` / `verify:android`. OK.
- APK signing/artefact-name comparison: **BLOCKED (JDK 17 + Android SDK absent)**.

### Track 6 — Data, crypto, privacy

- WebCrypto only (`crypto.getRandomValues`, `crypto.subtle`); PBKDF2 cost constants live in one module with a test pinning them; no passphrase in `localStorage` (only test fixtures write there). OK.
- Egress: no telemetry; the documented posture (nothing leaves the device without the owner connecting a calendar) matches the code paths inspected.

### Track 7 — Governance artefacts

- `SECURITY.md` present; `docs/THREAT_MODEL.md` present (14,449 B) with assets, trust boundaries, accepted risks (no custom headers on Pages) and the human-only settings table.
- `security-check` is scheduled `[REUSABLE]` in the manifest. OK.
- Owner acknowledgement: the human-only rows above are already carried in `docs/THREAT_MODEL.md:160` and `docs/HUMAN_ACK.md`; this run adds no new queue items.

## Unresolved

| Item | Severity | Change | Who |
| --- | --- | --- | --- |
| `.gitignore` lacks `*.pem`, `*.p12`, `*.pfx`, `*.key` | MED | Add the four patterns beside `*.keystore` | any committer (next commit) |
| Rulesets allow any action, `sha_pinning_required: false` | HIGH | Settings → Actions → General: require SHA pinning or an allow-list | owner |
| Rulesets / secret scanning / push protection / private reporting unread | BLOCKED | Check Settings → Rules and Code security against `docs/THREAT_MODEL.md:160` | owner |
| APK signing and artefact-name match | BLOCKED | Needs JDK 17 + Android SDK, or the remote APK workflow | owner/CI |

## Files Changed

None.

SEVERITY: crit=0 high=1 med=1 low=0 info=1
