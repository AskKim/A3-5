SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# SCANNER-PRETAG-1 — scanner bugs fixed before the V3 tag — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

### The short answer

The Antigravity scan from 2026-12-17 22:08 CST named five bugs on `AskKim/A3-5`. All five are fixed
and have red-first tests. Nothing was bundled into user downloads: `WEBVIEW2-DOWNLOAD-PIN-1` only
pins the build-time runtime download, and WebView2 bundling stays on hold until Kim clears it.

| Row | What was wrong | What changed |
| --- | --- | --- |
| `OAUTH-CALLBACK-CROSSTALK-1` | Finishing Google Calendar sign-in made Cloud Sync show a false "expired or already used" error, and the reverse could happen too. | Each consumer checks its own state prefix (`cpcal_` or `cpcloud_`). A result for the other flow is ignored and its pending request is left alone. A result with its own prefix but missing or stale pending state still reports the honest error. |
| `WINDOWS-PRINT-STAGE-CLEANUP-1` | On Windows, the hidden `#workspace-print-stage`, its style and the title change stayed for 120 s; the print window could close 150 ms after opening the dialog; and `root.innerHTML` skipped the print sanitizer. | The Tauri print path no longer mounts a hidden stage, style or title in the main window. The print window sanitises HTML with the same rules as `sanitizePrintStageHtml` plus a DOM scrub. It closes only after `afterprint` (or when `window.print()` throws), not on a blind timer. |
| `TAURI-STORAGE-KEY-COLON-1` | The Tauri bridge refused storage keys with `:` (the old `namespace:key` scoped key), so every read, write and delete failed if Windows fell back to the native bridge. | One safe encoding on both sides: `kv__<namespace>__<key>`. Each part keeps ASCII letters and digits; every other UTF-16 code unit becomes `_<lower-case hex>_` (`:` is `_3a_`, `.` is `_2e_`, `_` is `_5f_`). Every adapter key now passes the Rust validator and round-trips. No Windows data existed in the old colon format, and the Apple wrapper is a contract with no shipped shell, so no user data format needed migration. |
| `INSTALLER-REPO-SLUG-1` | Admin → Installer builds queried `AskKim/A3-5` even in a build made from `AskKim/Pedigree`. | The repo identity follows the same dev-preview switch as the rest of the app (`__PEDIGREE_ADMIN_STATUS__`, from `DEV_PAGES_REPO`): dev preview uses `AskKim/A3-5`, keeper/live uses `AskKim/Pedigree`. CSP keeps `https://api.github.com`. |
| `WEBVIEW2-DOWNLOAD-PIN-1` | The Windows workflows fetched a third-party `releases/latest` CAB URL with no SHA-256 check. | Both Windows workflows use the official, immutable Microsoft delivery URL for WebView2 Fixed Version Runtime **159.0.4402.55 (x64)**, verify SHA-256 `959cd7b6a485455e48c4434c8a91d41d35d2f46412ab4c9a75def82320be3fe4` before extracting, fail closed and delete the downloaded file on mismatch, check the extracted folder/version, and keep the Authenticode check. The URL answers HTTP 200 with `Content-Length` 437491712, the same size and digest as the third-party release asset metadata. |

### What could not be tested here

- No real Windows machine and no WebView2 runtime: the print window lifetime, the actual Windows
  print dialog, and the installer workflow itself were not run. They are covered by jsdom tests and
  workflow source checks.
- No Android device or Windows bridge was available for a live OAuth round-trip. Both directions are
  covered by tests of the callback consumers, including the native bridge shape.
- The Microsoft archive was not downloaded in full here (437 MB); the digest matches both the
  Microsoft-linked package listed by Scoop and the archived release asset metadata.

### What Kim should recheck

- On Android and Windows: connect Google Calendar, finish sign-in, and confirm no Cloud Sync error
  appears. Then connect Cloud Sync and confirm no Google Calendar "reconnect" message appears.
- On the Windows portable build: print a pedigree, close the dialog, confirm the page looks normal
  (no blank or hidden stage, title restored), then open Print Preview and print again.
- Confirm the pinned WebView2 version `159.0.4402.55` is the one the Windows build should ship in
  its installer/portable artifacts; refresh the pin deliberately when a newer version is wanted.

## PART 2 — FOR AI / DEVELOPERS

