SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Tab close and save durability — web half of the Windows proof — state — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19
**Job:** Check job from Bea, 2026-12-19 07:00 CST. The Windows shell check could not run in this Linux cloud sandbox (recorded in the wire entry and state page `tab-close-mid-write-2026-12-19.md`), so run the same three cases in the browser build at 390 × 844 and 1280 × 800. This is the web half of the Windows proof, not a Windows Tauri/WebView2 run.
**Chat / branch:** Freebuff chat, branch `freebuff/61d61a3395ed8dab67342250`.
**Base:** fresh `origin/main` at `0fdb973d489e4a7b59195761e316ce555e5f7594` (`0fdb973d4`). The branch fast-forwarded from `21fcb160a` to `0fdb973d4` before the walk.
**Build walked:** `npm run build` on `0fdb973d4`, exit 0; keeper build (`dev: false`); `dist/build.json` = `entry assets/index-BeiIdOGK.js`, `appVersion 0.1.0-alpha.3`, `builtAt 2026-12-19T13:08:41.594Z`, `commit 0fdb973d`, `dev false`.
**Result:** **PASS** — all three cases passed at 390 × 844 and again at 1280 × 800 (6 runs, 0 failures). No defect opened, no plan row added and no app code changed.

## PART 1 — FOR HUMANS

The browser build keeps save A after an early close during save B, keeps a save that closes right after its primary write commits, and keeps a save made while the network is turned off across an offline reopen and an online reopen. The same results appeared at phone width (390 × 844) and desktop width (1280 × 800). This proves the web build; it does not replace the still-needed real Windows 11 run of the Tauri/WebView2 shell.

### Build, data and method

| Item | Value |
| --- | --- |
| Server | Node static server on `0.0.0.0:3023` serving the repo `dist/`, `Cache-Control: no-store`; cloud preview host `https://pv-61d61a3395ed-agent37-dc2b25ae-b2e5-47d3-a5bc-4059a9e17298.freebuff.site/` |
| Browser | Cloud preview browser (Playwright), Chrome/158 user agent (`Windows NT 10.0; Win64; x64`), headless Chromium on Linux. Viewports 390 × 844, then 1280 × 800. Not a phone, installed PWA or Windows shell. |
| Storage lane | OPFS `db/pedigree_master.sqlite` (315,392 B; header `SQLite format 3` in every reopen) plus IndexedDB `pedigree_local_db` / `sqlite_files` key `pedigree_fallback_json` and `pedigree_write_epoch`; localStorage `pedigree.dbWriteEpoch.v1` |
| Real data set | Shipped fixture `scripts/fixtures/reflow-seed.json` (`Reflow Seed`, Rabbit) restored through the real `/import-export/` → `Restore / Replace (.JSON / .ZIP)` flow before each case. Baseline counts: animals 2 (2 active, 0 archived: `Reflow Buck` `RFLOW01` and `Reflow Doe` `RFLOW02`), careLogs 1, breedings 1, tasks 1, cages 2, shows 1, feedBatches 1, species 1, settings 1. |
| Reset between cases | Cleared the browser origin storage once before the first baseline, then restored the fixture with `Restore / Replace` before each case and waited 2.2 s. This refreshed the primary and fallback mirror to the baseline before the first save of each case. |
| Cut points | A harness init script wrapped `FileSystemFileHandle.prototype.createWritable` (`write`, `close`, `abort`) and `IDBObjectStore.prototype.put`, logging to localStorage `__fbWebProofLog` and reading config from `__fbWebProofConfig`. No app code was changed. **Early cut:** at the first `write:start` for `pedigree_master.sqlite`, hold 1.8 s, then close the tab. **Late cut:** at `close:end` for `pedigree_master.sqlite` (the primary write committed), hold 1.5–1.8 s before the save flow continues, then close the tab. In case 2 and case 3 the pre-close log had no `idb-put:pedigree_fallback_json` after `close:end`. |
| Reopen | `page.close({runBeforeUnload:false})`, then a new page at `/herd/`; wait 1.5–2.5 s. Each result was read from the visible Herd page and animal journal, the IndexedDB fallback mirror and epoch, localStorage, and the OPFS file size/header. |
| Network off | `context.setOffline(true)` plus a `Navigator.prototype.onLine` override returning false and an `offline` event during the save; service worker controlled the page before the cut. Reopen with the network still off used the service worker; then `context.setOffline(false)` and `onLine` true, close and reopen at `/herd/`. |

