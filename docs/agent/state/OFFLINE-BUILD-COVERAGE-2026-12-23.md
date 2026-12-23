# OFFLINE-BUILD-COVERAGE-1 — hidden OCR proof, out-of-precache chunks, and cold offline first open (2026-12-23)

**State page for:** `OFFLINE-BUILD-COVERAGE-1` (work order `AskKim/staging` `plans/workorder-offline-build-coverage.yaml`, tier standard).
**Kind:** proof, cold offline walk and one small fix. No ceiling raise, no new dependency, no unhide, no keep-off edit, no new keeper words, no change to the offline switch or its note, no gate, cap, boot lock, deploy file, `prompts/`, `AGENTS.md` or `AskKim/Pedigree` change. The fix is one module split to stop a static import chain from reaching an out-of-precache chunk.
**Base:** fresh `origin/main` `2c4cbf4c6`, merged forward to `0d95043fe` before landing (branch `freebuff/offline-build-coverage-1`).
**Keeper build:** base `/`, entry `assets/index-BIzhrozm.js`, 107 chunks / 610 static edges, precache 126 entries (Workbox 4652.84 KiB; `verify:chunks` 126 entries / 4655 KiB ceiling), boot 21 chunks / 1195 KiB.
**Dev-preview build:** `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npx vite build --base /A3-5/`; entry `/A3-5/assets/index-5-XDWsO6.js`; 115 chunks / 657 static edges; precache 133 entries (Workbox 5280.58 KiB; `verify:chunks` 133 entries / 4973 KiB ceiling, code precache 5,092,236 B = 116 B under that ceiling; prompts-prose data 310 KiB sits outside the code precache ceiling).
**Browser:** headless Chromium (Playwright build 1255), fresh profile per width, local static server on `127.0.0.1` with a JSON request log. Network was cut with `context.setOffline(true)` after one online load installed the worker; every screen was opened by clicking the app's own controls.
**Screenshots:** `docs/agent/state/offline-build-coverage-2026-12-23/` (14 files, 7 per width).

## PART 1 — FOR HUMANS

### Result

- **Hidden `ocr-parser`:** no hidden OCR code or payload ships in the keeper build. Only the `/ocr/*` worker cache route in `dist/sw.js`, the hidden-module status/stub metadata, and prompt-manifest prose stay; `HIDE_MODULE.md` gives no reason to remove them.
- **Cold offline first open (keeper):** Settings, Backup and export (Import/Export hub, Complete Backup (.ZIP), Timestamped Full Backup (.JSON)), Developer and all four Developer tabs, the diagnostics ledger (Crash Logs and Bug Reports), `Open All Sections` and `Back to Settings` open at 390 x 844 and 1280 x 900 with 0 failed requests and 0 page or console errors. One gap was fixed: on base `2c4cbf4c6` Developer failed cold offline because its route graph reached the excluded `backupArchive` chunk.
- **Admin screens (dev-preview build):** 10 of 12 screens or tools open cold offline at both widths. Two findings are left: `Simulate errors` needs the excluded `assets/SimulateErrorsPage-BY_5DMNm.js` (12,010 B), and `Teamwork viewer` needs four Markdown files under `assets/teamwork/` (222,586 B total). Both would raise the unchanged dev-preview ceiling.
- **`npm run check:offline-deep-links`:** PASS — 9 of 9 deep links opened offline after the check finishes Getting Started in the profile. Before the fix, the fresh profile showed Getting Started (`Welcome to The Free Pedigree Project`) at every deep link.

### Places read before any build or change

