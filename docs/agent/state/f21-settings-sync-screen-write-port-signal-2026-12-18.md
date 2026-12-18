SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F21 settings screen waits on its write ports and settled promises (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F21 of `workorder-test-signals-and-fixtures` by chat `c855222` on branch
  `freebuff/85522224179a53af94973ae3`, cut from fresh `origin/main` `c71eb2497`.
- **What F21 really is.** The row said "waits on text where settings are saved; wait on the settings
  object the port persists." The store-row premise is wrong for this file:
  `SettingsAndSyncScreen` keeps no store. It renders from `snapshot` and writes settings only through
  the synchronous `onUpdateSettings(patch, options)` port prop
  (`src/components/settings-sync/settingsSyncTypes.tsx:211`), and its save helpers
  (`savePreferencePatch`, `handleSavePreferences`, `handleClearBreederLogo`,
  `handleUploadBreederLogo` in `src/components/settings-sync/useSettingsSyncBindings.tsx`) call it
  directly. The identity blur, units/currency, theme preset, custom colour, storage preset, calendar
  delivery/alarm and Google calendar id tests already assert that `onUpdateSettings` patch
  synchronously before reading text, and the logo remove test does too. The logo upload test already
  waits on `onUpdateSettings` with the sanitized raster and `{ silent: true }` before reading
  `Logo uploaded and saved.`
- **What was left and fixed.** Three tests waited on rendered text after an async write port without
  waiting for that port's promise: the two logo tests read `That image is 40 MB.` and
  `Could not process the selected logo image.` after the `optimizeImageFile` port (the first only
  checked the call count), and the Google Calendar download test read
  `Saved 1 Google Calendar event as an .ics file.` after only a call-count check on the `shareFile`
  port. They now use a `waitForPortSettled` helper that waits on the port's recorded call and its
  settled promise (resolved, or rejected for the optimizer failure) before the same rendered text
  assertions. No assertion was loosened, no test removed, and no timeout raised.
- **Proof.** With the settings write in `handleUploadBreederLogo` temporarily removed, the logo
  upload test failed at its `onUpdateSettings` wait with
  `AssertionError: expected "vi.fn()" to be called with arguments: [ …(2) ]`, not a timeout. With the
  `optimizeImageFile` call replaced by a fixed answer for each case, the optimizer failure test and
  the bad-raster test each failed at the optimizer port wait with
  `AssertionError: expected 0 to be greater than 0`. With the `shareGoogleCalendarIcsFile` call
  replaced by `'downloaded'`, the ICS test failed at the share port wait with the same assertion
  error. Restored, the focused file passed 48 of 48 in 2843 ms with the default 1 s `waitFor`
  timeout and none raised.
- **Files touched.** `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx` (test
  commit `ec7201c4d`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F21 marked
  `[DONE]` and rewritten to the real signal), this state page, `docs/README.md`,
  `docs/agent/README.md`, `docs/agent/team/wire/bo.md` and the rebuilt
  `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/85522224179a53af94973ae3` from fresh `origin/main` `c71eb2497`, with
test commit `ec7201c4d`.

**Signal used.** `waitForPortSettled(port, callIndex, outcome)` waits with `waitFor` until
`port.mock.calls.length > callIndex`, checks the call returned a promise, and settles that promise
inside `act` (catching the rejection for `outcome: 'rejected'`). The production calls are
`await getImageOptimizerPort().optimizeImageFile(file, 'compact')` in `handleUploadBreederLogo`
(`src/components/settings-sync/useSettingsSyncBindings.tsx:675-698`), whose resolved value is
sanitized and either saved through `onUpdateSettings({ breederLogoDataUrl: nextUrl }, { silent: true })`
or turned into `logoError`, and `await shareGoogleCalendarIcsFile({ filename, content })` in
`downloadGoogleCalendarIcs` (`:313-342`), whose outcome drives `googleCalendarNotice` (or
`googleEventsError`). The settings write itself is the synchronous `onUpdateSettings(patch, options)`
port call, which the upload test already waits on with the exact sanitized patch.

**Remaining text waits in this file.** The pasted-token, connect, fetch-events, review and import
dialog tests wait on rendered text after `fetchEvents` / `fetchAllData` read ports (reads, not
settings writes). The refresh, disconnect and reset-breaker tests already wait on their port calls.
The synchronous preference, theme, colour, calendar and logo-remove saves assert the
`onUpdateSettings` patch directly with no wait on rendered text.

**Checks.** Focused file 48/48 passed; red-first proofs recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `npm run verify:wire-index` PASS.
