SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Offline readiness — what works with no network, and what reaches it

**Last-Edited Timestamp:** 2026-12-15

Job 14 of `docs/agent/state/IDLE_WORK.md`, Tier A: look, measure, write one file. Its done-when: "What works with no network at all, and what fails with a message that explains itself. Done when both lists exist."

## PART 1 — FOR HUMANS

### What this page is, and how it was checked

Two lists. The first is what a keeper can still do with the phone in airplane mode, and the code that makes each one local. The second is everything that needs the network, the exact words the keeper sees when it is not there, and whether those words say what happened and what to do next.

How it was checked: by reading the code paths on 2026-12-14, file by file. Nothing here was run on a phone with the network cut, so this page proves where a request comes from, not what a keeper sees on a real screen. `npm run check:offline-deep-links` is the tool that opens real routes with the network cut; this page does not replace it.

### List one — what works with no network at all

Each row is an action a keeper does, and the file that keeps it on the device.

| What the keeper does | Why it is local | The file that proves it |
| --- | --- | --- |
| Add or edit an animal | Written to the phone's own database (SQLite on OPFS, IndexedDB behind it). No request on the path. | `saveAnimal` in `src/storage/webSqliteEntityWrites.ts:202` |
| Record a breeding / a litter | Same database write. | `saveBreeding` in `src/storage/webSqliteEntityWrites.ts:327` |
| Log a weight | A weigh-in is a care log with `weightGrams`; it is saved on the device like any care log. | `store.addCareLog` in `src/components/HerdScreen.tsx:925` → `saveCareLog` in `src/storage/webSqliteEntityWrites.ts:412` |
| Add a photo | The picture is shrunk on the device with a canvas and stored in the database. No upload. | `src/storage/webImageOptimizer.ts`, `src/storage/photoHydration.ts` |
| Print a pedigree, a certificate or a roster | The page is built in the app, then handed to the browser's print (`window.print()`) or to the Android shell's print bridge. | `src/components/PrintPreviewModal.tsx:605`, `:753`, `:775` → `printDocument` in `src/engine/bridge/platformBridge.ts:472` |
| Export a file (CSV, JSON, `.ICS`, PDF) | Made in memory or in the OPFS scratchpad, then saved with a blob download, the share sheet, or the native save bridge. | `src/utils/webFileActions.ts` (`downloadBlobDirect`, `downloadTextFile`), called from `src/hooks/workspaceStore/useSyncActions.ts:556` |
| Take a backup out | The backup is assembled from local records and saved by the same download path. | `src/utils/webFileActions.ts` + `src/hooks/workspaceStore/useSyncActions.ts` |
| Restore a backup in | The file is read and checked in the app; no server is asked. | `src/domain/workspaceBackupParsing.ts`; the schema refusal is proved in `src/domain/__tests__/schemaStampGuard.test.ts` (job 24) |
| Look at a pedigree | Drawn from the records already on the phone. The PDF is built in the app. | `src/app/pedigreePdfActions.ts`, `src/components/pedigree/PedigreeCanvas.tsx` |

Two things a keeper should know about that list:

- The second scan of a paper pedigree is local; the first one is not. The scan engine is not in the installed app. See list two.
- A screen that was never opened online can fail offline in one case: the Development console and the diagnostics ledger are not installed with the app, so their first open needs the network. Every normal screen is installed.

### List two — what needs the network, and what the keeper is told