| Place | What it holds |
| --- | --- |
| `vite.config.ts:750` (`globIgnores`) | Full list, in order: `screenshots/**`, `social-card.png`, `favicon.ico`, `privacy.html`, `desktop-print.html`, `desktop-print.js`, `desktop-sandbox-chooser.html`, `desktop-sandbox-chooser.js`, `splash/**`, `ocr/**`, `sqlite-wasm/**`, `assets/sqliteOpfsVfsAdapter-*.js`, `assets/sqlite3-*.wasm`, `assets/sqlite3-opfs-async-proxy-*.js`, `assets/backupArchive-*.js`, `assets/SimulateErrorsPage-*.js`, and the dynamic prerender list `...new Set(DEEP_LINKABLE_ROUTE_NAMES.flatMap((name) => [`${name}/index.html`, `${routeSlugFor(name)}/index.html`]))`. |
| `src/sw.ts` route block | `cacheFirst('diagnostics-chunks')` at `:458` for `/improvement-registry-*.js` and `/rationales-*.js`; `DevelopmentRouteView-*.js` runtime fallback `cacheFirst('on-demand-chunks')` at `:468`; `/ocr/*` route at `:474-480` matching `worker.min.js`, `tesseract-core-*.wasm.js` or `eng.traineddata.gz` and keeping them in `cacheFirst('ocr-engine', true)` at `:480`. |
| `src/app/moduleHiderIds.ts` | `'ocr-parser': HIDDEN` at `:143`; build payload `'ocr-parser': ['ocr']` at `:240`; build stub `ocr-parser` at `:263-267` (`modulePath: 'src/components/PedigreeOcrScannerPanel'`, `exportName: 'PedigreeOcrScannerPanel'`). |
| `src/storage/feedTagOcr.ts:170-174` and `src/storage/storageProtection.ts:753` | Offline refusal branch: `ocrErroredOffline = true; warningMessage = MANUAL_OFFLINE_OCR_MESSAGE;` from `feedTagOcr.ts:174`; the sentence is `MANUAL_OFFLINE_OCR_MESSAGE = 'Turn off Manual Offline Mode to download the scan engine.'` at `storageProtection.ts:753`. |
| `docs/agent/rules/HIDE_MODULE.md` | Read before any removal. Only hidden payload or code is removed; a route or sentence that is not a hidden payload stays. |

### Hidden `ocr-parser` proof (keeper build)

| Check | Result |
| --- | --- |
| `ls dist/ocr` | `ls: cannot access 'dist/ocr': No such file or directory` |
| `npm run verify:hidden-omission` | PASS — 16 hidden screen(s) absent from dist and the precache (4655 KiB precached, budget 4655); 126/133 precache entries, 107/112 chunks. |
| `dist/hidden-omitted.json` | payloads `{'moduleId': 'ocr-parser', 'path': 'ocr', 'bytes': 6963652}`; stubs `{'id': 'ocr-parser', 'modulePath': 'src/components/PedigreeOcrScannerPanel', 'exportName': 'PedigreeOcrScannerPanel'}`; no `ocr-parser` entry in `omitted`. |
| grep `dist/sw.js` for `/ocr/` and `ocr-engine` | `dist/sw.js:1` holds `/\/ocr\/(?:worker\.min\.js|tesseract-core-[\w.-]+\.wasm\.js|eng\.traineddata\.gz)$/` and the `ocr-engine` CacheFirst route (`cacheFirst('ocr-engine', true)`); both are the worker route only, and no `/ocr/*` file exists in `dist/` to serve. |
| grep `dist/assets` for `PedigreeOcrScannerPanel` | `dist/assets/domain-foundations-pziTJEuT.js:1` (two hits): only the hidden-module stub metadata `{"ocr-parser":[{"modulePath":"src/components/PedigreeOcrScannerPanel","exportName":"PedigreeOcrScannerPanel"}]}`. No scanner code or unique panel strings. |
| grep `dist/assets` for `feedTagOcr` | `dist/assets/prompts-manifest.json:353` (prompt prose only). 0 hits in `.js` files. |
| grep `dist/assets` for `tesseract` | `dist/assets/prompts-manifest.json:325`, `:353`, `:493` (prompt prose only; this manifest is not precached). 0 hits in `.js` files. |
| grep for `MANUAL_OFFLINE_OCR` | 0 hits in `dist` (`*.js`, `*.json`, `*.html`). |
| grep for the refusal sentence `download the scan engine` | 0 hits in `dist`. Other offline sentences in the keeper build are unrelated: `dist/assets/pedigreeCalendarClient-C3MC6LCD.js:1` and `dist/assets/storageProtection-CwlihvW9.js:2` carry `Turn off Manual Offline Mode to sync Calendar.` and `Turn off Manual Offline Mode to open links.` |
| Unique OCR code strings (`Loading local OCR recognizer...`, `Reading stamped lot numbers...`, `runTesseractWorkerWithTimeout`, `Primary animal at root of scanned pedigree`) | 0 hits in `dist/assets`. |