### Case results — 390 × 844

| Case | What was done | What was seen after reopen | Result |
| --- | --- | --- | --- |
| 1. Save A, start save B, close early during B | Restored baseline. Edited `Reflow Buck` (`reflow-sire`) to `Reflow Buck A390` and saved normally; mirror showed A390, `weight_grams` 4593, `updated_at` `2026-12-19T13:17:11.394Z`. Started editing the same animal to `Reflow Buck B390`; closed the tab at the first `write:start` on `pedigree_master.sqlite` (1.8 s hold); `cut:early` was logged. | Herd page showed `Reflow Buck A390`, `RFLOW01`, `Active (2)`; `Reflow Buck` and `Reflow Buck B390` were absent. Counts: animals 2, careLogs 1, breedings 1, tasks 1, cages 2, shows 1, feedBatches 1, species 1, settings 1. Target: `reflow-sire`, `Reflow Buck A390`, `weight_grams` 4593, `updated_at` `2026-12-19T13:17:11.394Z`. OPFS 315,392 B, valid SQLite header. Write epoch reason `initializeRecoverMissingSqlite`; the fallback mirror held A390 and was written by the recovery boot. | **PASS** — save A stayed; no earlier baseline and no save B |
| 2. Close right after a save commits | Restored baseline. Opened `Reflow Buck` → `Log Weight / Care`; Weight `11.5`, Short summary `Webproof late save`; clicked `Save Entry`; closed at `close:end` on `pedigree_master.sqlite` before any fallback-mirror write (`cut:late`). | Herd showed `Active (2)` and `Reflow Buck` at `11 lb 5 oz`. Mirror counts: animals 2, careLogs 2 (was 1), breedings 1, tasks 1, cages 2, shows 1, feedBatches 1, species 1, settings 1. New care log id `dd5a8fb8-487b-464d-ae06-bda2e22bf6b2`, animalId `reflow-sire`, type `Weight Check`, title `Webproof late save`, `weight_grams` 5131, date `2026-12-19`, created/updated `2026-12-19T13:17:52.447Z`; animal `reflow-sire` weight 5131, updated `2026-12-19T13:17:52.447Z`. Animal detail: `Weights & Care Journal (1 entry)`, row `Webproof late save 11 lb 5 oz`, `Dec 19, 2026 · Weight Check`. OPFS 315,392 B, valid SQLite header; boot refreshed the mirror (`idb-put:pedigree_fallback_json`); epoch reason `replaceSnapshot`. | **PASS** |
| 3. Network off during a late save, close, offline reopen, online reopen | Restored baseline; service worker controlled the page. Edited `Reflow Buck` to `Reflow Buck C390`, clicked `Save Rabbit`; during the late save at `close:end` (`cut:late`) turned the network off (`setOffline(true)`, `navigator.onLine` false, `offline` event), then closed the tab. Reopened `/herd/` with the network still off. Then turned the network on, closed and reopened `/herd/`. | Offline reopen loaded from the service worker (`sw` true, `online` false), showed `Offline Workspace Mode — all records saved locally on device.`, `Active (2)` and `Reflow Buck C390`; counts animals 2, careLogs 1, breedings 1, tasks 1, cages 2, shows 1, feedBatches 1, species 1, settings 1; target `reflow-sire`, `Reflow Buck C390`, `weight_grams` 4593, `updated_at` `2026-12-19T13:18:35.260Z`. OPFS 315,392 B, valid SQLite header; epoch reason `replaceSnapshot`; boot refreshed the mirror. Online reopen (`online` true, no offline banner) showed the same `Reflow Buck C390`, same timestamp and same counts; OPFS 315,392 B, valid SQLite header. | **PASS** |

### Case results — 1280 × 800