| Path | The exact sentence the keeper sees | Does it say what happened, and what to do? |
| --- | --- | --- |
| A paper pedigree scan, first time, engine not yet downloaded | `Offline or OCR language pack uncached — photo preview is ready below so you can type or verify pedigree slots manually.` (a PDF page gets the same message with the reason named in brackets) | Half. The way out is there and the photo is shown. "Language pack uncached" is a developer's phrase, not a keeper's. |
| A feed-tag scan, first time | `Offline or OCR language pack uncached — tag photo was saved cleanly. Enter the lot number manually.` | Yes. It says the photo is safe and what to type. Same jargon word. |
| The optional weather strip, offline | `Offline — showing last cached forecast if available.` | Yes. |
| The optional weather strip, while Manual App Offline Mode is on | `Manual App Offline Mode active — weather fetch paused.` | Half. It says what happened; it does not say where the switch is (Development). |
| Weather, network dead but the browser thinks it is online | `Could not reach Open-Meteo — check your internet connection and try again.` | Half. It names a company the keeper has never heard of instead of "the weather service". |
| Weather location search, Manual App Offline Mode on | `Manual App Offline Mode is enabled. Disable it in Development to search locations, or enter coordinates manually.` | Yes. This is the best offline sentence in the app: it names the switch and the way out. |
| Google Calendar hand-off, offline | `Device is offline — Downloaded 3 calendar events (.ICS).` | Yes. A file appears and the sentence names it. |
| Google Calendar sign-in, on any network | `Direct Google Calendar sign-in is disabled (Firebase removed). Use offline .ICS export or browser calendar links instead.` | No. "Firebase removed" is a reason for developers, not for a keeper. |
| Optional cloud-folder sync, offline | `Device appears offline — local workspace edits remain safely queued.` | Yes. |
| Cloud-folder sync, switched on but with no token | `Connect an in-memory cloud access token first.` | Half. What to press is not named, and "in-memory access token" is jargon. |
| A screen whose file was removed by a new deploy | `This screen could not load because a file it needs did not download. It could not fetch <file>, which the new version replaced. Reload to get the new version. Your records are safe.` | Yes, in plain words. With no network the app does not try the automatic reload (`src/utils/lazyRoute.tsx:241`), so the keeper is told to reload rather than reloaded. |
| The update check (`version.json`, same origin) | Nothing. It returns `offline` and stays quiet. | Nothing is shown, and nothing needs to be: the app still opens. |
| Links out (releases page, feed maker and health reference links) | The browser's own error, not the app's. | No. The app hands the address to the browser and cannot word the failure. |

The one pattern: every network path in the app has an offline answer, and the answers that name a company, a library or a token are the ones that do not explain themselves. Two of those are cheap to reword; neither is fixed here, because this job only records.

### The Manual App Offline Mode switch

The switch sits in Development (`src/components/development/RuntimeSyncWorkspace.tsx:149`), and its state lives in `src/storage/storageProtection.ts` (`setManualOfflineMode`, read back by `getConnectivitySnapshot`). Turning it on changes one value: `getEffectiveOnlineStatus()` returns false. Everything that asks that question stops. Everything that does not ask still runs.

What it holds back:

| Held back | Where the gate is |
| --- | --- |
| The live reachability probe and its clock-skew reading | `src/storage/storageProtection.ts:805` — `Skipped probe: Manual App Offline Mode is enabled.` |
| The weather forecast and the location search | `src/storage/weatherForecast.ts:130`, `:222` |
| Cloud-folder sync, both the automatic and the manual run | `src/storage/cloudAppFolderSync.ts:849`; the sync is off by default (`src/domain/cloudAppFolderSync.ts:308`) |
| The update check and its focus/visibility re-checks | `src/storage/pwaUpdateManager.ts:361`, `:418` |
| The Google Calendar push (it falls back to the local `.ICS` file instead) | `src/hooks/workspaceStore/useTaskCalendarActions.ts:88`, `:213` |
| The online dot on the install prompt | `src/app/ports/installPrompt.tsx:33` |

What still goes out while the switch is on:

| Still reaches the network | Why the switch cannot stop it |
| --- | --- |
| The first scan's OCR engine files (`worker.min.js`, the WASM core, `eng.traineddata.gz`) | The scanner asks `navigator.onLine`, not the switch (`src/storage/pedigreeOcrScanner.ts:639`, `src/storage/feedTagOcr.ts:183`), and the service worker's OCR route is cache-first with a live fetch on a miss (`src/sw.ts:342`) |
| Every page open: the service worker asks the origin first, then falls back to the installed copy | The worker cannot read the page's switch; `fetch(request)` runs before the cache (`src/sw.ts:244`) |
| The service worker itself, its precache download and its update | The browser installs and updates the worker outside the page's control (`src/sw.ts:355`) |
| Links out, and the OAuth redirects for cloud sync and Google Calendar | They are navigations the keeper starts (`src/storage/cloudAppFolderSync.ts:661`, `src/utils/googleCalendarClient.ts:433`) |
| A shared file arriving through the share sheet | The share is a page load to the app's own address, handled by the worker |