- **Base:** fresh `origin/main` `66dc58078`; work order staged first from `AskKim/staging`
  `staging/scanner-2026-12-17/MANIFEST.md` and landed as merge `90737fd95`.
- **Order file:** `docs/plans/workorder-scanner-pretag.md` was staged from the shelf and cleared
  after the rows finished (Plan Lifecycle); `docs/plans/workorder-scanner-posttag.md` stays staged
  and was not started.
- **Row 1 (`OAUTH-CALLBACK-CROSSTALK-1`):**
  - A parallel fix landed on `main` during this run (`d51401997`, `78f61c53a`) and was merged in;
    the final tree keeps that landed version. `src/storage/cloudAppFolderSync.ts` checks `cpcloud_`
    and `src/utils/googleCalendarClient.ts` checks `cpcal_`; a native result with another flow's
    state returns `{ handled: false }` and leaves the pending request untouched.
  - Tests in `src/storage/__tests__/cloudAppFolderSync.test.ts` and
    `src/utils/__tests__/googleCalendarOAuth.test.ts` cover both directions on native and web paths
    and keep the honest expired error for the own prefix.
- **Row 2 (`WINDOWS-PRINT-STAGE-CLEANUP-1`):**
  - A parallel fix landed on `main` during this run (`46ce8eae6`) and was merged in; the final tree
    keeps that landed version.
  - `src/components/PrintPreviewModal.tsx`: `desktop-tauri` removes the main-window print stage,
    style and title as soon as `printDocument` returns or rejects, instead of waiting 120 s.
  - `public/desktop-print.js`: sanitises HTML with the web rules (forbidden tags, handlers,
    dangerous schemes, fixed-point cap) plus DOM scrub; closes only after `afterprint` or a thrown
    `window.print()`.
  - Tests in `src/components/__tests__/desktopPrintScript.test.ts` and desktop-tauri cases in
    `src/components/__tests__/printPreviewModes.render.test.tsx`.
- **Row 3 (`TAURI-STORAGE-KEY-COLON-1`):**
  - A parallel fix landed on `main` during this run (`8f0e5c4b9`) and was merged in; the final tree
    keeps that landed version. `src/engine/storage/nativeBridgeStorageAdapter.ts` encodes scoped
    keys as `kv__<namespace>__<key>` with safe per-part escaping; list prefixes use the same form.
  - `desktop-wrapper/src-tauri/src/shell_naming.rs`: validator unchanged; test accepts encoded
    keys (Rust compiler not installed in this container, so the Rust test was not run; the
    TypeScript test mirrors the same validator rules).
  - Tests in `src/engine/storage/__tests__/nativeBridgeStorageKeys.test.ts`.
- **Row 4 (`INSTALLER-REPO-SLUG-1`):**
  - A parallel fix landed on `main` during this run (`51603f424`) and was merged in; the final tree
    keeps that landed version. `src/app/installerBuilds.ts` resolves `INSTALLER_REPO` from the
    active dev/live repo identity; tests in `src/app/__tests__/installerBuilds.test.ts` and
    `src/components/__tests__/adminInstallerBuildsPage.render.test.tsx` cover both identities.
- **Row 5 (`WEBVIEW2-DOWNLOAD-PIN-1`):**
  - A parallel pin landed on `main` during this run (`325bbc2e8`) using a GitHub mirror URL; the
    final tree keeps the official Microsoft URL from this branch in both
    `.github/workflows/build-windows-installer.yml` and
    `.github/workflows/build-windows-admin-test.yml`: SHA-256 check with fail-closed delete,
    expected folder and product version check, Authenticode check kept.
  - Workflow verify check `WEBVIEW2-DOWNLOAD-PIN-1` in
    `src/domain/__tests__/windowsShellPhase1.test.ts` checks both workflows (no `latest`, official
    URL, digest, hash-before-extract and version env present).
- **Docs:** `docs/agent/PHONE_TEST_LIST.md` plain rows for connecting Google Calendar and for the
  Windows portable print check; findings and state pages with README rows; wire entry.
- **Bundle room:** both ceiling directions pass without a ceiling change. The new code was kept
  small and the repeated sandbox error notice in `DesktopSandboxSection.tsx` became one helper;
  `verify:bundle-budget` passes dev preview (4949 KiB) and keeper (boot 1213 KiB).
- **No change:** live repo, gates, ceilings, bundle-budget headings, master prompt, WebView2
  bundling.
