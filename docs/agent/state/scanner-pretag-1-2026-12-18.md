SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `SCANNER-PRETAG-1` fixed (2026-12-18)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

Findings page:
`SCANNER_PRETAG_1_2026-12-18.md` — retired 2026-12-18; see docs/agent/state/scanner-pretag-1-2026-12-18.md.

All five pre-tag rows are fixed on fresh `origin/main`, with red-first tests and docs:

- `OAUTH-CALLBACK-CROSSTALK-1`: each OAuth consumer ignores results for the other flow's state
  prefix; own-flow expired/missing-state errors stay honest.
- `WINDOWS-PRINT-STAGE-CLEANUP-1`: on Tauri the main-window stage/style/title are removed as soon
  as the print call returns or rejects; the print window sanitises HTML and closes only after
  printing finishes.
- `TAURI-STORAGE-KEY-COLON-1`: adapter and Rust validator share one safe scoped-key encoding
  (`kv__<namespace>__<key>`, escaped code units, only ASCII letters, digits and underscores);
  colon keys round-trip.
- `INSTALLER-REPO-SLUG-1`: installer builds query the repo from Vite `BASE_URL`: the dev
  preview (`/A3-5/`) and the root keeper build (`/`) use `AskKim/A3-5`; the live site
  (`/Pedigree/`) uses `AskKim/Pedigree`.
- `WEBVIEW2-DOWNLOAD-PIN-1`: both Windows workflows use the official pinned Microsoft WebView2
  159.0.4402.55 x64 URL and verify its SHA-256 before extracting; no bundling change. (A parallel
  pin with a mirror URL landed on `main` during this run; the final tree keeps the official URL.)

`SCANNER-POSTTAG-1` was staged to `AskKim/buffy` `plans/workorder-scanner-posttag.md` and not started.

## PART 2 — FOR AI / DEVELOPERS

- **Defects:** five rows of the staged `workorder-scanner-pretag.md` (cleared after completion);
  details and failing checks were in `SCANNER_PRETAG_1_2026-12-18.md`, retired 2026-12-18
  (see lines 10–11).
- **Base:** fresh `origin/main` `66dc58078`; staging order landed as merge `90737fd95` before rows
  started; branch `freebuff/a598081882abded4577ebf76`.
- **Code:** `src/storage/cloudAppFolderSync.ts`, `src/utils/googleCalendarClient.ts`,
  `src/components/PrintPreviewModal.tsx`, `public/desktop-print.js`,
  `src/engine/storage/nativeBridgeStorageAdapter.ts`,
  `desktop-wrapper/src-tauri/src/shell_naming.rs`, `src/app/installerBuilds.ts`,
  `.github/workflows/build-windows-installer.yml`,
  `.github/workflows/build-windows-admin-test.yml`, plus a one-helper dedupe of error notices in
  `src/components/settings-sync/DesktopSandboxSection.tsx` to make bundle room.
- **Tests:** `src/storage/__tests__/cloudAppFolderSync.test.ts`,
  `src/utils/__tests__/googleCalendarOAuth.test.ts`,
  `src/components/__tests__/desktopPrintScript.test.ts`,
  `src/components/__tests__/printPreviewModes.render.test.tsx`,
  `src/engine/storage/__tests__/nativeBridgeStorageKeys.test.ts`,
  `src/engine/storage/__tests__/storageOperationParity.test.ts`,
  `src/storage/__tests__/nativeBackingStore.test.ts`,
  `src/app/__tests__/installerBuilds.test.ts`,
  `src/components/__tests__/adminInstallerBuildsPage.render.test.tsx`,
  `src/domain/__tests__/windowsShellPhase1.test.ts`.
- **Bundle:** `verify:bundle-budget` PASS in both directions (no ceiling or budget record changed).
- **Not run:** real Windows machine/WebView2 dialog and workflow run; Android device OAuth
  round-trip; `rustc --test` (Rust toolchain not installed in this container); full 437 MB archive
  download.
- **No change:** live repo, gates, ceilings, bundle budget, master prompt, WebView2 bundling.

## Housekeeping

- Kept: the chat branch and its landing commits.
- Cleared: `docs/plans/workorder-scanner-pretag.md` after its rows finished (Plan Lifecycle).
- Kept: `AskKim/buffy` `plans/workorder-scanner-posttag.md` (staged by manifest; post-tag order is not
  started); the state page with its README rows and wire entry. The findings page and its
  README rows were retired 2026-12-18.
- Removed: the staging clone under `/tmp`, `/tmp` scratch logs, and any queue branch after its
  commit is on `origin/main`.
- No claim file was created: these orders are Markdown and `plans:claim` accepts `.yaml` plan files.
