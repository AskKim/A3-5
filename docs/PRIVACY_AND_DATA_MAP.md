SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Privacy policy and data map — where the page lives

## PART 1 — FOR HUMANS

The privacy policy and data map is one plain page at
`https://askkim.github.io/A3-5/privacy.html`. Its source file is `public/privacy.html`, and that
HTML file is the source of truth for every sentence on the page. This note only says where the page
lives, how the app links to it, and how to keep it true to the code.

Settings has a quiet `Privacy and data map` link near the bottom of the page, and the About window
has the same link in its footer. Both use the app's base path, so the link works on the dev server
and on the `/A3-5/` GitHub Pages path.

When the app starts storing, sending or asking for something new, change `public/privacy.html` in
the same change and update its `Last updated` date. Do not add claims here that the code does not
do.

## PART 2 — FOR AI / DEVELOPERS

- **Source file:** `public/privacy.html` — plain self-contained HTML with inline CSS, no scripts and
  no external fonts. Vite copies it from `public/` to `dist/privacy.html`, so the deployed URL is
  `https://askkim.github.io/A3-5/privacy.html`. It is listed in `vite.config.ts` `globIgnores` so it
  is not precached and the install budget does not move.
- **Source of truth:** the HTML file itself. This Markdown note is a map, not a second copy of the
  policy text. If the two disagree, fix this note to point at the HTML.
- **App links:** `staticFileHrefFor('privacy.html', import.meta.env.BASE_URL || '/')` in
  `src/domain/routePaths.ts`. `SettingsAndSyncScreen.tsx` renders the footer link near the bottom of
  the page; `AboutModal.tsx` renders the footer link inside the About window. The guard test is
  `src/components/__tests__/privacyLinks.render.test.tsx`.
- **Claims to re-check before editing the page:**
  - Records stay in browser storage: `src/storage/` (SQLite on OPFS, IndexedDB, localStorage, Cache).
  - Google Calendar scopes, token lifetime and requests: `src/utils/googleCalendarClient.ts`
    (`GOOGLE_CALENDAR_OAUTH_SCOPES`, memory-only `cachedAccessToken`, sessionStorage pending flags).
  - Weather strip requests: `src/storage/weatherForecast.ts` (Open-Meteo; opt-in; cached in
    localStorage).
  - Cloud folder sync: `src/storage/cloudAppFolderSync.ts`, with module `cloud-sync` hidden in
    `src/app/moduleHiderIds.ts`.
  - Update checks: `src/utils/staleShell.ts`, `src/storage/pwaUpdateManager.ts`,
    `src/components/AdminBuildStamp.tsx` and `src/sw.ts` (`build.json`, `version.json`,
    `status.json`; same origin, no user data).
  - Downloads and exports: browser download path; app keeps no copy.
- **Gates:** `npm run audit:docs -- --check` requires this page to carry both dual-audience headings
  and to be listed in `docs/README.md`. `npm run verify:indexability` runs after a build.
