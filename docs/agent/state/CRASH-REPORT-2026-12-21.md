SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# CRASH-REPORT-1 — crash reports a keeper can reach and read — 2026-12-21

**Last-Edited Timestamp:** 2026-12-22

**Row:** `workorder-crash-report-1.yaml` rows C1–C4 in `AskKim/staging`, on `AskKim/A3-5` only. No other row, no budget-ceiling raise, no new dependency.

**Base:** work started on branch base `20b2d721f`; fresh `origin/main` `3454f19bf` was merged into the branch (`e80e73648`) and fresh `origin/main` `c73b3f3af` was merged before landing (`1a03d22f5`). Main moved during the work and included V4 B6's Google Calendar protocol split, which raised the keeper ceilings to 1218 KiB boot / 4643 KiB precache and dev preview edges to 676, followed by V4 B7's isolated typecheck/chunk-group changes. Source commit `8782654f0`; final budget trim and this record follow it.

## PART 1 — FOR HUMANS

**What this row is:** a keeper with no terminal must be able to reach a crash report when the app breaks, and the `.TXT` and `.ZIP` the screen produces must open and read cleanly. This row audited every report route, made one real crash at 1280×900 and 390×844 through the dev-preview Simulate errors tool (an owner tool, never a keeper route), opened both produced files, fixed the blocker and the code words, and recorded the result.

### C1 — Report route audit

The "Admin support panel" named in the plan is not in Admin. Admin has no report export; its Back Up Now writes a full workspace backup, not a crash report. The support panel lives in **Settings → Tools for troubleshooting → Developer → Logs & Support** (`DiagnosticsAndSupportPanel`).

| Route | Keeper click path in a working app | Files / actions it produces | Reachable in a top-level crash? |
| --- | --- | --- | --- |
| Top-level crash screen (`CrashErrorBoundary`, boot) | Appears by itself when the whole app crashes. `Crash Report` section has `What were you doing?`, optional herd tick box, `Send Bug Report (.ZIP)`, `Download Report (.ZIP)`, `Download Logs Only (.TXT)`, plus `Try Recovering Screen`, `Reload App`, `Clear Cache and Reset`. | `.TXT` = `pedigree-crash-logs-<slug>.txt`; `.ZIP` = `pedigree-error-logs-<slug>.zip` (or `pedigree-support-bundle-with-data-<slug>.zip` when herd records are ticked; photos only when also ticked); share sheet; `Open Email Draft` mailto after a build. | **YES** — it is the crash screen. |
| Route error screen (`RouteErrorBoundary` in `src/utils/lazyRoute.tsx`, file prefix `pedigree-route-error`) | When one route fails to load or throws, the app keeps its shell and shows `Could not open <route>` with `Retry Screen`, `Back to Home`, `Reload App` and `Download Error Logs (.TXT)`. | `.TXT` only = `pedigree-route-error-<slug>.txt`; no `.ZIP`, no share sheet. | **NO** — the boundary sits inside the app tree the top-level crash boundary replaces. |
| Support panel (`DiagnosticsAndSupportPanel` in `LogsSupportWorkspace`) | Settings → Tools for troubleshooting → `Developer` → `Logs & Support` tab → `Crash Logs and Bug Reports` panel. | `.TXT` = `pedigree-error-logs-<slug>.txt`; `.JSON` = `pedigree-error-logs-<slug>.json`; `.ZIP` = `pedigree-error-logs-<slug>.zip` or `pedigree-support-bundle-with-data-<slug>.zip`; share sheet; `Open Email Draft`; `Copy Text Report`. | **NO** — it is inside the crashed tree. |
| Boot log panel (`BootLogPanel`) | Settings → Tools for troubleshooting → `Developer` → `Logs & Support` tab → `Boot and crash log` card → `Copy the whole log`. | Plain text on the clipboard only; no file. | **NO** — inside the crashed tree. |
| Developer error boundary (`DevelopmentErrorBoundary`, extra) | When the Developer console route boundary catches a render fault and shows its recovery panel → `Download Crash Logs (.TXT)`. | `.TXT` = `pedigree-development-fault-<slug>.txt`; no `.ZIP`. | **NO**. |
| Wiped-storage recovery dialog (`WipedStorageRecoveryModal`, extra) | Startup dialog when browser storage is empty after prior use → `Download Error Logs (.TXT)`. | `.TXT` = `pedigree-storage-recovery-<slug>.txt`; no `.ZIP`. | **NO**. |