So the switch is an app-level brake, not a device-level one. A keeper who needs nothing to leave the phone uses airplane mode; the switch keeps the app's own habits quiet, and five things still leave.

**Named at the switch, 2026-12-15.** The Manual Offline panel in Development (Runtime & Sync → Connectivity Governor & Clock Causality) now says this in plain words beside the switch, before and while it is on: `Manual Offline Mode holds the app's own checks. These five can still use the network while it is on:` followed by the five paths — the first paper pedigree or feed-tag scan downloading the scan engine, every page open asking the server for a newer page, the offline helper (the service worker) downloading its own files on install, the offline helper updating itself, and outside links, sign-in pages and shares sent to the app — and `Use airplane mode when nothing may leave the phone.` The five paths are not blocked and behave as before. Blocking the worker's install and update is not in the page's hand (the browser does both, and removing the worker would remove offline support); blocking a link, sign-in or share the keeper starts would break a deliberate action; blocking the worker's origin-first page fetch would risk the deploy-mismatch recovery path. Naming them beside the switch is the smaller honest shape. Recorded in `docs/agent/state/manual-offline-five-network-paths.md`.

### What this page does not claim

- No keeper walk with the network cut was done for this page. Job 43 and job 47 of the idle list are that walk.
- Whether the OCR engine is already in the cache on a given phone is not measured here. The rule is: first scan online, every later scan offline.
- No message was changed. Two wording problems are recorded in list two for a decision, not fixed.

## PART 2 — FOR AI / DEVELOPERS

### Method and its limits

Read-only. Files read on 2026-12-14: `src/storage/storageProtection.ts`, `src/storage/weatherForecast.ts`, `src/storage/cloudAppFolderSync.ts`, `src/storage/ocrEngineAssets.ts`, `src/storage/pedigreeOcrScanner.ts`, `src/storage/feedTagOcr.ts`, `src/storage/pwaUpdateManager.ts`, `src/sw.ts`, `src/utils/googleCalendarClient.ts`, `src/utils/lazyRoute.tsx`, `src/utils/webFileActions.ts`, `src/hooks/workspaceStore/useTaskCalendarActions.ts`, `src/hooks/workspaceStore/useBreedingAndTasks.ts`, `src/components/BreedingCalendarPanel.tsx`, `src/components/development/RuntimeSyncWorkspace.tsx`, `src/components/PrintPreviewModal.tsx`, `src/components/HerdScreen.tsx`, `src/components/PedigreeOcrScannerPanel.tsx`, `src/storage/webSqliteEntityWrites.ts`. Nothing was executed against a device or a cut network; a claim below is a call path or a string literal, never an observation.

### The nine local actions, with the write each one ends in

| Action | Terminal write | Network calls on the path |
| --- | --- | --- |
| Add/edit animal | `saveAnimal` (`src/storage/webSqliteEntityWrites.ts:202`) | none |
| Breeding / litter | `saveBreeding` (`:327`) | none |
| Weight | `saveCareLog` (`:412`), `weightGrams` parsed in `src/components/HerdScreen.tsx:914` | none |
| Photo | canvas re-encode in `src/storage/webImageOptimizer.ts`, read back in `src/storage/photoHydration.ts` | none |
| Print | `IPlatformBridge.printDocument` (`src/engine/bridge/platformBridge.ts:472`) → native `requestPrint` or `host.print()` (`:527`) | none |
| Export | `downloadBlobDirect` / `downloadTextFile` / `shareTextFileOrDownload` (`src/utils/webFileActions.ts`) | none (`navigator.share` is OS-level) |
| Backup out | `src/hooks/workspaceStore/useSyncActions.ts:556` → `downloadBlobDirect` | none |
| Restore in | `src/domain/workspaceBackupParsing.ts`; schema refusal in `src/domain/__tests__/schemaStampGuard.test.ts` | none |
| Pedigree / PDF | `src/app/pedigreePdfActions.ts` (`buildAndDownloadPedigreePdf`, `buildAndDownloadBlankPedigreePdf`) | none |

