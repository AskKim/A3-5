# WO: SCANNER-PRETAG-1 — scanner bugs to fix before the V3 tag

**Target release:** v0.1.0-alpha.3 (before the V3 tag).
**Source:** code scanner report from Kim's Antigravity, 2026-12-17 22:08 CST, saved in `plans/a3-5/scanner-2026-12-17.md`.
**From:** Bea, via the desk box, 2026-12-17 22:15 CST.

Work only in `AskKim/A3-5` on fresh `origin/main`. Land through the Merge Train. Do not touch the live repo, gates, ceilings, budget or master prompt. Do not bundle WebView2; that work is on hold until Kim clears it.

Work one row at a time. If a row grows into a big fix, finish it, then start a fresh clean chat for the next row so the next agent does not carry the old context. Keep the chat history short.

## Rows

### 1. OAUTH-CALLBACK-CROSSTALK-1 — false error when the other OAuth flow finishes

Files: `src/hooks/workspaceStore/useCloudOAuthCallbackEffect.ts:35-53`, `src/hooks/workspaceStore/useWorkspaceShellEffects.ts:92-115`, `src/app/ports/oauthRedirect.ts:15`, `src/storage/cloudAppFolderSync.ts:748-758`, `src/utils/googleCalendarClient.ts:514-528`.

Both consumers subscribe to `OAUTH_RESULT` and return `{ handled: true, error: 'expired or already used' }` when `nativeResult` arrives with no pending state, before checking whether the state prefix is theirs (`cpcloud_` or `cpcal_`). Finishing Calendar OAuth on Android or Windows shows a false Cloud Sync error, and the reverse can happen too.

Fix: each consumer only handles its own state prefix. A result for the other flow is ignored, never reported as expired. A result that is theirs but has missing or stale pending state still reports the honest error. Red-first tests for both directions, native and web callback paths. Verify on Android and Windows bridge shape if a test harness exists. Update `PHONE_TEST_LIST.md` with a plain row for connecting Google Calendar then checking no Cloud Sync error appears.

### 2. WINDOWS-PRINT-STAGE-CLEANUP-1 — print stage left mounted and window may close early

Files: `src/components/PrintPreviewModal.tsx:727-893`, `public/desktop-print.js:54-70`.

On `desktop-tauri`, PrintPreviewModal appends `#workspace-print-stage` and its style, changes `document.title`, calls `platformBridge.printDocument` and returns, so the hidden stage and title stay for 120 seconds. In `desktop-print.js`, `window.print()` is followed by close after 150 ms, so a slow WebView2 dialog may lose its window. Also `root.innerHTML = data.html` skips the sanitizer used on the web print stage (`sanitizePrintStageHtml` in `src/features/document-export/printStagePresenters.ts`), leaving `<style>`, `<iframe>`, `<base>` and `<meta>` tags.

Fix: remove the stage, style and title as soon as the print call returns, and do not leave a hidden stage in the main window. Close the print window only after printing has finished (wait for the print callback or a safe signal, not a blind 150 ms). Sanitize the HTML with the same sanitizer the web path uses. Red-first tests for cleanup, sanitizer, and print window lifetime. Add a plain Windows portable check to `PHONE_TEST_LIST.md`: print a pedigree, close the dialog, confirm the page is normal and the Preview dialog can print again.

### 3. TAURI-STORAGE-KEY-COLON-1 — native bridge rejects storage keys with `:`

Files: `src/engine/storage/nativeBridgeStorageAdapter.ts:78-80`, `desktop-wrapper/src-tauri/src/shell_naming.rs:74-88`.

`scopedKey` builds `${namespace}:${key}` but `safe_storage_key` rejects `:`. If OPFS is unavailable on Windows and storage falls back to the native bridge, every read, write and delete fails with "Invalid storage key".

Fix: pick one safe key encoding and use it on both sides, with a check that adapter keys pass the bridge validator and round-trip. Add a red-first test for read, write and delete of a scoped key. Do not change on-disk format of existing user data without a safe path; say plainly which encoding you chose.

### 4. INSTALLER-REPO-SLUG-1 — Admin installer builds hardcoded to dev repo

File: `src/app/installerBuilds.ts:31`.

`INSTALLER_REPO` is hardcoded `'AskKim/A3-5'`, so promoted builds on `AskKim/Pedigree` query the dev repo's workflow runs.

Fix: use the active repo identity (dev vs live) the same way the rest of the app does, or a single helper with tests for both values. Red-first tests for dev and live identity. Keep CSP `api.github.com` allowed.

### 5. WEBVIEW2-DOWNLOAD-PIN-1 — unpinned third-party runtime download

File: `.github/workflows/build-windows-installer.yml:79-86`.

It downloads `https://github.com/ciderapp/WebView2-Archives/releases/latest/download/x64.cab` from a third-party repo using a moving `latest` URL with no SHA-256 check, and checks Authenticode only on `msedgewebview2.exe`.

Fix: pin an immutable release URL and verify a recorded SHA-256 for the archive before use. Verify the extracted runtime comes from the pinned archive and fails closed on mismatch. Do not switch to bundling the runtime in user downloads yet; that is on hold with the sandbox work. If a same-owner or official Microsoft source is usable in the workflow, say why and use it. Add a workflow verify check that the URL is not `latest` and that the hash check is present.

## Out of scope

Everything in `SCANNER-POSTTAG-1` (after the tag), WebView2 bundling, sandbox profiles, and any redesign.

## Housekeeping required

Merge or delete temp branches, remove worktrees, scratch files and claim files; never touch kept files or the live repo; report what you removed and kept and why. End by saying what landed, what passed, what could not be tested on a real Windows machine, and anything Kim must recheck.
