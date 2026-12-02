# Platform Audit | 2026-12-02T17:12:00Z | freebuff | freebuff/c6d4b256055330dd8245c665@b935c9c0

## Verdict

FLAG (flagged=3 unresolved=3)

SCORE: 50/100 (4 static rows driven and clean; 4 runtime rows UNVERIFIED — this runner has no browser)

HOST: none driven | build `dist/` 9,480 KiB | `vite preview` on 127.0.0.1:4321 for HTTP probes only

No behaviour that only a running app can show was claimed. The static half — origin-locked IPC, asset
origin, built-output serving, wrapper completeness — is measured; the capability matrix, the installed
client upgrade and the native print/back rendering are `UNVERIFIED` and counted at the severity they
would be filed at, not folded away.

## Inventory

- `BROWSER: BLOCKED (no Chromium/Playwright browser)` — `verify:reflow-browser` printed BLOCKED, executable missing at `~/.cache/ms-playwright/chromium_headless_shell-1255/`. §3–§5 are therefore `UNVERIFIED`.
- `MATRIX: full=UNVERIFIED no-opfs=UNVERIFIED no-bridge=UNVERIFIED` (static: every bridge call in `src/native/pedigreeBridge.ts` is gated behind `isNativeWrapper()`, so the browser path is the default branch; `ANDROID_ASSET_ORIGIN` is `https://appassets.androidplatform.net`).
- `UPDATE: UNVERIFIED` — needs the previous build served on one port, an installed client, then this build on the same origin; no browser here.
- `NATIVE: back=order print=UNVERIFIED ios-routing=N/A`
  - Back order read from `BackNavigationBridge.kt`: `NATIVE_BACK` to the page, page handlers at priority >= 5 (modals) then routes at priority 0 LIFO, 250 ms timer, then `canGoBack()`, then a 2-second double-back exit toast. No blank-route exit in the documented flow.
  - Print: `PrintBridge.kt` exists and the PWA's browser fallback is the `PrintPreviewModal` path; rendered output not driven here.
  - iOS: this tree ships no `WKWebView` shell (`ios/`, `apple/`, `macos/` absent; no `WKWebView` in `src/` or `android-wrapper/`), so `AGENTS.md` §4.2's mandatory native SQLite routing has no host to apply to. It becomes a blocker the day an Apple shell is added, not a defect today.
- Static wrapper rows PASS: `verify:android` exit 0 (20 checks); IPC surface is `addWebMessageListener` with `isMainFrame && sourceOrigin == activeOrigin`, and `addJavascriptInterface` is explicitly rejected (`MainActivity.kt:449`).
- Built output served: `/`, `/sw.js` (31,117 B), `/manifest.webmanifest`, `/version.json` all 200 from `vite preview`; CSP meta present in `dist/index.html`.

## Unresolved

- [MED] Capability matrix undriven: OPFS-present, OPFS-absent and bridge-absent paths are not measured on this commit → owner action: run this step where Chromium is installed (CI image or a device), or accept the matrix as CI-only evidence.
- [MED] Installed-client upgrade unproven: no `controllerchange`, cache and stale-shell observation on this commit → owner action: drive the two-port upgrade locally or on a device.
- [MED] Native rendered behaviour unverified: printed pedigree content, wrapper back behaviour on a device, native vault encryption/restore round trip and TalkBack pass — the latter two are owner device rows (`HUM-3`) → owner action: one device pass, recorded against `HUM-3`.

## Files Changed

`prompts/preflight/uni/reports/platform-audit.md` (this report). The `_triage.md` line is appended by the sweep driver, which owns that shared file.

SEVERITY: crit=0 high=0 med=3 low=0 info=0