Admin (dev preview only) carries Back Up Now, Prompts, Suggestions, Module Reference, Storage Stress and Simulate errors, but no crash-report download. Audit files read: `src/components/CrashErrorBoundary.tsx`, `src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/BootLogPanel.tsx`, `src/components/AdminScreen.tsx`, `src/app/ports/diagnostics.ts`, plus `src/utils/lazyRoute.tsx`, `src/components/DevelopmentErrorBoundary.tsx`, `src/components/WipedStorageRecoveryModal.tsx` and `src/components/development/LogsSupportWorkspace.tsx`.

### C2 — Real crash, click path and file contents

The crash was made in the dev preview with Admin → Simulate errors → `Boot error / panic screen` (Admin needed the dev-preview `admin` override; the tile mounts the real `CrashErrorBoundary`). In a real top-level crash the app shell is replaced; the Simulate mount keeps the shell header/bottom nav and the `SIMULATED FAULT ACTIVE` marker, which overlays the lower-right corner at 390 px. That overlay is a harness artifact only. In the 390 px run the harness click on the lower buttons needed a forced click to pass the marker; the real crash screen has no shell or simulated marker.

Keeper click path followed on the crash screen itself (same at both widths):

1. Read `Something interrupted this screen` and the `Crash Report` section.
2. Type `Opened Add Rabbit and saved a new animal` in `What were you doing?`.
3. Leave `Include a copy of my offline herd — optional, off by default` unticked.
4. Press `Download Logs Only (.TXT)`.
5. Press `Download Report (.ZIP)`.

What the two files contain (both final runs, opened and checked):

- `.TXT` (1280 run `pedigree-crash-logs-2026-12-21-205100.txt`, 48,717 B; 390 run `pedigree-crash-logs-2026-12-21-205026.txt`, 48,509 B): UTF-8 plain text; heading `Pedigree — Crash & Diagnostic Support Report`; the plain privacy line; `Generated` timestamp; `App Version: 0.1.0-alpha.4`; `Build Stamp: commit=20b2d721 · entry=main.tsx`; session/browser/retention/heap/storage lines; `Logs: 66` (1280) / `Logs: 65` (390), both `Errors/Fatal: 16, Memory Warnings: 0, Crashes: 13`; `What you were doing: Opened Add Rabbit and saved a new animal`; then the timestamped log entries and stacks (including the simulated boot-panic error).
- `.ZIP` (1280 `pedigree-error-logs-2026-12-21-205113.zip`, 10,461 B; 390 `pedigree-error-logs-2026-12-21-205046.zip`, 10,379 B): `unzip -t` reports no errors; contains `diagnostics/support-report.txt` (same report, build stamp, keeper action and 66/65 logs) and `diagnostics/error-logs.json` (`package`, `appVersion: 0.1.0-alpha.4`, `buildStamp { commit: 20b2d721, entry: main.tsx }`, `whatYouWereDoing: Opened Add Rabbit and saved a new animal`, `entries` 66/65). The run's snapshot loaded, so the workspace copy was not missing and no `Omitted` line was printed. The missing-workspace sentence is the existing `Workspace Data:     Omitted — <reason>` line; the existing `crashErrorBoundarySupportSnapshot` test covers it with the new plain reasons (`the app could not open its saved records`, `there is no Backup Copy to add`, `the newest Backup Copy could not be read`, `the Backup Copy could not be read`).

