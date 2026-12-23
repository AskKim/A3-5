# MANUAL-OFFLINE-CLICKS-1 — Manual Offline Mode stops the app's own calls, lets the keeper's clicks through (2026-12-23)

**State page for:** `MANUAL-OFFLINE-CLICKS-1` (work order `AskKim/staging` `plans/workorder-manual-offline-clicks.yaml`).
**Kind:** behaviour fix on keeper click paths only. `src/storage/storageProtection.ts` adds one exported helper; the click guards in `AboutModal.tsx`, `useSettingsSyncBindings.tsx`, `HealthReferencePanel.tsx`, `useDiagnosticsBindings.ts`, `pedigreeAppWiring.ts` and `useTaskCalendarActions.ts` now read the browser-online value. No change to `isEffectiveOnline` (the flag it reads), `getEffectiveOnlineStatus`, the switch, the service worker, any automatic stop, any gate, cap, ceiling, boot lock, deploy file, prompt, `AGENTS.md` or `AskKim/Pedigree`. No new keeper words.
**Base:** fresh `origin/main` `f781753c5` (branch `freebuff/manual-offline-clicks-1`).
**Keeper build:** base `/`, entry `assets/index-DjTxt9et.js`, precache 125 entries (4639.99 KiB).
**Scratch flip build (walk only):** `src/app/contentPluginManifest.ts` set `healthReference` `defaultStatus: 'active'` for one build, entry `assets/index-BNwGETO1.js`, chunk `HealthReferencePanel-DE1WL9cF.js`, precache 125 entries (4694.22 KiB). The file was restored with `git checkout` before the keeper rebuild; the flip is not in the branch.
**Browser:** headless Chromium (Playwright build 1255), fresh persistent profile per width. Local static server on `127.0.0.1:3012` (keeper) and `127.0.0.1:3013` (scratch flip) with a JSON request log; external navigations are intercepted and aborted so the opened address is recorded and no real outside page loads.
**Screenshots:** `docs/agent/state/manual-offline-clicks-2026-12-23/` (8 files, 4 per width).

## PART 1 — FOR HUMANS

### Before and after at each click site (Manual Offline Mode on, browser online)

| Click site | Before | After |
| --- | --- | --- |
| About → `Project releases and app updates` | Guard read `isEffectiveOnline` (false with the switch on): alert `Turn off Manual Offline Mode to open links.`, link closed. | Opens `https://github.com/AskKim/Pedigree/releases`. No manual-offline alert. |
| Settings → Backup, Install → `See release builds` | Same guard: alert, link closed. | Opens `https://github.com/AskKim/Pedigree/releases/latest`. No alert. |
| Health Library → `Open Guide` | Same guard: alert, link closed. | Opens the Merck Veterinary Manual rabbit guide. Label reads `Online links ready`. No alert. |
| Diagnostics → `Open Email Draft` | Guard read the effective value: feedback `Turn off Manual Offline Mode to open links.`, no mailto. | Guard reads the browser-online value and opens the draft. |
| `Connect Google Calendar`, calendar refresh and confirm, calendar export queue | Guard read the effective value: refused with `Turn off Manual Offline Mode to sync Calendar.` or fell back to `.ics`. | Guard reads the browser-online value, so the click is held only when the browser is offline. |
| Platform bridge `openExternalUrl` (all outside links) | Wiring passed `getEffectiveOnlineStatus`, so the bridge itself refused while the switch was on. | Wiring passes `getBrowserOnlineStatus`; the bridge refuses only when the browser is offline. |

With the browser offline (`navigator.onLine` false) every site still refuses with the old sentence: `Turn off Manual Offline Mode to open links.` (the `.ics` fallback keeps its old `Device is offline —` prefix).

### What the walk saw (switch on through Developer → `Enable Manual Offline Mode`, both widths)

Same result at 390 × 844 and 1280 × 900. Counts are server hits from the request log.

| Step | Result |
| --- | --- |
| Switch on | `Disable Manual Offline Mode` shown; `pedigree_manual_offline_v1 = "true"`; worker active with 125 precache entries. |
| Reload of `/settings/`, 4 s wait | 1 `GET /sw.js`; 0 documents (`/settings/`, `/index.html`); 0 `/build.json`; flag still `"true"`. App's own calls stay stopped. |
| About → `Project releases and app updates` | Opened `https://github.com/AskKim/Pedigree/releases`; 0 manual-offline alerts; 0 server hits. |
| Settings → Calendar & Alarms → `Connect Google Calendar` | Button found and disabled: this build ships no Google OAuth Client ID. No manual-offline sentence shown; no request. |
| Browser offline → About → releases | `navigator.onLine` false; nothing opened; alert `Turn off Manual Offline Mode to open links.` |
| Health Library → `Open Guide` (scratch flip build) | Label `Online links ready`; opened `https://www.merckvetmanual.com/all-other-pets/rabbits/diseases-and-disorders-of-rabbits`; no manual-offline alert. |
| Browser offline → `Open Guide` (scratch flip build) | nothing opened; alert `Turn off Manual Offline Mode to open links.` |

