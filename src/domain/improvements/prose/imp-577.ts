/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-577, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders the same words without them riding in the
 * data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_577: ImprovementProse = {
  summary:
    'Connecting Google Calendar used to require the owner to build their own OAuth client and paste its ID, which is not a step an end user can be asked to take. The redirect now resolves its client with `resolveGoogleCalendarClientId(settingsValue)`: the ID saved in settings if there is one, otherwise `import.meta.env.VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` baked into the release, so a user presses Connect, picks an account and is done. A tab that already completed a consent also stops paying for a second consent screen: the flag `shouldTrySilentGoogleCalendarAuth()` allows exactly one silent attempt (`prompt=none`) per click, a refused attempt returns `needsInteraction` rather than an error, and the next press opens the screen. `prompt=consent` is gone from the redirect, so Google reuses the grant instead of re-asking. Both the shipped ID and the client itself are public, PKCE keeps the flow secret-free and `access_type=online` still means no refresh token and no background sync — nothing here runs on launch, on a reload or in the background, which is the difference between offline-first and offline-only that this module now demonstrates in `docs/knowledge/01-system-overview.md`. Settings gained the plain-language line about what leaves the device (chore titles, dates and reminders when sending, the calendar list when fetching, under the user\'s own Google account), hides the key field when the build carries a client, and moved the pasted-token fallback behind an "Advanced" disclosure for wrapped builds whose origin cannot complete the redirect. Measured: boot 31 chunks / 1,282 -> 1,283 KiB, static edges 679 -> 680, precache 151 entries / 5,474 KiB, all re-recorded by `--write-budget`; the OAuth suite grew 7 -> 15 tests and the sync suite (25) and shell-effect suite (9) still pass, with `npm run verify:gates` and `npm run verify:coverage` green.',
  userIntent:
    'The owner asked whether an end user could get a calendar connection "with the token which is a few clicks", or whether they would "have to go dig through some pages to find a key and bring it back" — and then drew the line this work has to respect: the project is offline-first but not offline-only, the calendar module is the clearest example of that distinction, and the flow must stay as easy as possible "while still ensuring that they are who took on the risks with their privacy and Google". So the client ships with the app instead of in the user\'s hands, a returning tab renews without a screen, and the app states what the connection sends before the user gives it.',
  restorePlaybook: [
    'The client ID is public by design — it appears in every consent URL — so it belongs in the bundle and never in user settings. Do not move it back into a settings default: a per-workspace value rides into every backup, and restoring someone else\'s backup would silently adopt their client.',
    'Authorised redirect URIs must match each shipped origin exactly (`…/Pedigree/`, any custom domain, and the Android `appassets` origin); a new host breaks sign-in until its URI is registered. Google verification of the sensitive `calendar.events` scope is what turns the three-click path on for accounts beyond the test-user list.',
    'The silent attempt stays click-gated. `shouldTrySilentGoogleCalendarAuth()` may only be consulted from a user action — a redirect from launch or a reload would strand an offline device on a Google error page and break the offline-first promise.',
    'A refused silent attempt is not an error to display: it returns `needsInteraction`, sets the session flag that disables the next silent try, and the next Connect opens the consent screen.',
  ],
};