Blocker fixed: `KeeperActionField` was an unstyled raw `<label>/<textarea>` with no rows/width/background, so the crash screen showed one huge wrapped paragraph and an unboxed field. It is now a styled block field with a two-row textarea, readable label and hint. The shared field is used by the crash/route/development screens; `WipedStorageRecoveryModal` keeps its own local field copy (with the same words) so the keeper build does not gain a shared `keeperActionField` chunk.

### C3 — Keeper words changed (every changed sentence)

Crash screen (`src/components/CrashErrorBoundary.tsx`):

- Omission reasons: `the workspace storage adapter could not be opened` → `the app could not open its saved records`; `no rolling backup was found` → `there is no Backup Copy to add`; `the newest rolling backup could not be read` → `the newest Backup Copy could not be read`; `the rolling backup fallback failed` → `the Backup Copy could not be read`.
- Diagnostic message: `Support snapshot unavailable` → `No Backup Copy for the report`.
- Download feedback: `Downloaded <file> (N log entries + current app state).` → `Saved <file> (N log entries and app details).`; `Exported <file> (N logs...).` → `Saved <file> (N log entries...)`; `Export failed.` → `Could not save the log.`; `Bundle export failed.` → `Could not make the report file.`
- Share text: `Bug report logs & data bundle` → `Bug report logs and herd data`.
- Memory note: `Memory pressure detected — photos stay off.` → `Low memory. Photos stay off. Close other tabs.`
- Details toggle: `Show stack trace & component details` → `Show technical details` (`Hide technical details` unchanged).
- Reset button: `Purge Caches & Safe Reset` → `Clear Cache and Reset`.
- Section title: `Crash Logs` → `Crash Report`.
- Intro sentence: `Workspace data and photos are attached only if you tick below.` → `Records and photos are added only if you tick below.`
- Download buttons: `Download .ZIP` → `Download Report (.ZIP)`; `Logs Only (.TXT)` → `Download Logs Only (.TXT)`.

Shared keeper action field (`src/utils/keeperActionField.tsx`, plus the same hint in `DiagnosticsSupportExportCard` and the local Wiped dialog copy):

- `Optional. Goes in report.` → `Optional. Type what you did. It goes in the report.`

Support panel (`src/components/DiagnosticsAndSupportPanel.tsx`, `src/components/diagnostics/DiagnosticsSupportExportCard.tsx`, `src/components/diagnostics/useDiagnosticsBindings.ts`, `src/domain/developmentGuardrails.ts`):

- Heading: `Diagnostic & Crash Logs · Support Bundle` → `Crash Logs and Bug Reports`.
- Description: `Captures runtime crashes, unhandled promises, and memory pressure for N days.` → `Keeps app crashes, failed actions and low-memory notes for N days.`
- Tab blurb: `Diagnostic ring buffer, telemetry triggers & support ZIP/TXT` → `Crash logs, bug report files and the boot log`.
- Card title: `Bug Report Bundle Options & Recipient` → `Bug Report Options and Email`.
- Card intro: `Redacted logs and settings by default. Data and photos attach only if ticked below.` → `Private details are removed from logs and settings. Records and photos attach only if you tick below.`
- Checkbox: `Include a copy of my workspace records and settings (N animals)` → `Include a copy of my herd records and settings (N animals)`.
- Heavy-file note: `{heavyBundleGate.body} Unchecking photos or using Timestamped Backup (.JSON) + Download Error Logs (.TXT) avoids .ZIP memory spikes on older or Tier 1 devices.` → `{heavyBundleGate.body} Untick photos to make a smaller .ZIP file on older phones. You can also download the text log on its own.`
- Heavy/quota buttons: `Try .ZIP Bundle Anyway` → `Make the .ZIP File Anyway`; `Uncheck Photos (Safer .ZIP)` → `Untick Photos (Safer .ZIP)`; `Uncheck Photos to Save Quota` → `Untick Photos to Save Space`; `Continue Despite Low Quota` → `Make the File Anyway`.
- Download feedback: `Downloaded <file> (N log entries + current app state).` → `Downloaded <file> (N log entries and app details).`