A first walk with only the named guard fixes showed `Could not open external link for "Merck Veterinary Manual: Diseases of Rabbits".` The platform bridge's own `openExternalUrl` gate in `pedigreeAppWiring.ts` (lines 135 and 148) still read `getEffectiveOnlineStatus`. Those two wires were changed to `getBrowserOnlineStatus` as part of the same click guard, both builds were rebuilt, and the walk was repeated; the rows above are from the final tree. No console errors at either width.

### Screenshots

![390 × 844: About releases with Manual Offline Mode on, no alert](./manual-offline-clicks-2026-12-23/releases-manual-on-390.png)

![390 × 844: About releases with the browser offline, old sentence shown](./manual-offline-clicks-2026-12-23/releases-offline-390.png)

![390 × 844: Health Library with Manual Offline Mode on, guide opens](./manual-offline-clicks-2026-12-23/health-wiki-manual-on-390.png)

![1280 × 900: Health Library with Manual Offline Mode on, links ready](./manual-offline-clicks-2026-12-23/health-wiki-manual-on-1280.png)

![390 × 844: Health Library with the browser offline, old sentence shown](./manual-offline-clicks-2026-12-23/health-wiki-offline-390.png)

![1280 × 900: About releases with the browser offline, old sentence shown](./manual-offline-clicks-2026-12-23/releases-offline-1280.png)

## PART 2 — FOR AI / DEVELOPERS

### Method

1. Fresh `origin/main` `f781753c5`, branch `freebuff/manual-offline-clicks-1`, `npm run build`; copied `dist/` to `/tmp/moc-dist`.
2. Scratch flip build: set `healthReference` `defaultStatus: 'active'` in `src/app/contentPluginManifest.ts`, `npm run build`, copied `dist/` to `/tmp/moc-flip-dist`, restored the file with `git checkout --`, rebuilt keeper `dist/` and copied it to `/tmp/moc-dist`.
3. Served each copy on `127.0.0.1` with an SPA fallback and a JSON request log; external navigations are intercepted and aborted, and the attempted URL is recorded.
4. Fresh profile per width (390 × 844, 1280 × 900). Finished Getting Started with the empty workspace, then turned Manual Offline Mode on through Settings → Developer → `Open All Sections` → `Enable Manual Offline Mode`, waited for the worker and 125 precache entries.
5. Walked the reload, About releases, Settings Calendar, browser-offline refusal and (scratch flip build only) Health Library guide steps at both widths.

### Guards and lines changed on this branch

- `src/storage/storageProtection.ts:760` — new exported `getBrowserOnlineStatus()` returning `getConnectivitySnapshot().navigatorOnline`. `getEffectiveOnlineStatus()` and the snapshot are unchanged.
- `src/components/AboutModal.tsx:53` — `useConnectivityStatus().navigatorOnline`; click in `handleOpenReleases` at line 60.
- `src/components/settings-sync/useSettingsSyncBindings.tsx:460` — `useConnectivityStatus().navigatorOnline`; click in `openAndroidReleases` at line 811.
- `src/components/HealthReferencePanel.tsx:113` — `connectivity.navigatorOnline`; click in `handleOpenWiki` at line 264 and label at line 614.
- `src/components/diagnostics/useDiagnosticsBindings.ts:476` — `!connectivity.navigatorOnline`; `isOnline` returned at line 533 stays the effective value because it only routes the mailto anchor through that handler.
- `src/app/pedigreeAppWiring.ts:213` — Google Calendar `isOnline` wire passes `getBrowserOnlineStatus()`.
- `src/app/pedigreeAppWiring.ts:135` and `:148` — platform bridge and adapter `openExternalUrl` gates pass `getBrowserOnlineStatus`. `PlatformBridgeOptions.isOnline` is read only by `openExternalUrl` (`packages/engine/src/engine/bridge/platformBridge.ts:549`); the adapter's third argument is read only at `src/native/pedigreeBridge.ts:1306`.
- `src/hooks/workspaceStore/useTaskCalendarActions.ts:88` (export queue), `:142` (connect), `:197` (refresh), `:227` (confirm) — `getBrowserOnlineStatus()`.
- `src/app/pedigreeCalendarClient.ts:73-78` — `assertGoogleCalendarOnline` unchanged; it reads `hooks.isOnline`, now supplied by the line-213 wire.
- Automatic stops untouched: `getEffectiveOnlineStatus` and `isEffectivelyOnline` still drive the service worker install deferral and cache-first navigation, probe, weather, update checks, installer build check, `/ocr/*` refusal, route-open `/build.json` check and cloud sync. `consumeGoogleCalendarOAuthCallback` runs in a boot effect (`useWorkspaceShellEffects.ts:94`) but only acts when the URL or native result carries the pending state written by the Connect click, so it is the return leg of that click and uses the browser-online guard. No timer or boot path calls the four calendar read functions; `refreshGoogleCalendars` is the Settings refresh button only.

