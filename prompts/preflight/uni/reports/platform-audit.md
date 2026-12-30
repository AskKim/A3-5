# Platform Audit | 2026-12-30T02:13:07Z | freebuff | main @ be91a4c9d

SCORE: 80
HOST: UNVERIFIED (Chromium blocked: `libglib-2.0.so.0` missing; non-root) | build 7,132,594 B | port n/a
MATRIX: full=UNVERIFIED no-opfs=UNVERIFIED no-bridge=UNVERIFIED
UPDATE: UNVERIFIED | controller=UNVERIFIED caches=0 stale=0
NATIVE: back=UNVERIFIED print=UNVERIFIED ios-routing=UNVERIFIED

## Verdict

FLAG (flagged=2 unresolved=2). Static platform/native checks pass; browser capability matrix and installed-client/native device rows were not measured because Chromium cannot start on this host. No source or wrapper change.

## Inventory

| Check | Result |
| --- | --- |
| `npm run build` | exit 0 — root `dist/` 186 files, 7,132,594 B |
| Chrome/WebView shell bridge | `android-wrapper` uses origin-locked `WebViewCompat.addWebMessageListener` for `window.pedigreeNative`; explicitly rejects `addJavascriptInterface`; `BackNavigationBridge.kt` present |
| Browser capability matrix (OPFS / IndexedDB / no-bridge) | UNVERIFIED — Chromium blocked by missing `libglib-2.0.so.0`; Playwright chromium install ran once |
| Installed-client upgrade / SW controllerchange | UNVERIFIED — browser blocked |
| Native back/print and iOS routing row | Static bridge/print docs present; device behavior and iOS/WebKit routing proof UNVERIFIED on this VM |

## Unresolved

| Finding | Why | Owner action |
| --- | --- | --- |
| Browser capability matrix not re-driven | Chromium system library missing on host | Drive matrix on a host with Chromium libraries |
| Device/installed-client upgrade and iOS routing not measured | Same browser block; no Android/iOS device here | Check on device or browser-capable host |

## Files Changed

`prompts/preflight/uni/reports/platform-audit.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=2 med=0 low=0 info=0
