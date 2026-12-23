SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Personal Barn B3 — Google Calendar import gaps closed — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `HANDOFF-B-B3` — close W1-1, W1-2 and W1-4 from `PERSONAL-BARN-BASELINE-2026-12-22.md`; W1-3 remains blocked on Kim's Google OAuth client ID.
**Base:** fresh `AskKim/A3-5` `origin/main` `971606555246217c4d558c2fa65adf12b7150982` (workspace branch `freebuff/8ffb67e69a63cf4e6a3c0fc3`).
**Build walked:** keeper build (base `/`), entry `assets/index-DKjQ9pKJ.js`, sha256 prefix `8ebebec14efe`. Console errors: 0. The walk ran on commit `b2611b2ed` before merge `64e514e41`. Page `scrollWidth` = client width at both widths (390/390 and 1280/1280).
**Outcome:** W1-1, W1-2 and W1-4 are closed. W1-3 is still blocked because no Google OAuth client ID ships. Steps after connect were **not** walked and are not claimed.

## PART 1 — FOR HUMANS

### What changed

- **W1-1:** `DEFAULT_CALENDAR_SYNC_SETTINGS.deliveryMode` now starts on `google_calendar` (`Google Calendar Web Links + .ICS Fallback`). Opening `Settings → Calendar Integration & Task Alarms` shows the Google Calendar path first, without hunting for the radio. An explicit offline choice is still kept.
- **W1-2:** The top notice is gone. Inside the Google connect card, the notice now reads only when no shipped client ID is present: **“This copy needs your Google client ID before Google sign-in will work. Paste it below to connect. The rest of the app works without it.”** It is short, plain keeper language, sits next to the manual field it refers to, and does not contradict the must-have. The manual client-ID field and the disabled `Connect Google Calendar` button stay honest. The human-cue register entries `account-calendar-oauth-client-id` and `device-calendar-final-check` are unchanged.
- **W1-4:** The Google connect/fetch block moved ahead of the incoming card, under the heading `Google Calendar — connect and fetch`. The incoming card now leads with the Google Calendar pairing title rules and `Matching`; the manual `.ics` export instructions, upload button (`Review a calendar file (.ics)…`) and sample calendar (`Load the sample calendar`) sit below that under `Use a calendar file (.ics)`.

### What the keeper meets, in order

1. `Settings → Calendar Integration & Task Alarms` opens with `Calendar Destination Mode` set to **Google Calendar Web Links + .ICS Fallback**.
2. Next is the **Google Calendar — connect and fetch** card. It contains the short client-ID notice, the `Google OAuth Client ID (Web application)` field with placeholder `1234-abcd.apps.googleusercontent.com`, the helper `Only a build without a shipped client needs this.`, the disabled `Connect Google Calendar` button, and `Advanced: paste a short-lived access token`.
3. Below it is **Calendar import — incoming**: title rules (`RAB - bred Buck x Dam`, `Bred - Buck x Dam`, `Due - Buck x Dam`), `Matching` controls, then `Use a calendar file (.ics)` with the manual export instructions, upload button and sample-calendar test.
4. **Stopped at connect (W1-3).** No client ID ships, so sign-in, fetching events, reviewing every row and confirming rows into breedings were not walked. No fake connect, fetch or confirmation was done. If Kim's client ID arrives, those steps still need the real walk.

### Screenshot proof

All files below are in `docs/agent/state/` and were captured from the keeper build in a fresh Chromium profile, after sample-herd onboarding, at 390 × 844 and 1280 × 900.

| Picture (390 / 1280) | Gap proved | What it shows |
| --- | --- | --- |
| `personal-barn-b3-2026-12-22-google-first-390.webp` / `...-google-first-1280.webp` | **W1-1** | Calendar section opens with the Google mode radio checked and the Google connect card first. |
| `personal-barn-b3-2026-12-22-notice-and-disabled-connect-390.webp` / `...-notice-and-disabled-connect-1280.webp` | **W1-2** | The short notice sits inside the Google connect card, beside the manual client-ID field; the old “Google sign-in is not ready yet” wording is absent from the panel text. Connect stays disabled while no client ID ships. |
| `personal-barn-b3-2026-12-22-google-then-incoming-390.webp` / `...-google-then-incoming-1280.webp` | **W1-4** | The Google connect/fetch card ends before `Calendar import — incoming` begins. |
| `personal-barn-b3-2026-12-22-manual-after-google-390.webp` / `...-manual-after-google-1280.webp` | **W1-4** | Manual `.ics` instructions, the upload button and the sample calendar sit below the Google path, after `Matching`. |

Key pictures:

![390: Google Calendar mode checked first and the Google connect card at the top of the calendar section](./personal-barn-b3-2026-12-22-google-first-390.webp)
![390: short client-ID notice inside the Google connect card with manual field and disabled Connect button](./personal-barn-b3-2026-12-22-notice-and-disabled-connect-390.webp)
![390: Google connect card ends before Calendar import — incoming begins](./personal-barn-b3-2026-12-22-google-then-incoming-390.webp)
![390: manual .ics upload and sample calendar sit after the Google path](./personal-barn-b3-2026-12-22-manual-after-google-390.webp)
![1280: Google Calendar mode checked first and the Google connect card at the top of the calendar section](./personal-barn-b3-2026-12-22-google-first-1280.webp)
![1280: short client-ID notice inside the Google connect card with manual field and disabled Connect button](./personal-barn-b3-2026-12-22-notice-and-disabled-connect-1280.webp)
![1280: Google connect card ends before Calendar import — incoming begins](./personal-barn-b3-2026-12-22-google-then-incoming-1280.webp)
![1280: manual .ics upload and sample calendar sit after the Google path](./personal-barn-b3-2026-12-22-manual-after-google-1280.webp)

### Still blocked (W1-3)

- Fresh main has no shipped Google OAuth client ID: `hasShippedGoogleCalendarClientId() === false`.
- The manual client-ID field and the **disabled** `Connect Google Calendar` button are kept; the connect card says `Only a build without a shipped client needs this.`
- `account-calendar-oauth-client-id` and `device-calendar-final-check` stay on the human-cue register in `src/domain/humanAttentionRegister.ts`. Nothing was removed or faked.
- Needed from Kim: the owner Google OAuth client ID in `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` for the shipping build. Needed from Bea: a read of the new keeper notice wording if required by the gates.

## PART 2 — FOR AI / DEVELOPERS

### Source and test changes

- `src/domain/models/settingsAndSpecies.ts`: `DEFAULT_CALENDAR_SYNC_SETTINGS.deliveryMode` changed from `offline_ics` to `google_calendar`; comment updated.
- `src/components/ActionNotice.tsx`: `GoogleSignInNotice` now reads `This copy needs your Google client ID before Google sign-in will work. Paste it below to connect. The rest of the app works without it.`
- `src/components/settings-sync/CalendarSection.tsx`: removed the top notice; moved the Google block to a top-level card before the incoming card under heading `Google Calendar — connect and fetch`; renders `GoogleSignInNotice` only inside the unconnected Google block when `!shippedGoogleClientId`; changed incoming intro to `Reads pairings from Google Calendar or a calendar file into your herd.`; moved the manual `.ics` copy under `Use a calendar file (.ics)` before the upload button and sample calendar.
- `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx`: mock `hasShippedGoogleCalendarClientId` to `false`; added tests for Google-first card order and for the client-ID notice appearing only when no shipped client ID exists.
- `src/domain/__tests__/calendarExport.test.ts`: added test for the default `google_calendar` mode while an explicit `offline_ics` choice is kept.
- `src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx`: three existing offline-delivery tests now pass `deliveryMode: 'offline_ics'` explicitly so they keep testing their original scenario after the default change.
- No plan status or `next_action` edit in `AskKim/staging`; no `AskKim/Pedigree`, `AskKim/A3-6`, master prompt, scorecard, deploy file, boot-entry lock or chunk ceiling changed.

### Checks run

- `npx tsc --noEmit` PASS.
- Focused tests for changed default, notice condition and card order: `settingsAndSyncScreenFlows.render.test.tsx` + `calendarExport.test.ts` = 67/67 PASS.
- Affected regression files: `calendarExportAndGoogleSync.test.tsx` (26), `workspaceShellEffects.test.tsx` (13), `CalendarIntegrationModals.render.test.tsx` (6), `componentsBindingResiduals.test.tsx` (76), `componentsBindingBacklogResiduals.test.tsx` (85), `modelsNormalizers.test.ts` (205) = 411/411 PASS after the explicit offline-mode update above.
- Browser walk measurements at both widths: Google mode radio checked `true`; `Connect Google Calendar` disabled `true`; notice visible `true`; old wording index `-1`; panel text order `Google Calendar — connect and fetch` (343) → `Connect Google Calendar` (873) → `Calendar import — incoming` (940) → `Use a calendar file (.ics)` (1695) → `Review a calendar file` (1862) → `Load the sample calendar` (2162); page widths `docClient === docScroll === bodyScroll`; console/error log empty.
- `npm run build` PASS, including keeper PWA precache generation 125 entries / 4622.30 KiB; `npm run verify:bundle-budget` PASS for both directions with no ceiling raised:
  - dev preview (`base /A3-5/`): 114 chunks, 647 static edges, 132 precache entries / 4940 KiB of 4961 KiB, boot 21 chunks / 1187 KiB;
  - keeper (`base /`): 106 chunks, 601 static edges, 125 precache entries / 4625 KiB of 4643 KiB, boot 21 chunks / 1184 KiB.
