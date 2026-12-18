SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Network fresh-eyes pass — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a fresh-eyes "what else could go wrong" pass on the network family, from Casey's work order. I read `NETWORK_GAIN_LOSS_2026-12-17.md`, the merged pass-one page history, `NETWORK_EDGE_CASES_2026-12-17.md` and the plan `workorder-network-gain-loss-1.yaml`, then looked for network failure modes that are not already rows. No app code was changed.

**Result:** **8 new checkable defects** recorded as `NETWORK-GAIN-LOSS-1-R` through `-Y`. Each failed a temporary probe on fresh `origin/main` `abdc593d9`. Items already covered by existing rows are listed at the end and were not added.

### New candidates

| Id | What the keeper does | What goes wrong today | Files / surface | How to check at 390 x 844 |
| --- | --- | --- | --- | --- |
| **R** | Opens Settings → Developer → Runtime & Sync from a deep page such as `/herd/` and presses **Test Live Reachability & Time** on working Wi-Fi. | `probeNetworkConnectivity` defaults to the relative URL `./version.json`, which resolves to `/A3-5/herd/version.json` on a deep path. The 404/HTML answer marks the connection `unreachable` / captive even though the app is online. | `src/storage/storageProtection.ts`; Developer console Runtime & Sync. | Open `/A3-5/herd/`, then Settings → Developer → Runtime & Sync and press **Test Live Reachability & Time**; expect Reachable, but the probe reports unreachable/captive. |
| **S** | Opens Admin → Installer builds on a slow, stalled or captive connection. | `AdminInstallerBuildsPage` passes only an unmount signal and `fetchInstallerBuilds` has no timeout on its GitHub fetches, so the page can stay on `Checking the newest builds on GitHub…` forever. | `src/components/AdminInstallerBuildsPage.tsx`, `src/app/installerBuilds.ts`; Admin Installer builds. | At 390 x 844 on Admin → Installer builds, stall or black-hole the GitHub request; after 8 s expect a plain failure and **Check again**, but the page remains on the loading status. |
| **T** | Turns Manual Offline Mode on, then opens Admin → Installer builds or triggers the About build-stamp check. | `defaultIsOffline()` in `installerBuilds.ts` and `isOfflineNow()` in `AdminBuildStamp.tsx` only look at `navigator.onLine === false`; neither checks Manual Offline Mode. The checks still call GitHub / `build.json` while the keeper asked the app to stay offline. | `src/app/installerBuilds.ts`, `src/components/AdminBuildStamp.tsx`; Admin Installer builds and About build stamp. | Enable Manual Offline Mode in Developer, then open Admin → Installer builds; expect the offline message and no request, but GitHub is called once. The build stamp does the same. |
| **U** | Changes the weather location by choosing a search result or saving manual coordinates. | Both `handleSelectLocation` and `handleSaveManualCoordinates` persist settings and immediately call `fetchWeeklyWeatherForecast({ forceRefresh: true })`, while the settings-change effect also fetches the new coordinates. Two concurrent Open-Meteo requests go out and race. The manual handler also omits `setWeatherFailed(...)`; today the effect's second request masks that, so fixing only the duplicate needs that line added too. | `src/components/BreedingCalendarPanel.tsx`; Weather drawer in Breeding Calendar. | Open Breeding Calendar → Weather, save manual coordinates while watching the network panel; expect one forecast request, but two are sent. |
| **V** | Has the app open in two tabs and turns Manual Offline Mode on in tab A. | `manualOfflineState` lives in memory and the module has no `storage` event listener for `pedigree_manual_offline_v1`; only tab A notifies the service worker. Tab B keeps showing online and can still start weather, update or Admin network calls. | `src/storage/storageProtection.ts`; header/Developer status and other open tab. | Open two tabs of the app, enable Manual Offline Mode in tab A, switch to tab B; expect tab B to show manual offline and disable online actions, but its snapshot stays online. |
| **W** | Sees a new version in the build stamp, loses network (or is already offline), and presses **Reload** to update. | `reloadFromNetwork()` unconditionally unregisters every service worker and deletes every cache before `location.replace(?fresh=…)`. With no network, the reload has no cached app shell to fall back to and the keeper loses the installed copy. | `src/components/AdminBuildStamp.tsx`; About/Settings build stamp Reload. | At 390 x 844 open Settings with an update ready, cut the network, then press Reload; expect the cached app to still open, but the worker and caches are deleted first. |
| **X** | Is on a captive portal/proxy or failing server that answers with an error status and a wrong `Date` header. | The probe, About build stamp and Google Calendar client record the server `Date` header before checking `res.ok` or the payload, so a 403/503 error sets the app's core clock skew. Existing row N covers only `fetchJsonNoStore` in `pwaUpdateManager`; these callers are not fixed by N. | `src/storage/storageProtection.ts`, `src/components/AdminBuildStamp.tsx`, `src/utils/googleCalendarClient.ts`; Developer probe, About check, Google Calendar. | Return HTTP 503 with a wrong future `Date` header for `version.json`/`build.json`, then run the Developer probe or About check; expect no clock-skew warning, but a skew is recorded. |
| **Y** | Is offline and the phone's clock gets corrected backward (time sync or manual change) while rolling backups are near the cap. | Rolling backups are stamped with raw `Date.now()` adjusted clock and pruned by sorting `savedAtIso` newest-first. After a backward jump the new backup looks older than the existing ones and is deleted immediately, leaving only older recovery points. | `src/storage/storageProtection.ts`; local rolling recovery backups. | Make two saves with rolling backups at the cap, move the device clock back one minute, make a third save; expect the newest save in Developer rolling backups, but the new backup is pruned. |

