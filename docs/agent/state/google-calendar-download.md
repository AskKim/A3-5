SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Dev — State: Google Calendar download and import without a desktop

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Kim can now get her Google Calendar out on a phone. Settings → Calendar Integration has
**Download my Google Calendar (.ics)** while Google is connected. It reads every calendar in the
account and every event, turns repeating entries into single instances, and builds one standard
`.ics` file on the device. The same button row has **Import from Google Calendar…**, which sends the
same events straight into the existing import review with no file at all. The offline `.ics` export
and the file-based import review still work without any Google account.

### What only Kim can do

1. In Google Cloud Console, open the project that owns the existing OAuth client and enable
   **Google Calendar API**.
2. On that OAuth 2.0 Client ID (Web application), add the authorised redirect URI
   `https://askkim.github.io/A3-5/`.
3. On the OAuth consent screen, add the scopes
   `https://www.googleapis.com/auth/calendar.events`,
   `https://www.googleapis.com/auth/calendar.events.readonly` and
   `https://www.googleapis.com/auth/calendar.calendarlist.readonly`. If the app is in Testing, add
   her Google account as a test user.
4. In the A3-5 GitHub repository → Settings → Secrets and variables → Actions → Variables, add
   `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` with the OAuth client ID value. Then re-run **Deploy to
   GitHub Pages** so the deployed preview build carries the client ID.

### What waits on whom

- The Google Cloud console changes and the repository variable above wait on Kim. No server, no
  Firebase, no secret and no new Google Cloud project were added by this work.
- Apple Calendar export and import come later.

### What a keeper sees

In Settings → Calendar Integration, choose Google Calendar mode and press **Connect Google
Calendar**. After the consent screen returns, the connected block shows **Download my Google
Calendar (.ics)** and **Import from Google Calendar…**. The download opens the phone share sheet or
saves the `.ics` file; the import opens the existing review with the fetched entries.

## PART 2 — FOR AI / DEVELOPERS

**Chat:** `google-calendar-download` on branch `freebuff/2106ee04c024dd6b4f1a49c5`.
**Start:** `origin/main` at `7c0417ac0`.

**Why the connect flow failed in the deployed preview:** `deploy-pages.yml` built the bundle with
Bun but never passed `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID`, and `.env*` is gitignored, so the
deployed build had no shipped client ID. The workflow now passes
`${{ vars.VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID }}` into the build env. The redirect URI was already
built from `origin + pathname`; it now also normalises `/index.html` to the registered directory URL.
The callback was consumed only in `google_calendar` delivery mode, and a callback error was silently
dropped; `useWorkspaceShellEffects` now reports it and clears the connected flag.

**Read path:** `src/utils/googleCalendarClient.ts` adds `calendar.events.readonly` to the OAuth
scopes, `listGoogleCalendars` (calendarList pagination with `nextPageToken`), and
`fetchAllGoogleCalendarData` (every calendar, every event page with `singleEvents=true`,
`orderBy=startTime`, `maxResults=2500`, cancelled rows skipped, timed and all-day fields plus time
zones kept). `src/app/pedigreeCalendarClient.ts` re-exports them and adds
`buildGoogleCalendarIcsExport`.

**`.ics` builder:** `src/domain/calendarExport.ts` adds `buildGenericIcsCalendarFromEvents`
(kept in the existing calendar-export chunk so the boot chunk gains no edge or bytes):
VCALENDAR/VEVENT, UID, DTSTART/DTEND, SUMMARY, DESCRIPTION, LOCATION, URL, escaped text, 75-octet
UTF-8 folding (via `foldIcsContentLines`), CRLF, all-day DATE values, and timed events converted to
UTC `Z` (or floating when no zone is given).

**UI and import:** `src/components/settings-sync/useSettingsSyncBindings.tsx` adds
`downloadGoogleCalendarIcs` (saves through `shareGoogleCalendarIcsFile` in
`src/app/pedigreeCalendarClient.ts`, which uses the existing bridge/wiring `shareTextFileOrDownload`
so Android/iPhone share sheets and downloads both work) and `importGoogleCalendarEvents` (reuses
`reviewGoogleCalendarEventsFrom` and the existing review/matcher unchanged).
`src/components/settings-sync/CalendarSection.tsx` shows the two buttons and the notice. No offline
path, import rule or matching rule changed.

**Checks:** `src/domain/__tests__/icsGoogleExportBuilder.test.ts` (builder, escaping,
folding, all-day, timed, floating, UID), `src/utils/__tests__/googleCalendarFetchAll.test.ts`
(calendarList/event pagination, singleEvents, timed/all-day/timezone mapping, errors, scopes, redirect
normalisation), plus updated `googleCalendarOAuth.test.ts`, `workspaceShellEffects.test.tsx`,
`componentsBindingResiduals.test.tsx` and `settingsAndSyncScreenFlows.render.test.tsx`.

**Files touched:**

- `src/domain/calendarExport.ts`
- `src/utils/googleCalendarClient.ts`
- `src/app/pedigreeCalendarClient.ts`
- `src/app/pedigreeAppWiring.ts`
- `src/hooks/workspaceStore/useWorkspaceShellEffects.ts`
- `src/components/settings-sync/useSettingsSyncBindings.tsx`
- `src/components/settings-sync/CalendarSection.tsx`
- `.github/workflows/deploy-pages.yml`
- the test files named above
- this page and its two README index rows

**Next exact step:** run `npm run verify:gates`, then `npm run land`, after Kim sets the repository
variable and console settings so the deployed preview ships the client ID.
