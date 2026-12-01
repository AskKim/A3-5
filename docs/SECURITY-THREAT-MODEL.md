# Security Threat Model

<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->

One page, kept current by the `security-setup` preflight step. It exists so a later run can tell
deliberate risk from drift.

## Assets

| Asset | Where it lives | Why it matters |
| --- | --- | --- |
| Animal records, pedigrees, breeding and chore history | IndexedDB, and OPFS/SQLite-WASM where available | A breeder's working history; losing or leaking it is the harm this project exists to avoid |
| Photos | IndexedDB blobs, exported archives | Identifies animals and, incidentally, premises |
| Backups (plain, and encrypted `.zip`/`.json`) | User-chosen device folder or the user's own cloud folder | The only copy that survives a device loss |
| Passphrase-derived keys | Memory only, for the lifetime of the operation | An encrypted backup is only as strong as this |
| Build and release pipeline | GitHub Actions, release artefacts | Whoever changes it can change what users run |

## Trust boundaries

1. **Browser storage** — same-origin only. Every feature that reads it runs in the app's origin, so
   anything that executes there (a frame, a worker, an imported document) inherits that reach.
2. **Generated and imported documents** — pedigrees, cage cards and printed sheets are HTML this app
   builds from user data. They render inside a frame; script must not run there.
3. **Imported files** — archives, JSON, CSVs, photos, PDFs. All are hostile input, whatever their
   extension says.
4. **Native shell (Android WebView)** — the bridge is a narrow, documented set; the page never hands a
   filesystem path to native code.
5. **Published origin** — GitHub Pages over HTTPS. No custom response headers are possible; a `<meta>`
   CSP is the only policy the origin can carry.
6. **Third-party origins** — the target is none. Bytes are bundled or served same-origin.
7. **The user's own cloud folder** (Drive/Graph, opt-in) — reached only after the user authorises it,
   and only for the app's own folder.

## Controls in place

- **CSP** — injected into the built page by `scripts/vite-plugin-csp.ts` with `sha256-` sources for
  every inline script, so `script-src` needs no `'unsafe-inline'`. `object-src 'none'`,
  `base-uri 'self'`, `form-action 'self'`, and a `connect-src` that names only the three hosts the
  opt-in features call. Verified in Chrome against the built output on 2026-12-01 (the only blocked
  request was the preview tunnel's own injected beacon).
- **Self-hosted fonts** — `public/fonts/` holds the latin and latin-ext faces, so the first load works
  offline and no font origin is reachable.
- **OCR engine at the app origin** — `public/ocr/` plus `OCR_ENGINE_PATHS`; tesseract.js never reaches
  its CDN defaults.
- **Sandboxed document frames** — the print preview carries `sandbox="allow-same-origin"` and never
  `allow-scripts`. A frame that only hands the browser a binary (the PDF preview's `blob:`) is the one
  documented exception: Chrome refuses to render a `blob:` PDF in any sandboxed frame, so sandboxing it
  removes the feature instead of hardening it.
- **Bounded shared input** — the share-target POST refuses a file over 150 MB and stops at 300 MB
  total before buffering; no unbounded `formData()` on that path.
- **Least-privilege workflows** — every workflow declares `permissions:`; `ci.yml` and `preflight.yml`
  are `contents: read`.
- **No telemetry, no accounts, no server** — the app makes no request the user did not trigger.

## Accepted risks

| Risk | Why it is accepted | What would change it |
| --- | --- | --- |
| No HSTS, `X-Content-Type-Options`, `Referrer-Policy` or frame-ancestors header | GitHub Pages serves no custom headers; a `<meta>` CSP cannot express them | Moving hosting to a platform with header control |
| No SRI on same-origin bundles | SRI protects against a compromised CDN, and there is no CDN; the service worker's precache manifest is the integrity record instead | Nothing — the boundary is the origin |
| Android release may be debug-signed when the signing secrets are absent | The workable alternative is no artefact at all; the file name says `…-release-debug-signed.apk` so nobody can mistake it | Supplying the keystore secrets to the release workflow |
| iOS may evict browser storage | Platform behaviour; the native bridge routes persistence for shells that implement it | A native iOS shell using the bridge |
| A rooted or imaged device exposes at-rest data | Out of scope for a client-only app without full-disk encryption control | OS-level encryption and device passcode |

## Owner settings — not fixable by a commit

Read 2026-12-01 with a token that has `contents` and `actions` write; the items below need
`administration`, `vulnerability_alerts` and `security_events` reads/writes this token does not hold.

| Setting | Current state | Where to change it | Why it matters |
| --- | --- | --- | --- |
| `Main` / `Release` rulesets | only `deletion` + `non_fast_forward`, 0 bypass actors | *Settings → Rules → Rulesets* → add **Require a pull request before merging** and **Require status checks** (`CI`, `Preflight CI`) | A red preflight can merge to `main` today |
| `v*` tag rule | absent | *Settings → Rules → Rulesets → New tag ruleset*, target `v*`, block deletion and non-fast-forward | A released tag can be moved or deleted |
| Dependabot alerts | disabled (`GET /dependabot/alerts` → 403 "alerts are disabled") | *Settings → Code security and analysis → Dependabot alerts* | `.github/dependabot.yml` exists but cannot open a security-update PR while alerts are off |
| Dependabot security updates | off with alerts | same page | Turns an advisory into a PR |
| Private vulnerability reporting | `enabled: false` | *Settings → Code security and analysis → Private vulnerability reporting* | `SECURITY.md` points at this route |
| Secret scanning / push protection | not readable with this token | same page | A committed token is caught at push instead of by review |
| Actions default token permission | not readable | *Settings → Actions → General → Workflow permissions* | A new workflow that forgets `permissions:` inherits this |