### Not added — already covered

- `cacheFirst` quota failure — row K.
- Update manifest hang and `registration.update()` hang — `UPDATE-CHECK-HANG-1` / P and row L.
- Captive-portal `Date` header in `fetchJsonNoStore` — row N (X is the other callers).
- Service-worker navigation timeout on flaky signal — `SW-NAV-FLAKY-1`.
- Weather cache / stale-shell reload marker clock skew — rows I and J.
- Fresh offline reload fallback and update-check offline chain — row O and case 16 / P.
- Manual Offline Mode stale notice and skipped probe while manual offline — fixed earlier / existing probe guard.
- Captive portal without an automatic re-probe and reconnect without auto-retrigger — `CAPTIVE-NO-AUTOCHECK-1` and `ONLINE-NO-RETRIGGER-1`.
- Storage full during weather cache, cloud sync, photo add and OPFS — edge-case #14 ruled out; `cacheFirst` is K.
- Two-tab save conflicts — `TWO_TABS.md`; not a network defect.
- Installer GitHub unreachable wording/CSP and Back Up Now offline — `INSTALLER-GITHUB-UNREACHABLE-MSG-1` and existing offline walks.
- LostAndFound / Prompts no timeout — edge-case case 23.

## PART 2 — FOR AI / DEVELOPERS

- **Base:** fresh `origin/main` `abdc593d9e2e2df821b4afee60ef15ba62ae1682`; branch `freebuff/9d193ec95c1d2791d231d2e9`; docs only. No app code, gates, ceilings, boot-locked files or prompts changed.
- **Read:** `docs/agent/findings/NETWORK_GAIN_LOSS_2026-12-17.md`, `docs/agent/findings/NETWORK_EDGE_CASES_2026-12-17.md`, `docs/plans/workorder-network-gain-loss-1.yaml`, and the source files named in the table.
- **Temporary probes:** `src/storage/__tests__/networkFreshTmp.test.ts` and `src/components/__tests__/networkFreshUiTmp.test.tsx`; command `npx vitest run src/storage/__tests__/networkFreshTmp.test.ts src/components/__tests__/networkFreshUiTmp.test.tsx`; all eight defect probes failed on current code as expected, then both files were removed.
- **Exact failing evidence:**
  - R: probe returned `reason === 'captive_or_unreachable'` where `'online'` was expected.
  - S1: after 60 s of fake timers the Installer builds page still had `role="status"` `Checking the newest builds on GitHub…` and no alert.
  - S2: with `setManualOfflineMode(true)` and `navigator.onLine === true`, the Installer builds page called `fetch` once (`https://api.github.com/repos/AskKim/A3-5/commits/main`).
  - T: saving manual coordinates called `fetchWeeklyWeatherForecast` 2 times where 1 was expected.
  - U: a `storage` event setting `pedigree_manual_offline_v1` to `true` left `useConnectivityStatus().manualOffline === false`.
  - V: offline `reloadFromNetwork()` called `unregister` once where 0 was expected (and the same code path deletes every cache).
  - X: a 503 response with a future `Date` header recorded a skew of `119181` ms instead of `null`.
  - Y: after a backward clock correction the rolling list kept 2 entries but the new `animalCount: 3` backup was absent (pruned).
- **Source references:** `src/storage/storageProtection.ts` (`probeNetworkConnectivity` 742-810, relative default 764, Date header 777-780; manual offline state 540/568/688 and hook listeners 837-842; rolling backup write/prune 294-370); `src/components/AdminInstallerBuildsPage.tsx` 174-205; `src/app/installerBuilds.ts` 512-536 and GitHub fetch helper 447-460; `src/components/BreedingCalendarPanel.tsx` effect 148-180, `handleSelectLocation` 285-310, `handleSaveManualCoordinates` 313-347; `src/components/AdminBuildStamp.tsx` `isOfflineNow` 221, `reloadFromNetwork` 165-205, Date header 291; `src/utils/googleCalendarClient.ts` `onServerDateHeader` at 161/230/245/636/717/801/856.
- **Note on U:** a separate manual-coordinate missing-Retry probe passed today because the duplicate effect request sets `weatherFailed`. Do not record missing Retry as a current standalone defect; the acceptance for U requires the manual handler to set `weatherFailed` if the duplicate request is removed.
- **Limits:** no live 390 x 844 browser walk for these new chains; evidence is code inspection plus focused jsdom/vitest probes. No real phone or real network handoff was used.
- **Housekeeping:** temporary probe files removed; no app code or existing plan rows/statuses changed; findings page and plan rows R–Y added; README rows updated in `docs/README.md` and `docs/agent/README.md`; generated plan state regenerated with `npm run plans:index -- --write` if required; working tree left with only the intended docs/plan changes.