Report text (`src/domain/supportBundle.ts`) and route error screen (`src/utils/lazyRoute.tsx`):

- Privacy line: `Privacy Note: Redacted logs/settings; no names, records or photos unless ticked.` → `Privacy Note: Private details are removed; no names, records or photos unless ticked.`
- Route chunk copy: `This screen module did not finish loading (often due to an offline connection before caching or a fresh app update). Your saved offline database is intact.` → `This screen could not load because a file did not download, often after an update or while offline. Your saved records on this device stay safe.`
- Route runtime error: `An unexpected error interrupted this screen. Your saved offline database remains safe.` → `An unexpected error interrupted this screen. Your saved records on this device stay safe.`

Dev-only Simulate errors recovery note (`src/components/SimulateErrorsPage.tsx`):

- `The crash screen shows Reload App, Try Recovering Screen, Purge Caches & Safe Reset and Logs Only.` → `The crash screen shows Reload App, Try Recovering Screen, Clear Cache and Reset and Download Logs Only (.TXT).`

Tests changed (existing only; no new test): `DevelopmentErrorBoundary.render.test.tsx`, `crashErrorBoundaryBundleFailure.render.test.tsx`, `crashErrorBoundarySupportSnapshot.render.test.tsx`, `diagnosticsAndSupportPanel.deep.render.test.tsx`, `routeErrorReport.render.test.tsx`, `simulateErrorsPage.render.test.tsx`, `wipedStorageRecoveryReport.render.test.tsx`, `src/utils/__tests__/lazyRouteBoundary.render.test.tsx`.

### 390 px and 1280 px result

- **390×844:** `innerWidth 390`, `innerHeight 844`, `documentElement.scrollWidth 380`, `clientWidth 380` (no horizontal scroll); body scrollWidth 380; the keeper textarea is 274 px wide; crash-screen buttons are inside the card (rightmost edge 255 px; `Download Logs Only (.TXT)` at 53–255 px). Both files downloaded and opened (65 logs). The full page is 380×1241 px; the fixed bottom nav and the simulated-fault marker overlap only because the Simulate harness keeps the app shell. Screenshot `crash-390-top.png` (390×844) and `crash-390-full.png` were viewed, then removed from the tree before landing.
- **1280×900:** `innerWidth 1280`, `innerHeight 900`, `documentElement.scrollWidth 1270`, `clientWidth 1270` (no horizontal scroll); body scrollWidth 1270; keeper textarea 526 px wide; all crash controls are inside the card (rightmost edge 741 px; `Download Report (.ZIP)` at 558–741 px, `Download Logs Only (.TXT)` at 372–574 px). Both files downloaded and opened (66 logs). Screenshot `crash-1280-screen.png` was viewed, then removed from the tree before landing.

### Checks and bundle numbers

- Focused existing tests: 10 files / 85 tests pass (the 8 changed test files plus `supportBundle.test.ts` and `supportBundleRedaction.test.ts`); the final trim also reran `crashErrorBoundaryBundleFailure.render.test.tsx` 12/12 and `lazyRouteBoundary.render.test.tsx` 10/10.
- `npm run lint` (`tsc --noEmit`): PASS.
- `npm run verify:gates`: PASS (see final run).
- `npm run verify:bundle-budget`: PASS in both directions, no ceiling raised: dev preview 115 chunks / 676 static edges / 134 precache entries / 4957 KiB (largest code chunk 369 KiB, `assets/index-*.js`), boot 24 chunks / 1221 KiB (limit 1222); keeper 107 chunks / 630 static edges / 0 cycles / 127 precache entries / 4643 KiB, largest 368 KiB, boot 24 chunks / 1218 KiB (1,247,151 B under the unchanged 1,247,232 B cap, 81 B margin). The trim used to get back under the boot ceiling after merging fresh main: shortened crash-screen memory/records/fallback sentences; the support card's repeated class strings became constants; shared class constants and one `shareBinaryFileOrDownload` call in `CrashErrorBoundary`; the Wiped dialog keeps its local field copy so no extra `keeperActionField` chunk is created.
- Android gate: **skipped** — the work does not touch the version, manifest flags, bridge names, `gradle.properties` or `src/native/pedigreeBridge.ts`.