| Case | What was done | What was seen after reopen | Result |
| --- | --- | --- | --- |
| 1. Save A, start save B, close early during B | Restored baseline. Saved `Reflow Buck A1280` normally (mirror: `weight_grams` 4593, `updated_at` `2026-12-19T13:19:14.955Z`); started save B (`Reflow Buck B1280`), closed at the first `write:start` (`cut:early`, 1.8 s hold). | Herd showed `Reflow Buck A1280`; baseline and `Reflow Buck B1280` absent. Counts unchanged: animals 2, careLogs 1, breedings 1, tasks 1, cages 2, shows 1, feedBatches 1, species 1, settings 1. Target `reflow-sire`, `Reflow Buck A1280`, `weight_grams` 4593, `updated_at` `2026-12-19T13:19:14.955Z`. OPFS 315,392 B, valid SQLite header; epoch reason `initializeRecoverMissingSqlite`. Viewport confirmed 1280 × 800. | **PASS** |
| 2. Close right after a save commits | Restored baseline. Logged Weight `11.5`, Short summary `Webproof late save 1280`, clicked `Save Entry`, closed at `close:end` before a fallback-mirror write. | Herd `Active (2)`, `Reflow Buck` at `11 lb 5 oz`. Counts: animals 2, careLogs 2, breedings 1, tasks 1, cages 2, shows 1, feedBatches 1, species 1, settings 1. New care log id `77b7d36f-91ea-4288-8a2a-9c09ec8b9a56`, animalId `reflow-sire`, type `Weight Check`, title `Webproof late save 1280`, `weight_grams` 5131, date `2026-12-19`, created/updated `2026-12-19T13:19:49.462Z`; animal weight 5131, updated `2026-12-19T13:19:49.462Z`. Detail journal `Weights & Care Journal (1 entry)` row `Webproof late save 1280 11 lb 5 oz`, `Dec 19, 2026 · Weight Check`. OPFS 315,392 B, valid SQLite header; epoch reason `replaceSnapshot`; boot refreshed the mirror. | **PASS** |
| 3. Network off during a late save, close, offline reopen, online reopen | Restored baseline; service worker controlled the page. Saved `Reflow Buck C1280`; at `close:end` (`cut:late`) turned the network off and closed the tab. Reopened `/herd/` offline, then turned the network on and reopened. | Offline reopen (`sw` true, `online` false) showed `Offline Ready`, `Active (2)` and `Reflow Buck C1280`; counts animals 2, careLogs 1, breedings 1, tasks 1, cages 2, shows 1, feedBatches 1, species 1, settings 1; target `reflow-sire`, `Reflow Buck C1280`, `weight_grams` 4593, `updated_at` `2026-12-19T13:20:24.334Z`; OPFS 315,392 B, valid SQLite header; epoch reason `replaceSnapshot`. Online reopen (`online` true, normal header) showed the same record, timestamp and counts; OPFS 315,392 B. | **PASS** |

### Defect and plan

No case failed. No defect ID was opened. No plan file was changed; the earlier `workorder-windows-installer` TODO for a real Windows run remains open for the Windows shell half.

### What this could not do

- It did not run the Windows Tauri/WebView2 shell. It ran the web build in headless Chromium on Linux, so it is the web half only.
- Tab close was Playwright `page.close({runBeforeUnload:false})` after a harness-timed cut point, not a real user click on a browser tab and not an OS process kill.
- Network off was Playwright `context.setOffline(true)` with a `navigator.onLine` override and `offline` event, not a physical phone radio or Windows network adapter.
- The cloud browser profile was not a newly installed physical browser; origin storage was cleared once before the baselines, and each case restored the fixture baseline.
- Not tested: Windows Tauri/WebView2, installed PWA on a phone, Firefox, Safari, real network drop, power loss.

### Files changed

- New state page `docs/agent/state/tab-close-windows-web-half-2026-12-19.md`.
- One added row in `docs/README.md` and one added row in `docs/agent/README.md`.
- One appended wire entry in `docs/agent/team/wire/chats.md` and regenerated `docs/agent/team/wire/INDEX.md`.
- No app code, test, gate, ceiling, budget, `release.yml`, live deploy, master prompt or `AskKim/Pedigree` file changed.

