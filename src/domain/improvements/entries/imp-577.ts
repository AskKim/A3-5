/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Connecting a Google account is now a button, not a hunt for a key. The app
 * carries its own client, and a tab that already agreed to the connection renews it with no screen at
 * all — while every calendar feature still works from a file with no connection whatsoever.
 * PART 2 — FOR AI / DEVELOPERS: IMP-577, allocated from `claims/IMP-577.json` (claimToken below).
 *
 * The calendar was reachable only by an owner who created their own Google Cloud client and pasted
 * the ID into Settings: a dozen screens, which is not something an end user can be asked to do. Three
 * changes make the end-user path three clicks, and none of them adds a network call to launch:
 *
 * - `resolveGoogleCalendarClientId(settingsValue)` prefers the ID saved in settings and falls back to
 *   `import.meta.env.VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID`, so a release ships the app's own public
 *   client and a self-hosted build keeps its own. `hasShippedGoogleCalendarClientId()` lets Settings
 *   hide the key field entirely when the build carries one.
 * - The redirect no longer forces `prompt=consent`. It sends no prompt by default (Google reuses the
 *   existing grant), and only a click may pass `prompt=none` — a silent retry after the access token
 *   expired in the same tab. `shouldTrySilentGoogleCalendarAuth()` gates that on a session flag set
 *   when a consent actually completed, and a refused silent attempt returns `needsInteraction`
 *   instead of an error, so the shell effect can say "press Connect" and the next press opens the
 *   screen. Nothing here runs on launch or reload: a device with no signal never leaves the page.
 * - Settings now says what leaves the device before the button is pressed (chore titles, dates and
 *   reminders when sending; the calendar list when fetching, under the user's own Google account),
 *   and the pasted-token path moved behind an "Advanced" disclosure so the wrapped-build escape hatch
 *   no longer reads as the normal way in.
 *
 * `docs/knowledge/01-system-overview.md` records the doctrine this module exemplifies: offline-first
 * is not offline-only — no feature may *need* the network, and optional features announce their data
 * before acting. Measured: boot closure 31 chunks / 1,282 -> 1,283 KiB, precache 151 entries /
 * 5,474 KiB, static edges 679 -> 680 (Settings imports the app binding); `--write-budget` recorded
 * them. The OAuth suite grew to 15 tests and the sync suite still passes 25.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_577: ImprovementEntry = {
  id: 'IMP-577',
  claimToken: '8c2388a5-5335-4d39-96d0-dcc662217563',
  title: 'The Calendar Client Ships With The App, And A Returning Tab Connects Silently',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/utils/googleCalendarClient.ts',
    'src/app/pedigreeCalendarClient.ts',
    'src/hooks/workspaceStore/useTaskCalendarActions.ts',
    'src/hooks/workspaceStore/useWorkspaceShellEffects.ts',
    'src/components/SettingsAndSyncScreen.tsx',
    'src/utils/__tests__/googleCalendarOAuth.test.ts',
    'src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx',
    'src/domain/improvements/claims/IMP-577.json',
    'src/domain/improvements/entries/imp-577.ts',
    'src/domain/improvements/prose/imp-577.ts',
    'docs/knowledge/01-system-overview.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/utils/googleCalendarClient.ts',
      requiredSubstrings: [
        'VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID',
        'resolveGoogleCalendarClientId',
        'shouldTrySilentGoogleCalendarAuth',
      ],
      forbiddenSubstrings: ["prompt: 'consent'"],
    },
    {
      filePath: 'src/hooks/workspaceStore/useTaskCalendarActions.ts',
      requiredSubstrings: ['resolveGoogleCalendarClientId', "prompt: 'none'"],
    },
    {
      filePath: 'src/components/settings-sync/CalendarSection.tsx',
      requiredSubstrings: ['hasShippedGoogleCalendarClientId', 'nothing leaves this device'],
    },
    {
      filePath: 'docs/knowledge/01-system-overview.md',
      requiredSubstrings: ['Offline-first is not offline-only'],
    },
  ],
};