### What was not tested / still open

- Keeper-visible words still need Bea's read, as the plan requires; do not wait on the read before landing.
- Did not run the full test suite or the coverage floor; only focused existing tests, lint, gates and bundle budget were run.
- No real phone, installed PWA, non-Chromium browser or native wrapper was tried. The crash was produced through the dev-preview Simulate errors tool, not by corrupting a real keeper workspace.
- Screenshots and the downloaded `.TXT`/`.ZIP` proof files were kept outside the repo (`/tmp/crash-report-proof/`) and removed from the tree before landing because `verify:landing-tree` rejects stray screenshots and downloads.

## PART 2 — FOR AI / DEVELOPERS

- **C1 routes:** `CrashErrorBoundary` is the boot boundary and owns the only route reachable in a top-level crash. `RouteErrorBoundary` is in `src/utils/lazyRoute.tsx` and calls `window.__RECOVERY_REPORT__?.()` with default prefix `pedigree-route-error`. `DiagnosticsAndSupportPanel` is rendered by `LogsSupportWorkspace` inside the Developer console `Logs & Support` tab; `BootLogPanel` is the right-column card beside it and only writes to the clipboard. `AdminScreen` has no report export; its Back Up Now is a full workspace backup. Extra `.TXT` doors: `DevelopmentErrorBoundary` (`pedigree-development-fault-*`) and `WipedStorageRecoveryModal` (`pedigree-storage-recovery-*`).
- **C2 files:** The crash screen uses `runRecoveryReportAction('pedigree-crash-logs', …)` for `.TXT` and `buildSupportBundleZipOffThread` for `.ZIP`; filenames come from `supportBundle.ts` and are unchanged (`pedigree-crash-logs-<slug>.txt`, `pedigree-error-logs-<slug>.zip`, `pedigree-support-bundle-with-data-<slug>.zip`). The `.ZIP` has `diagnostics/support-report.txt` and `diagnostics/error-logs.json`; the report carries `Build Stamp`, keeper action and entries, and prints `Workspace Data:     Omitted — <reason>` only when a snapshot was requested and omitted. Proof artifacts live in `/tmp/crash-report-proof/` during the run; they are not committed.
- **C3 code:** `KeeperActionField` is a styled uncontrolled field in `src/utils/keeperActionField.tsx` using plain hex colour classes so the pure UI utility file stays free of the domain term `workspace`; `readKeeperAction` reads it defensively. `CrashErrorBoundary` dedupes `SAGE`, `BTN42`, `ICON35`, `CB0`, and builds one share/download call before branching feedback. `DiagnosticsSupportExportCard` dedupes repeated alert/button class strings into module constants. `WipedStorageRecoveryModal` keeps a local `KeeperActionField`/`readKeeperAction` duplicate so adding a boot importer did not split `keeperActionField` into a new boot chunk; this was measured by the bundle budget. No files were renamed, no storage keys or report fields changed, and `src/main.tsx`, `index.html`, the master prompt, release files and workflows were untouched.
- **Base/merge:** source commit `8782654f0` is on fresh `origin/main` `3454f19bf` through merge `e80e73648`, then fresh `origin/main` `c73b3f3af` through merge `1a03d22f5`; the final boot trim, this page, the index rows and the wire entry follow. `KNOWLEDGE_BASE.md` was regenerated by the merge hooks and is committed with these docs.