### The network paths, verified

1. **OCR engine, first scan.** Assets are same-origin, never the CDN: `OCR_ENGINE_PATHS` in `src/storage/ocrEngineAssets.ts:35` is spread into `createWorker` at `src/storage/pedigreeOcrScanner.ts:213` and `src/storage/feedTagOcr.ts:94`; the files are `public/ocr/*` under `import.meta.env.BASE_URL`. Not precached; `src/sw.ts:342-350` is a cache-first route over the three exact file names. Consequence: the first scan needs one successful fetch of ~6.6 MiB from the app's own origin; every later scan is served from `ocr-engine` cache. Failure strings: `src/storage/pedigreeOcrScanner.ts:588` (PDF pages) and `:643-644` (image), `src/storage/feedTagOcr.ts:185-187`. Status is `offline_manual` (`:55`), and the preview is shown so manual entry is possible.
2. **Weather strip.** Opt-in: the fetch effect runs only when `weatherConfig.enabled` is true and both coordinates are set (`src/components/BreedingCalendarPanel.tsx:146-166`). Gates on `getConnectivitySnapshot()` (`src/storage/weatherForecast.ts:130`, `:222`); 6 s `AbortController`; three hosts: `geocoding-api.open-meteo.com`, `api.open-meteo.com`; last bundle cached in `localStorage` (`pedigree.weatherForecast.cache.v1`, 3 h TTL) so an offline open shows the cached week.
3. **Google Calendar hand-off.** The direct client is disabled: `signInGoogleCalendar` throws `Direct Google Calendar sign-in is disabled (Firebase removed). Use offline .ICS export or browser calendar links instead.` (`src/utils/googleCalendarClient.ts:114-126`). The live hosts in that module (`www.googleapis.com`, `oauth2.googleapis.com`, `accounts.google.com`) are reachable only through `connectGoogleCalendar`, which needs a client ID or a pasted token (`src/hooks/workspaceStore/useTaskCalendarActions.ts:150-180`); with no token the screen asks for one and does not call out. Offline, the export path turns into a local `.ICS` download with a prefix: `Device is offline —` (`:88-93`, `:213-218`), and a partial Google failure falls back the same way (`:251-264`). The suffix sentence is built in `src/hooks/workspaceStore/useBreedingAndTasks.ts:195-199`. `.ICS` content and the `calendar.google.com/render` prefill link are built locally (`src/domain/calendarExport.ts:731`); the prefill link only opens a browser tab.
4. **Optional cloud-folder sync.** Off by default (`createDefaultCloudSyncState`, `src/domain/cloudAppFolderSync.ts:308`). Gates: manual run checks `enabled`, the quota breaker, then `isOnline()` (default `getEffectiveOnlineStatus`, `src/storage/cloudAppFolderSync.ts:849`) and an in-memory token, in that order (`:900-925`); the automatic run goes through `shouldRunAutomatedCloudSync`. Hosts: `www.googleapis.com` (Drive `appDataFolder`), `graph.microsoft.com` (OneDrive `approot`), `login.microsoftonline.com`, `oauth2.googleapis.com`. Tokens are memory-only (`memoryTokensByProvider`); failures never roll back a local write, and a 403/507 trips a circuit breaker with a toast instead of blocking saves.

Two further same-origin paths, for completeness: the update gate fetches `./version.json` and `./status.json` uncached (`src/storage/pwaUpdateManager.ts:284`, `:325`), and the connectivity probe fetches `./version.json?_probe=<ts>` (`src/storage/storageProtection.ts:837`). Both are same-origin, both return a quiet "offline" rather than a message.

### Manual App Offline Mode: the exact gate map

One boolean, six consumers, and one big gap.