**Conclusion:** the OCR payload and scanner code are absent. What stays is the `/ocr/*` worker route (route only, no worker files), the hidden-module status/stub metadata in `domain-foundations`, and prompt-manifest prose. `HIDE_MODULE.md` does not call for removing any of these, so nothing was removed.

### Lazy chunks kept out of the precache — both widths

Widths: 390 x 844 and 1280 x 900. Bytes are the final build files; KiB is bytes / 1024.

| File kept out of precache | Bytes (KiB) | Build | Why kept out | First open cold offline, 390 x 844 | First open cold offline, 1280 x 900 | Finding / cost |
| --- | --- | --- | --- | --- | --- | --- |
| `assets/backupArchive-D1VdvnEv.js` (base `2c4cbf4c6`: `assets/backupArchive-BEd9yGZf.js`, 18,198 B) | 18,111 (17.69 KiB) | keeper and dev preview (`assets/backupArchive-BowwtYZb.js`) | `globIgnores`: `assets/backupArchive-*.js` (KEEPER-PRECACHE-TRIM-1) | No walked keeper screen requests it; 0 failed requests. `Complete Backup (.ZIP)` downloads `pedigree-archive-<date>.zip` (0 animals, 0 photos, 3.4 KB) through the precached `archiveAndImport.worker-*.js`, which bundles its own archive code. | Same as 390 x 844: 0 failed requests, `.ZIP` download succeeds. | Finding left: main-thread fallback (`supportBundle` static import) would fail offline if the Worker cannot start. Cost 17.69 KiB exceeds the 4655 KiB keeper ceiling and the 4973 KiB dev ceiling. |
| `assets/SimulateErrorsPage-BY_5DMNm.js` | 12,010 (11.73 KiB) | dev preview only | `globIgnores`: `assets/SimulateErrorsPage-*.js` | Admin — Simulate errors fails: failed request `SimulateErrorsPage-BY_5DMNm.js` (`net::ERR_INTERNET_DISCONNECTED`); the screen shows `"Development" Diagnostic Panel Hit an Isolated Error` instead of the tool. | Same failure and heading. | Finding left: cost 12,010 B (11.73 KiB) + 1 precache entry. Dev preview is at 133 / 133 entries and 4973 KiB ceiling; adding it needs a ceiling raise (out of scope). |
| `assets/teamwork/README.md`, `STATE_OF_PLAY.md`, `OWNERSHIP.md`, `LANDED.md` (not JS chunks; fetched by Teamwork viewer) | 222,586 total (217.37 KiB): README 8,135; STATE_OF_PLAY 8,801; OWNERSHIP 2,339; LANDED 203,311 | dev preview only (omitted with Admin in keeper) | Not matched by the precache glob (`**/*.{js,css,html,ico,png,svg,wasm,woff,woff2}`); plugin says about 240 KiB would exceed the unchanged dev ceiling | Admin — Teamwork viewer fails on `README.md` (`net::ERR_INTERNET_DISCONNECTED`); alert `Could not load this file from the build. Reload the app and try again.` | Same failure, alert and heading (`Teamwork viewer`). | Decision: the four files stay out of the precache. Three are small (README 8,135 B, STATE_OF_PLAY 8,801 B, OWNERSHIP 2,339 B) and `LANDED.md` alone is 203,311 B. The viewer reads developer documents; it is not a working screen, and it is dev preview only. 203 KiB of markdown for one owner-only document is too much. Accepted, not open. A person who wants the docs offline can read them in the repo. |
| `desktop-print.js` | 6,138 (5.99 KiB) | keeper and dev preview | `globIgnores`: `desktop-print.js` | No browser screen loads it; Windows Tauri print window only. No gap. | Same. | Not a keeper screen; left. |
| `desktop-sandbox-chooser.js` | 9,493 (9.27 KiB) | keeper and dev preview | `globIgnores`: `desktop-sandbox-chooser.js` | No browser screen loads it; Windows shell only. No gap. | Same. | Not a keeper screen; left. |
| `sw.js` | 41,415 (40.44 KiB) | keeper and dev preview | Service worker itself, never precached | 1 `GET /sw.js` offline server hit per width (browser update check); the worker still serves the app. | Same: 1 `GET /sw.js`. | Not a lazy chunk; expected. |
| `assets/sqlite3-1OfyVWLO.wasm` and `sqlite-wasm/sqlite3.wasm` (two files, same 909,466 B each) | 909,466 each (888.15 KiB) | keeper and dev preview | `globIgnores`: `assets/sqlite3-*.wasm`, `sqlite-wasm/**` | Not requested by any walked keeper screen; precached `assets/sql-wasm-Bu87Kycj.wasm` (688,280 B) serves them. 0 failed requests. | Same. | Out-of-precache asset; no cold-offline gap seen in walked screens; cost 888.15 KiB each if precached. |
| `assets/sqliteOpfsVfsAdapter-*.js`, `assets/sqlite3-opfs-async-proxy-*.js`, `ocr/**` | 0 files in keeper and dev preview | — | `globIgnores` entries above | No files emitted; nothing to request. | Same. | No gap. |

