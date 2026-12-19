SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `NETWORK-GAIN-LOSS-1-N` and `NETWORK-GAIN-LOSS-1-X` response Date-header clock skew

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

The app no longer sets its clock skew from an error page or a captive portal. Before this fix,
the update check, the connectivity probe, the About build stamp, the Google Calendar client and the
cloud sync transport read the response `Date` header before they checked whether the response was
good. A 503 proxy error or a captive portal page with a wrong clock could move the app's clock.
Now every one of them reads the `Date` header only after the response status and content are
accepted. A rejected response leaves the recorded skew unchanged.

## PART 2 — FOR AI / DEVELOPERS

- **Defects:** `NETWORK-GAIN-LOSS-1-N` and `NETWORK-GAIN-LOSS-1-X`, rows in
  `docs/plans/workorder-network-gain-loss-1.yaml`; the earlier findings page
  `NETWORK_FRESH_EYES_2026-12-18.md` is retired and removed in `ea885b4aa` and is listed in
  `docs/agent/state/findings-retirement-landed-2026-12-18.md:96`.
- **Fix commit:** `6951816db` on fresh `origin/main` `95816bdf9`.
  - `src/storage/storageProtection.ts` adds `recordAcceptedResponseDateSkew(response)`: it returns
    null when `response.ok` is false, otherwise it calls `recordServerDateHeaderSkew` with the
    response `Date` header. Callers invoke it only after status and payload are accepted.
  - `src/storage/pwaUpdateManager.ts` (`fetchJsonNoStore`): records only after `res.ok`, the
    content-type check and `res.json()`.
  - `src/storage/storageProtection.ts` (`probeNetworkConnectivity`): records only after `res.ok`,
    the content-type check and `res.json()`.
  - `src/components/AdminBuildStamp.tsx`: records only after `response.ok` and
    `response.json()`.
  - `src/utils/googleCalendarClient.ts`: the `onServerDateHeader` hook runs only after `res.ok`
    and the JSON parse in `listWritableGoogleCalendars`, `pushGenericTasksToGoogleCalendar`,
    the OAuth token exchange, `fetchUpcomingGoogleCalendarEvents`, `listGoogleCalendars` and
    `fetchGoogleCalendarEventsForCalendar`. The 409 create/update retry runs the hook once on the
    accepted response.
  - `src/storage/cloudAppFolderSync.ts`: `fetchWithTimeout` no longer records the header; the
    Google Drive and OneDrive transport methods and the OAuth token exchange record it only
    after `assertCloudResponseOk` (or `res.ok`) and the payload read or parse.
- **Red-first failing checks (all failed on `95816bdf9` before the fix):**
  - `src/storage/__tests__/pwaUpdateManager.test.ts` →
    `does not record clock skew from a captive HTML or error response (NETWORK-GAIN-LOSS-1-N)`:
    failed with `expected 7199720 to be null`.
  - `src/storage/__tests__/storageProtection.test.ts` →
    `does not record clock skew from a 503 or a captive HTML probe response (NETWORK-GAIN-LOSS-1-X)`:
    failed with `expected 7199699 to be null`.
  - `src/components/__tests__/adminBuildStamp.updateCheck.test.tsx` →
    `does not record clock skew from an error or captive response (NETWORK-GAIN-LOSS-1-X)`:
    failed with `expected 1559645 to be null`.
  - `src/hooks/__tests__/utilsFeaturesAppResiduals.test.tsx` →
    `does not pass the Date header for an error response (NETWORK-GAIN-LOSS-1-X)`:
    failed with `expected 1559803 to be null`.
  - `src/storage/__tests__/cloudAppFolderSync.test.ts` →
    `does not record clock skew from an error response (NETWORK-GAIN-LOSS-1-X)`:
    failed before the fix.
- **Checks:** focused suites `pwaUpdateManager.test.ts`, `storageProtection.test.ts`,
  `adminBuildStamp.updateCheck.test.tsx`, `utilsFeaturesAppResiduals.test.tsx`,
  `cloudAppFolderSync.test.ts`, `cloudAppFolderSyncRefusals.test.ts`,
  `es2018AndPwaUpdate.test.ts` and `pedigreeAppWiringHooks.test.ts` — 8 files / 278 tests pass;
  `npx tsc --noEmit` passes. No gate, ceiling, budget, master prompt, `release.yml` or boot-locked
  file was changed.
- **Limits:** the proof is jsdom/node unit tests with stubbed `fetch`; no live 390 x 844 browser
  walk was run for these rows. The other open rows at `051590785` (S, T, U, V, W, Y and the
  physical Android recheck) were not touched; row E was already `[DONE]` (ruling and handoff
  recorded).
- **Docs:** This page has a state row in `docs/README.md` and in `docs/agent/README.md`; plan
  rows N and X are in `docs/plans/workorder-network-gain-loss-1.yaml`.