- `setManualOfflineMode` (`src/storage/storageProtection.ts:762`) writes `localStorage['pedigree_manual_offline_v1']` (scoped) and sets `probeDetailState`.
- `getConnectivitySnapshot` (`:727`) folds it into `reason: 'manual_offline'`; `getEffectiveOnlineStatus` (`:755`) is the only thing most callers read.
- Answering it: the probe (`:805`), weather (`:130`, `:222`), cloud sync (`src/storage/cloudAppFolderSync.ts:849`), the update check (`src/storage/pwaUpdateManager.ts:361`, `:418`, `:454`, `:556`), the Google push fallback (`src/hooks/workspaceStore/useTaskCalendarActions.ts:88`, `:213`), the install prompt's online dot (`src/app/ports/installPrompt.tsx:33`).
- Not answering it: the OCR scanners (they read `navigator.onLine` only — `src/storage/pedigreeOcrScanner.ts:639`, `src/storage/feedTagOcr.ts:183`), the service worker's OCR cache-first route (`src/sw.ts:342`), the service worker's navigation fetch (`src/sw.ts:244`), worker install/update (`src/sw.ts:355`), and every navigation the keeper starts. Since 2026-12-15 the Manual Offline panel in Development (`src/components/development/RuntimeSyncWorkspace.tsx`) names these five paths beside the switch, pinned by a test in `src/components/__tests__/developmentScreen.deep.render.test.tsx`; none of them is blocked.

`navigator.onLine` is not the same question as the switch, and the two disagree by design: airplane mode makes the OCR path offline, the switch does not. So "nothing reaches the network while the switch is on" (idle job 45's done-when) is not true today, and the five things that do are named above. Recording that is this job's finding; job 45 is the one that decides whether it is a defect.

### Sentence verdicts, for whoever words the fix

| String | Location | Verdict |
| --- | --- | --- |
| `Offline or OCR language pack uncached — photo preview is ready below so you can type or verify pedigree slots manually.` | `src/storage/pedigreeOcrScanner.ts:643` | Way out present; "language pack" is jargon |
| `Offline OCR language pack uncached (<reason>). Scanned page image is shown so you can enter pedigree slots manually.` | `:588` | Same, plus an internal reason in brackets |
| `Offline or OCR language pack uncached — tag photo was saved cleanly. Enter the lot number manually.` | `src/storage/feedTagOcr.ts:185` | Way out present; same jargon |
| `Could not reach Open-Meteo — check your internet connection and try again.` | `src/storage/weatherForecast.ts:39` | Names the vendor, not the thing |
| `Manual App Offline Mode active — weather fetch paused.` | `src/storage/weatherForecast.ts:229` | Cause only; the search message at `:136` is the model to copy |
| `Direct Google Calendar sign-in is disabled (Firebase removed). Use offline .ICS export or browser calendar links instead.` | `src/utils/googleCalendarClient.ts:125` | Cause is a developer fact |
| `Connect an in-memory cloud access token first.` | `src/storage/cloudAppFolderSync.ts:920` | Jargon; the button is not named |
| `Device appears offline — local workspace edits remain safely queued.` | `src/storage/cloudAppFolderSync.ts:906` | Good |
| `Device is offline — Downloaded N calendar events (.ICS).` | `src/hooks/workspaceStore/useBreedingAndTasks.ts:196` | Good |
| `This screen could not load because a file it needs did not download. … Reload to get the new version. Your records are safe.` | `src/utils/lazyRoute.tsx:212` | Good; no auto-reload with `navigator.onLine === false` (`:241`) |

### What is left, and the next job this revealed

- Job 43 and job 47 (the offline day walk and the offline cold boot) are still the only way to see these sentences on a screen. This page says which string exists, not how it reads at 360 px.
- The next job this revealed: **job 45** is now answerable from this page's gate map rather than from scratch — five paths still leave with the switch on (the first scan's OCR engine files, every page open's fetch in the worker, worker install and update, keeper-initiated navigations including the OAuth redirects, and a shared file arriving through the share sheet), each with its file cited here.
- Nothing in the app was changed by this job, and no gate was added.