### Tests flipped (no loose matches)

- `src/components/__tests__/aboutModal.render.test.tsx:235` — old "keeps the releases link closed" replaced by two tests: switch on + browser online opens `https://github.com/AskKim/Pedigree/releases` with no alert; browser offline shows the exact sentence and opens nothing.
- `src/components/__tests__/healthAndSettingsPanels.render.test.tsx:136` — replaced by two tests: switch on + browser online opens `https://github.com/AskKim/Pedigree/releases/latest` with no alert; browser offline shows the exact sentence.
- `src/components/__tests__/healthReferencePanel.deep.render.test.tsx:413` — replaced by two tests: switch on + browser online opens the guide, shows `Online links ready`, no alert; browser offline shows the exact sentence.
- `src/app/__tests__/googleCalendarOffline.test.ts` — wired to `getBrowserOnlineStatus`; split into switch-on + browser-online (four reads and token exchange still call `fetch`), browser-offline (no `fetch`, exact sentence), and switch-off (unchanged).
- `src/hooks/__tests__/taskCalendarActionsResiduals.test.ts` — mock changed from `getEffectiveOnlineStatus` to `getBrowserOnlineStatus`; the refresh refusal test at line 449 now names browser offline and asserts the exact sentence; added a switch-on + browser-online queue test.
- `src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx:233` — not in the order's five, but it pinned the same old block with `setManualOfflineMode(true)`: now asserts switch on + browser online queues the Google sync, and browser offline falls back to `.ics` with its exact status sentence.

### Request tables (identical at 390 and 1280)

- Reload of `/settings/`, switch on, 4 s wait: `GET /sw.js` ×1; `GET /settings/` ×0; `GET /index.html` ×0; `GET /build.json` ×0.
- About releases click, switch on: server hits 0; external navigation `https://github.com/AskKim/Pedigree/releases` ×1; `Turn off Manual Offline Mode` in page text: no.
- Health wiki click, scratch flip build, switch on: server hits 0; external navigation `https://www.merckvetmanual.com/all-other-pets/rabbits/diseases-and-disorders-of-rabbits` ×1; `Turn off Manual Offline Mode` in page text: no.
- Browser offline (`ctx.setOffline(true)`): `navigator.onLine` false; releases and guide clicks record 0 external navigations and show `Turn off Manual Offline Mode to open links.`.

### Limits

- One browser engine (headless Chromium, Playwright build 1255), fresh profile per width; no real phone, Firefox or Safari.
- Keeper build base `/` only; no subpath deployment.
- Health Reference ships hidden and stubbed in the keeper build (`healthReference` `defaultStatus: 'hidden'`), so there is no Health Library door there. The wiki click was walked on the scratch flip build with only that one manifest line changed; `healthReferencePanel.deep.render.test.tsx` proves the same on the shipping tree.
- No build ships a Google OAuth Client ID, so `Connect Google Calendar` is disabled and was not pressed. The calendar guard is proven by `googleCalendarOffline.test.ts`, `taskCalendarActionsResiduals.test.ts` and `calendarExportAndGoogleSync.test.tsx`; no live Google sign-in or API call was walked.
- The Diagnostics support email click was not walked; its guard is the line-476 change and the existing `diagnosticsAndSupportPanel.deep.render.test.tsx` suite passes.

### Checks

All run on the final tree:

- `npm run verify:gates` — PASS.
- `npm run verify:landing-tree` — PASS.
- `npm run build` — PASS (keeper build above).
- Focused tests: 6 flipped/related files 125 pass; 7 bridge, wiring, diagnostics and calendar files 137 pass.
- `git diff --check` — PASS.