Other files outside the precache (not lazy chunks; not fetched by the walked screens): `assets/prompts-manifest.json` (439,091 B, contains the OCR prose hits above), `admin-quick-add-pack.json` (112,602 B), 10 prerendered pages (`bench`, `breeding`, `dashboard`, `herd`, `import-export`, `importExport`, `memo`, `pedigree`, `settings`, `tasks` — each `index.html`, 14,167–14,594 B), `privacy.html` (5,367 B), `desktop-print.html` (1,079 B), `desktop-sandbox-chooser.html` (5,603 B), `favicon.ico` (2,786 B), `social-card.png` (84,792 B), 2 `screenshots/**` files (220,028 B and 135,490 B), 19 `splash/**` files, `build.json`, `version.json`, `status.json`, `hidden-omitted.json`, `llms.txt`, `robots.txt`, `sitemap.xml`, `fonts/OFL.txt`, `.nojekyll`. All are excluded by the named `globIgnores` entries or fall outside the precache glob; none was requested during the offline walks.

### Cold offline first open — keeper build, both widths

Fresh profile per width: loaded keeper build online once (worker installed, precache 126), finished Getting Started, cut network, then clicked through the app UI only. At both widths there were 0 page errors, 0 console errors and 0 failed requests; the request log shows 0 offline server hits at 390 x 844 and 1 `GET /sw.js` at 1280 x 900 in the Settings step (the browser's worker check).

| Screen or action | 390 x 844 | 1280 x 900 | Missing chunk | Server hits offline (390 / 1280) |
| --- | --- | --- | --- | --- |
| Settings | Opens (`Settings & Preferences`) | Opens (`Settings & Preferences`) | none | 0 / 1 `GET /sw.js` |
| Backup and export (Import/Export hub) | Opens | Opens | none | 0 / 0 |
| Backup and export — Complete Backup (.ZIP) | Downloads `pedigree-archive-2026-12-23-073822.zip` | Downloads `pedigree-archive-2026-12-23-073848.zip` | none | 0 / 0 |
| Backup and export — Timestamped Full Backup (.JSON) | Downloads `pedigree-full-backup-2026-12-23-073825.json` | Downloads `pedigree-full-backup-2026-12-23-073851.json` | none | 0 / 0 |
| Back to Settings | Opens | Opens | none | 0 / 0 |
| Developer | Opens (`Development`) | Opens (`Development`) | none | 0 / 0 |
| Developer tab — Storage & OPFS | Opens | Opens | none | 0 / 0 |
| Developer tab — Runtime & Sync | Opens | Opens | none | 0 / 0 |
| Developer tab — Logs & Support | Opens | Opens | none | 0 / 0 |
| Developer tab — Maintenance & Resets | Opens | Opens | none | 0 / 0 |
| Diagnostics ledger (`Crash Logs and Bug Reports`) | Opens | Opens | none | 0 / 0 |
| Developer — Open All Sections | Opens | Opens | none | 0 / 0 |
| Back to Settings (from Developer) | Opens | Opens | none | 0 / 0 |

### Cold offline first open — dev-preview build, both widths

Fresh profile per width: loaded dev-preview build (base `/A3-5/`) online once (precache 133), finished Getting Started, cut network, clicked through the app UI only. At both widths there were 0 page errors and 1 offline server hit (`GET /A3-5/sw.js`) across the walk (at 390 in the Settings step, at 1280 in the Admin step).

| Screen | 390 x 844 | 1280 x 900 | Missing chunk / file | Server hits offline | Request log note |
| --- | --- | --- | --- | --- | --- |
| Settings | Opens | Opens | none | 1 `GET /A3-5/sw.js` (390); 0 at 1280 | — |
| Admin | Opens (`Admin`) | Opens (`Admin`) | none | 0 at 390; 1 `GET /A3-5/sw.js` at 1280 | 0 failed |
| Prompts directory | Opens (`Repository Prompts Directory`) | Opens | none | 0 / 0 | 0 failed |
| Suggestion backlog | Opens (`Suggestion Backlog & Idea Capture`) | Opens | none | 0 / 0 | 0 failed |
| Workflows | Opens (`Workflows`) | Opens | none | 0 / 0 | 0 failed |
| Human attention | Opens (`Human attention`) | Opens | none | 0 / 0 | 0 failed |
| Lost & Found | Opens (`Lost & Found`) | Opens | none | 0 / 0 | 0 failed |
| Storage Stress | Opens (`Storage Stress`) | Opens | none | 0 / 0 | 0 failed |
| Simulate errors | Fails: heading `"Development" Diagnostic Panel Hit an Isolated Error` | Same failure | `SimulateErrorsPage-BY_5DMNm.js` | 0 / 0 | Failed request `net::ERR_INTERNET_DISCONNECTED`; console `TypeError: Failed to fetch dynamically imported module` |
| Installer builds | Opens (`Installer builds`) with offline notice `Could not check the installer builds — Could not check while offline. Connect to the internet and check again.` | Same notice | none | 0 / 0 | 0 failed; expected online-only check |
| Run page | Opens (`Run page`) | Opens (`Run page`) | none | 0 / 0 | 0 failed |
| Teamwork viewer | Fails: alert `Could not load this file from the build. Reload the app and try again.` under `Teamwork viewer` | Same failure | `assets/teamwork/README.md` | 0 / 0 | Failed request `README.md` (`net::ERR_INTERNET_DISCONNECTED`) |
| Hide Module Helper | Opens (`Hide Module Helper`) | Opens (`Hide Module Helper`) | none | 0 / 0 | 0 failed |

### Gap fixed — Developer first open cold offline

On base `origin/main` `2c4cbf4c6`, Developer failed cold offline at both widths: the Developer route chunk imports `DevelopmentRouteView`, which statically imported `supportBundle`, which statically imports `backupArchive` (excluded from the precache by `assets/backupArchive-*.js`); `useDiagnosticsBindings.ts` also imported the pure text functions from `supportBundle`, keeping that edge in the route graph. The screen showed `Development could not open ... could not fetch DevelopmentRouteView-D622Zpma.js` with 3 `backupArchive` `ERR_INTERNET_DISCONNECTED` failures.

Fix: split the pure text/JSON/mailto/build-stamp half into new `src/domain/supportBundleText.ts` (no archive or backup import); `src/components/diagnostics/useDiagnosticsBindings.ts:24-29` imports from `supportBundleText`; `src/domain/supportBundle.ts` keeps the `.ZIP` builder and the static `buildCompleteBackupZipFiles` import, imports only the two functions it calls (`:22`) and types (`:23-27`), and re-exports the moved types (`:28-37`); `src/components/DevelopmentErrorBoundary.tsx:89` and `src/components/CrashErrorBoundary.tsx:30,90,234` now dynamically import `supportBundleText` for the report and mailto helpers; `src/domain/README.md:152` names the new file; `src/domain/__tests__/releaseReadiness.test.ts:89` pins the new path; `supportBundle.test.ts` and `supportBundleRedaction.test.ts` import the pure helpers from `supportBundleText`. An earlier async-import attempt grew the precache to 4657 KiB, over the 4655 KiB ceiling, and was reverted. The final split adds one precached chunk (126 entries, 4652.84 KiB Workbox), passes `verify:chunks` at 126 entries / 4655 KiB, adds no keeper words and raises no ceiling. A first split version kept value re-exports in `supportBundle.ts`; after merging `0d95043fe` the dev preview measured 5,092,369 B code precache against the 5,092,352 B (4973 KiB) ceiling (17 B over), so those value re-exports were removed and the boundary dynamic imports pointed at `supportBundleText`, leaving 5,092,236 B (116 B under). Developer now opens cold offline at both widths with 0 failed requests and 0 errors.

### Findings left (with chunk or file and cost)

1. **Simulate errors, dev preview only:** `assets/SimulateErrorsPage-BY_5DMNm.js`, 12,010 B (11.73 KiB), excluded by `assets/SimulateErrorsPage-*.js`. Cold offline first open fails at both widths. Precaching it costs 12,010 B + 1 entry and needs a ceiling raise above 133 entries / 4973 KiB, so it stays a finding.
2. **Teamwork viewer, dev preview only:** `assets/teamwork/README.md` 8,135 B, `STATE_OF_PLAY.md` 8,801 B, `OWNERSHIP.md` 2,339 B, `LANDED.md` 203,311 B; total 222,586 B (217.37 KiB). Plain Markdown outside the precache glob, fetched on first open. Fails cold offline at both widths on `README.md`. **Decision:** the four files stay out of the precache. Three of them are small (README 8,135 B, STATE_OF_PLAY 8,801 B, OWNERSHIP 2,339 B); `LANDED.md` alone is 203,311 B. The viewer reads developer documents. It is not a working screen, and it is dev preview only. 203 KiB of markdown for one owner-only document is too much. Accepted, not open. A person who wants the docs offline can read them in the repo.
3. **`assets/backupArchive-*.js`, both builds:** `assets/backupArchive-D1VdvnEv.js` keeper and `assets/backupArchive-BowwtYZb.js` dev preview, 18,111 B (17.69 KiB) each; excluded by `assets/backupArchive-*.js`. No walked keeper screen requests it and `.ZIP` export works offline through the precached archive worker. A main-thread fallback that loads `supportBundle` without the worker (for example building the support `.ZIP` on the main thread) would fail offline cold. Precaching it costs 17.69 KiB above the keeper ceiling, so it stays a finding.
4. **`npm run check:offline-deep-links`:** PASS — 9 of 9 deep links opened offline. The check failed before because the fresh profile had not finished Getting Started, so the setup screen (`Welcome to The Free Pedigree Project`) covered every route. The check now calls `finishGettingStarted(page)` after the controller wait and before `context.setOffline(true)`; the route list, expected headings and titles, network-hit rule, table and exit codes are unchanged. New result: dashboard, herd, bench, breeding, tasks, pedigree, memo, importExport and settings all PASS. Rerun 2026-12-23 on keeper build `assets/index-DmXbKU2d.js` (`origin/main` `a0c8b434a`, pre-merge build) at 390 x 844 and 1280 x 900: PASS 9 of 9 with 0 network hits; `npm run check:offline-deep-links` PASS 9 of 9. See [OFFLINE-CASES-RERUN-2026-12-23.md](./OFFLINE-CASES-RERUN-2026-12-23.md).
5. **Out-of-precache wasm and data:** `assets/sqlite3-1OfyVWLO.wasm` and `sqlite-wasm/sqlite3.wasm` (909,466 B each, 888.15 KiB), `assets/prompts-manifest.json` (439,091 B, 428.8 KiB) and `admin-quick-add-pack.json` (112,602 B, 110.0 KiB) are outside the precache by `globIgnores` or the precache glob. No walked keeper or Admin screen requested them; the wasm pair would cost 888.15 KiB each if precached.
6. **Windows-only scripts:** `desktop-print.js` (6,138 B, 5.99 KiB) and `desktop-sandbox-chooser.js` (9,493 B, 9.27 KiB) are excluded by `globIgnores` and never loaded by the browser app; no keeper screen to open.

### Screenshots

![390 x 844: Settings opened offline on the keeper build](./offline-build-coverage-2026-12-23/keeper-390-settings.png)

![390 x 844: Import/Export hub opened offline on the keeper build](./offline-build-coverage-2026-12-23/keeper-390-hub.png)

![390 x 844: Complete Backup (.ZIP) saved offline on the keeper build](./offline-build-coverage-2026-12-23/keeper-390-zip.png)

![390 x 844: Developer Logs & Support tab opened offline on the keeper build](./offline-build-coverage-2026-12-23/keeper-390-developer-logs.png)

![1280 x 900: Developer opened offline on the keeper build](./offline-build-coverage-2026-12-23/keeper-1280-developer.png)

![1280 x 900: Diagnostics ledger opened offline on the keeper build](./offline-build-coverage-2026-12-23/keeper-1280-diagnostics.png)

![1280 x 900: Complete Backup (.ZIP) saved offline on the keeper build](./offline-build-coverage-2026-12-23/keeper-1280-zip.png)

![390 x 844: Admin screen opened offline in the dev-preview build](./offline-build-coverage-2026-12-23/admin-390-admin.png)

![390 x 844: Simulate errors first open offline fails on the missing SimulateErrorsPage chunk](./offline-build-coverage-2026-12-23/admin-390-simulate.png)

![390 x 844: Hide Module Helper opened offline in the dev-preview build](./offline-build-coverage-2026-12-23/admin-390-hider.png)

![1280 x 900: Admin screen opened offline in the dev-preview build](./offline-build-coverage-2026-12-23/admin-1280-admin.png)

![1280 x 900: Simulate errors first open offline fails on the missing SimulateErrorsPage chunk](./offline-build-coverage-2026-12-23/admin-1280-simulate.png)

![1280 x 900: Hide Module Helper opened offline in the dev-preview build](./offline-build-coverage-2026-12-23/admin-1280-hider.png)

## PART 2 — FOR AI / DEVELOPERS

### Method

1. Fresh `npm run build` (keeper, base `/`) to `/tmp/obc-build6.log`; `dist/` copied for the dev-preview snapshot from `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npx vite build --base /A3-5/`.
2. OCR proof commands run against the final keeper `dist/`: `ls dist/ocr`; `npm run verify:hidden-omission`; `cat dist/hidden-omitted.json`; `grep -n -o` on `dist/sw.js`; `grep -rno` on `dist/assets` and `dist/` for `PedigreeOcrScannerPanel`, `feedTagOcr`, `tesseract`, `MANUAL_OFFLINE_OCR` and `download the scan engine`.
3. Keeper walk (`/tmp/obc-walk-keeper.cjs`): static server with request log on `127.0.0.1:3041` (390 x 844) and `:3042` (1280 x 900); fresh browser context per width (`serviceWorkers: 'allow'`); open `/`, wait for worker ready, reload, finish Getting Started with the empty workspace, wait for precache 126, snapshot caches, cut network with `ctx.setOffline(true)`, then click only app controls: Settings, Backup and export (Import/Export hub), Complete Backup (.ZIP), Timestamped Full Backup (.JSON), Back to Settings, Developer, each of the four Developer tabs, diagnostics ledger (`Crash Logs and Bug Reports`), `Open All Sections`, Back to Settings. Downloads recorded through the `download` event; request failures through `requestfailed`; page errors through `pageerror`; console errors through `console`.
4. Dev-preview Admin walk (`/tmp/obc-walk-admin.cjs`): static server with base `/A3-5/` on `127.0.0.1:3051` and `:3052`; same fresh-profile and network-cut flow (precache 133); Settings -> Admin -> each Admin card, returning through Settings between cards to stay in the app UI; screenshots at Admin, Simulate errors and Hide Module Helper.
5. Deep links: `npm run check:offline-deep-links` against keeper `dist/` at base `/` (reads `dist/`, serves it with the harness, reports per route).
6. Results written to `/tmp/obc-keeper.json` and `/tmp/obc-admin.json`; final keeper walk log `/tmp/obc-walk-keeper-final.log`, Admin walk log `/tmp/obc-walk-admin.log`, deep-link log `/tmp/obc-deeplinks-final.log`.

### Exact files changed by the fix

| File | Change |
| --- | --- |
| `src/domain/supportBundleText.ts` (new) | Pure text half moved out of `supportBundle.ts`: diagnostic types (`DiagnosticLogLevel` at `:20` through `DiagnosticBuildInfo` at `:79`), `REPORT_APP_VERSION` at `:18`, `redactSensitiveText` `:174`, `describeBrowserForSupport` `:204`, `redactDiagnosticEntry` `:232`, `formatSupportReportText` `:295`, `buildErrorLogsJson` `:385`, `buildSupportMailtoHref` `:415`, and the build-stamp helper. No `backupArchive` or `supportBundle` import. |
| `src/domain/supportBundle.ts` | Keeps the `.ZIP` builder and static `buildCompleteBackupZipFiles` import from `./backupArchive`; imports value functions at `:22` and types at `:23-27` from `./supportBundleText`; re-exports the moved types at `:28-37`; no value re-exports remain. |
| `src/components/diagnostics/useDiagnosticsBindings.ts:24-29` | Imports `buildErrorLogsJson`, `buildSupportMailtoHref`, `formatSupportReportText` from `../../domain/supportBundleText` instead of `supportBundle`. |
| `src/domain/__tests__/releaseReadiness.test.ts:89` | Path pin changed to `src/domain/supportBundleText.ts`. |
| `src/components/DevelopmentErrorBoundary.tsx:89` | Dynamic import for the crash-log text report now loads `../domain/supportBundleText`. |
| `src/components/CrashErrorBoundary.tsx:30,90,234` | Type import and both dynamic imports for report text and mailto helper now load `../domain/supportBundleText`. |
| `src/domain/__tests__/supportBundle.test.ts:12` and `src/storage/__tests__/supportBundleRedaction.test.ts:31` | Pure text helpers imported from `supportBundleText`; builder import stays in `supportBundle`. |
| `src/domain/README.md:152` | Names `supportBundleText.ts`. |
| `MODULES.md`, `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md`, `docs/agent/rules/AGENT_READING_MAP.md` | Regenerated by `npx tsx scripts/list-modules.ts --write`, `npx tsx scripts/verify-inventory.ts --write`, `npm run knowledge:write`, `npm run regen:agent-config` after the new file. |

### Checks on the final tree

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | PASS (0 errors). |
| Focused tests: `supportBundle.test.ts`, `releaseReadiness.test.ts`, `supportBundleRedaction.test.ts`, `crashErrorBoundarySupportSnapshot.render.test.tsx`, `archiveAndImportWorker.test.ts`, `storageBacklogResiduals.test.ts` | PASS — 7 files / 125 tests (the six support/diagnostic files plus `developmentErrorBoundary.render.test.tsx`). |
| `npm run verify:gates` | PASS — every gate in the gates half is green (after regenerating `MODULES.md`, `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md` and `AGENT_READING_MAP.md`). |
| `npm run build` | PASS — keeper build above (precache 126 entries, 4652.57 KiB Workbox). |
| `npm run verify:chunks` | PASS — 107 chunks, 610 static edges, 0 cycles; precache 126 entries / 4655 KiB; boot 21 chunks / 1195 KiB. |
| `npm run verify:hidden-omission` | PASS — 16 hidden screens absent; 126/133 entries, 107/112 chunks. |
| `npm run verify:bundle-budget` | PASS — dev preview (base /A3-5/): 115 chunks, 657 edges, 133 entries / 4973 KiB (5,092,236 B code precache, 116 B under); boot 21 chunks / 1198 KiB; keeper (base /): PASS. |
| `npm run verify:landing-tree` | PASS — no test-made file in the tree or in this branch's commits; 18 path(s) read, 7 named exemption(s) with a reason. |
| `npm run check:offline-deep-links` | PASS — 9 of 9 deep links opened offline after the check finishes Getting Started in the profile. |

### Limits

- One browser engine (headless Chromium, Playwright build 1255), fresh profile per width; no real phone, Firefox or Safari.
- Keeper build base `/` only; Admin walk used the dev-preview build at base `/A3-5/` (named above).
- Admin is hidden in the keeper build, so the two Admin findings apply to the dev-preview build only.
- The `.ZIP` and `.JSON` downloads were recorded as completed downloads with the app's own saved file name; downloaded bytes were not opened in another tool.
- The check finishes Getting Started in its fresh profile before cutting the network; a fresh profile that never finishes setup would show Getting Started over every route.

### Landing

Landed through the Merge Train; the landed commit and queue wait in seconds are in the work-order final report.
