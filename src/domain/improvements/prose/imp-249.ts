/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-249, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_249: ImprovementProse = {
  summary: 'Adds `calendarExportAndGoogleSync.test.tsx` (23 cases) against the mounted store, with the Google client mocked at module level because the store imports it dynamically, and the download/share actions mocked because jsdom can neither save a file nor open a share sheet. `exportTasksToCalendar` is pinned across its delivery modes: chores with no due date report instead of exporting, plain ICS downloads a file whose content carries only the dated chores and names the alarm only when alarms are on, Google mode queues the dated chores plus the filename hint instead of writing a file, Google mode while offline writes a `Device is offline —` file and leaves nothing queued, and external-app mode forks on the share outcome into opened / cancelled / saved-file wording. The connection actions cover a successful sign-in that lists writable calendars and clears the busy flag, a refused sign-in that reports the reason and stays disconnected, the display-name fallback when Google returns no email, disconnect clearing the account and calendars, a refresh with no session token that stops claiming a connection without listing anything, a refresh that lists into a failure and drops the connection, and the startup auth listener restoring a session only when Google mode is selected. `confirmGoogleCalendarSync` is pinned across a clean push (asserting the token, calendar id, workspace name, queued chores, normalized config and app base URL it sends), a partial push that appends the `Added 1 to Google Calendar; saved offline .ICS fallback for remaining` prefix, an empty push and a thrown push that both fall back to the offline file, an expired token that stops trusting the connection while still reporting the saved events, and a vanished session that writes the file without calling Google at all; plus the external-app fallback and the plain cancel. `useWorkspaceStore.ts` goes 35.56% to 39.33% statements (1,011 covered, 1,559 dark), 26.33% to 29.92% branches, 30.26% to 32.70% functions, 36.47% to 40.54% lines, and hooks rise to 54.68/43.09/49.29/55.74, so the hooks floors move to 53/42/48/54. Totals are 72.07/61.87/63.23/73.86 over 1,707 tests in 194 files.',
  userIntent: 'A chore sent to a calendar has three possible destinations — a downloaded .ics file, the system calendar app, or the breeder\'s Google Calendar — and the consequences of getting it wrong only surface later, at the appointment the breeder thought was booked. Every branch ends in a different sentence, and every one of them was untested.',
  restorePlaybook: [
    'Offline is produced with `setManualOfflineMode(true)` from `storageProtection` and cleared with `resetConnectivityStateForTests()`. Do not partially mock that module: the store imports a dozen boot probes from it and a partial mock turns the initial load into a hang rather than a failure.',
    'The Google client is imported dynamically inside each action, so the mock is a whole-module `vi.mock`; it must still export `initGoogleCalendarAuth`, because the startup effect calls it whenever the snapshot selects Google delivery and a missing export rejects that promise silently.',
    'The per-task fallback sentence is the shipped wording, prefix and standard sentence run together: `Added 1 to Google Calendar; saved offline .ICS fallback for remaining Downloaded 2 calendar events (.ICS) with alarm.` Assert it as it reads rather than tidying it here.',
    '`confirmGoogleCalendarSync` needs a snapshot and a queued sync; queue it by calling `exportTasksToCalendar` first, then set or clear `getGoogleCalendarAccessToken` to choose the session branches. It always clears `pendingCalendarSync` before falling back.',
  ],
};
