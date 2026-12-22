SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# ERROR-WRONG-WAY-GCAL-CONNECT-1 fix — rejected Google token says the session expired and drops the false panel — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `ERR-WRONG-WAY-GCAL-CONNECT-1`, rank 1 in `docs/agent/findings/ERROR-MESSAGES-WALK-2026-12-21.md`.
**Base:** fresh `origin/main` `a139e2a96b` from `AskKim/A3-5`.
**Branch:** `freebuff/6de48d30591e86f78f17a54b`.

## PART 1 — FOR HUMANS

**Defect:** Settings → Calendar & Alarms → Google Calendar Web Links + .ICS Fallback → Advanced → paste an expired or rejected access token → **Use access token**. The top red banner said `Could not connect to Google Calendar. Allow pop-ups for this app and check your connection, then try again.` That named the wrong cause and the wrong way out for a Google 401 answer. The same panel also showed **Connected as Google Account** with Refresh and Sign out, while **Fetch next 14 days** said `Connect Google Calendar first.`

**What changed:**

- A rejected token (Google 401 / `GOOGLE_AUTH_EXPIRED`) now shows the existing sentence Bea's walk passed: `The Google session expired; reconnect or paste a fresh access token.`
- The connected panel is set only after Google returns the calendar list. A rejected token never enters the connected state, so the panel shows **Connect Google Calendar** again and no **Connected as Google Account**, Refresh, Sign out or Fetch control is left beside the banner.
- The words are unchanged from the walk sentence. No new field, screen, module or storage lane was added and the calendar flow is otherwise unchanged.
- The generic pop-up/connection sentence still covers other connection failures, and the offline sentence still covers a network `TypeError`.

**Failing check:** `reports a rejected pasted token as an expired session and clears the connected panel` in `src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx`. It failed on the old code with `googleAuthConnected` still `true` after a rejected pasted token. It passes after the fix.

**390 px and 1280 px look:** Built `dist/` served at `http://127.0.0.1:4173/`, headless Chromium with the Google calendar-list request answered 401. Walked Getting Started → Settings → Calendar & Alarms → Google Calendar Web Links + .ICS Fallback → Advanced → paste `ya29.expired-token` → **Use access token** at 390×844 and 1280×900. At both widths the expired-session sentence was shown, the old generic sentence was absent, no connected panel text or Fetch/Refresh/Sign out control remained, and **Connect Google Calendar** was shown. No page errors; the only console error was the expected 401 resource message.

**Checks run:** focused Vitest 4 files / 195 tests PASS (including the new failing check); `npx tsc --noEmit` PASS; `npm run build` PASS; 390 and 1280 browser look PASS.

**Checks not run:** full Vitest suite, `verify:coverage`, real Google OAuth redirect or a real Google server (the 401 was simulated at the network layer), real devices.

## PART 2 — FOR AI / DEVELOPERS

- **Fix:** `src/hooks/workspaceStore/useTaskCalendarActions.ts` `connectGoogleCalendarAction` now lists the writable calendars before setting `googleAuthConnected`, `googleUserEmail` and `googleCalendars`, so a failed list cannot leave a connected panel. Its catch recognises the rejected-token error (`GOOGLE_AUTH_EXPIRED`) and sets the exact existing sentence `The Google session expired; reconnect or paste a fresh access token.` `TypeError` still uses `GOOGLE_OFFLINE_MESSAGE`; other errors keep the pop-up/connection sentence.
- **Failing check (red first):** added the test above to `src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx`. On the old code it failed at `expect(view.result.current.googleAuthConnected).toBe(false)` (received `true`); after the fix it passes with connected `false`, user email `null`, calendars `[]`, busy `false` and the exact expired-session sentence.
- **Unchanged:** `src/components/settings-sync/useSettingsSyncBindings.tsx` already had the expired-session formatting for fetch/download/import errors; `src/components/settings-sync/CalendarSection.tsx` needed no edit because it renders the store's connected flag. No new field, screen, module, storage lane, gate, ceiling, chunk budget, master prompt, `release.yml`, `deploy-pages.yml`, live deploy or `AskKim/Pedigree` change. `src/app/moduleHiderIds.ts` and `scripts/merge-train.ts` untouched.
- **Docs:** this page; index rows in `docs/README.md` and `docs/agent/README.md`; `docs/agent/LIVE_DOCS.txt`; wire entry appended by `npm run wire:append -- --author chats`.