### Housekeeping

- Stopped the local Node server PID 29874 on port 3023; removed `/tmp/fb-webproof-server.cjs`, `/tmp/fb-webproof-server.pid`, `/tmp/fb-webproof-server.log`, `/tmp/fb-webproof-build.log`, the temporary browser upload copy `/tmp/freebuff-browser-upload-qumnoqrw`, and the ignored `dist/` build output.
- No worktree, local queue branch, temp workspace folder or screenshot was created. `git status` is clean after landing.

## PART 2 — FOR AI / DEVELOPERS

- **Build stamp:** `dist/build.json` = `{"entry":"assets/index-BeiIdOGK.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-19T13:08:41.594Z","commit":"0fdb973d","dev":false}`; base `0fdb973d489e4a7b59195761e316ce555e5f7594`. `npm run build` exit 0; PWA precache 127 entries (4585.64 KiB).
- **Browser method:** Playwright cloud preview tab on `https://pv-61d61a3395ed-agent37-dc2b25ae-b2e5-47d3-a5bc-4059a9e17298.freebuff.site/`; `page.setViewportSize({width:390,height:844})` then `{width:1280,height:800}`; fresh page `page.close({runBeforeUnload:false})` and `context.newPage()` for reopen. Preview host maps to the sandbox Node server on port 3023 serving `dist/`.
- **Harness:** `page.addInitScript` and `context.addInitScript` installed `window.__fbWebProofHook`, resetting localStorage `__fbWebProofConfig` on each document, wrapping `FileSystemFileHandle.prototype.createWritable` (`write`/`close`/`abort`) and `IDBObjectStore.prototype.put` for `sqlite_files`. `write:start` logged file and byte length; `cut:early` held 1800 ms before `origWrite`; `close:end` logged after `origClose` resolved; `cut:late` held 1500–1800 ms before returning `close`. Playwright polled `__fbWebProofLog` for the cut type, then closed the page. In case 2 and case 3 the log before close ended at `cut:late:pedigree_master.sqlite` with no following `idb-put`, proving the close landed after the primary OPFS commit and before the app's fallback-mirror write continued.
- **Storage reads:** after reopen, page evaluate read OPFS `/db/pedigree_master.sqlite` (`getFile().size`, first 16 bytes) and IndexedDB `pedigree_local_db` → store `sqlite_files` keys `pedigree_fallback_json`, `pedigree_write_epoch`; localStorage `pedigree.dbWriteEpoch.v1`. Every result file was 315,392 B with header bytes `[83,81,76,105,116,101,32,102,111,114,109,97,116,32,51,0]` (`SQLite format 3\0`).
- **Case 1 epoch:** both early-cut reopens logged `reason: "initializeRecoverMissingSqlite"` in `pedigree.dbWriteEpoch.v1`, showing the primary was recovered from the fallback mirror; the mirror held the A name, A weight and A timestamp, never baseline or B.
- **Case 2 epoch:** both late cuts reopened with `reason: "replaceSnapshot"`; the primary was valid and held careLogs 2 and the new care log; boot log showed one `idb-put:pedigree_fallback_json` (boot refresh) after the empty pre-close mirror continuation.
- **Case 3 network:** localStorage `__fbForcedOffline` overrode `Navigator.prototype.onLine`; `context.setOffline(true)` and `window.dispatchEvent(new Event('offline'))` ran after `cut:late` and before page close. Offline reopen showed `navigator.serviceWorker.controller` true and `navigator.onLine` false; online reopen showed true/true. Records and timestamps were identical across offline and online reopens, with OPFS DB valid and mirror refreshed at boot.
- **Checks run:** browser build PASS on `0fdb973d4`; six browser runs PASS. Docs checks run after writing this page: `npm run audit:docs -- --check`, `npm run verify:readmes`, `npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:landing-tree` (see landing commit for results). No app code changed, so no unit test suite was rerun.
- **Landing:** landed through the Merge Train from `freebuff/61d61a3395ed8dab67342250` after merging fresh `origin/main`; queue branch removed by the train; chat branch kept.
