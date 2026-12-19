SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `NETWORK-GAIN-LOSS-1-S` and `NETWORK-GAIN-LOSS-1-T`

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

The Admin **Installer builds** check no longer spins forever when GitHub does not answer. It gives up
after 10 seconds and shows the existing plain failure card with **Check again**. With Manual Offline
Mode on, the Installer builds page and the Settings build stamp now make no network request and show
the existing offline message.

## PART 2 — FOR AI / DEVELOPERS

- **Defects:** `NETWORK-GAIN-LOSS-1-S` and `NETWORK-GAIN-LOSS-1-T`, rows in
  `docs/plans/workorder-network-gain-loss-1.yaml`.
- **Fix commit:** `fbc92790c` on `AskKim/A3-5`.
- **S — stalled checker:** `fetchInstallerBuilds` in `src/app/installerBuilds.ts` now races the
  public GitHub read against `INSTALLER_FETCH_TIMEOUT_MS = 10_000`, aborts its internal
  `AbortController` at the bound, clears the timer, and returns the existing plain `network` failure
  (`The build list could not be reached from this browser. Check again in a moment.`) with detail
  `Timeout: no answer after 10 seconds.`. A parent unmount `AbortSignal` still rethrows as before. A
  caller may pass `timeoutMs`.
- **T — Manual Offline Mode:** `defaultIsOffline()` in `src/app/installerBuilds.ts` and
  `isOfflineNow()` in `src/components/AdminBuildStamp.tsx` now return `!getEffectiveOnlineStatus()`
  via `@app/ports/storageProtection`, so both honour effective connectivity and Manual Offline Mode,
  not only `navigator.onLine === false`. They make no GitHub or `build.json` request and show the
  existing offline sentences.
- **Red-first failing checks (failed on main before the fix; 4 failed / 44 passed of 48):**
  - `src/components/__tests__/adminInstallerBuildsPage.render.test.tsx` →
    `settles with a plain failure and Check again when the GitHub request stalls (NETWORK-GAIN-LOSS-1-S)`
    (loading text still present after 60 s of fake timers) and
    `honors Manual Offline Mode without calling GitHub and shows the offline message (NETWORK-GAIN-LOSS-1-T)`.
  - `src/components/__tests__/adminBuildStamp.updateCheck.test.tsx` →
    `says it could not check while Manual Offline Mode is on without calling build.json (NETWORK-GAIN-LOSS-1-T)`.
  - `src/app/__tests__/installerBuilds.test.ts` →
    `reports offline without calling fetch while Manual Offline Mode is on (NETWORK-GAIN-LOSS-1-T)`.
- **Checks after the fix:** focused three files / 48 tests pass; `npx tsc --noEmit` exit 0.
- **390 x 844 browser walk** on the dev server (`DEV_PAGES_REPO`/admin sandbox override, viewport
  390 x 844, no horizontal overflow `scrollWidth` 390):
  - T build stamp: after **Enable Manual Offline Mode** in Developer → Runtime & Sync, Settings showed
    `Could not check while offline. The app is using the copy already installed. Connect to the internet and check again.`
    and no `build.json?` stamp request. The dev-only `DevBuildBanner` still fetched plain `/build.json`.
  - T Installer builds: the page showed `Could not check the installer builds` / `Could not check while
    offline. Connect to the internet and check again.` with **Check again**, 0 `api.github.com`
    requests, no loading text.
  - S Installer builds: with a stalled `api.github.com` route and Manual Offline Mode off, the page
    settled in 10.8 s with the plain failure, `Detail: Timeout: no answer after 10 seconds.`, **Check
    again**, no loading text, and `scrollWidth` 390.
- **Housekeeping:** no gate, ceiling, budget, prompt or boot-locked file was changed. Temp work: none
  kept in the tree (scratch `/tmp` files only). No temp branch or worktree was created.
- **Limits:** the 390 x 844 walk used the dev build; no production build or physical device walk was
  run for this row. The proxy/stall was a Playwright route stall, not a real captive portal.
