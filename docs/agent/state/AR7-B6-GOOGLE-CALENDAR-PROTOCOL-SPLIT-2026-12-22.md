# AR-7 B6 — Google Calendar protocol split (2026-12-22)

## PART 1 — FOR HUMANS

V4 plan row `B6` split the Google Calendar client by protocol versus app meaning, with no change to
OAuth scopes or `CalendarSection.tsx` UX. The reusable sign-in and calendar calls now live in the
Google Calendar feature, the app keeps its own client ID, session keys, token and keeper helpers,
and nothing moved into the engine.

## PART 2 — FOR AI / DEVELOPERS

### What moved

- `src/features/google-calendar/googleCalendarTransport.ts` (new) holds the stateless PKCE OAuth
  flow and Google Calendar v3 REST client. `createGoogleCalendarTransport(options)` receives every
  host dependency by injection: session access, location/history, desktop OAuth bridge, redirect URI,
  access token, online check, diagnostics and server date header hook. The feature module has no
  `import.meta`, no session or location access, and no `pedigree`/`cpcal_` strings.
- `src/features/google-calendar/index.ts` (new) is the feature barrel; `src/features/index.ts`
  re-exports it.
- `src/app/pedigreeCalendarClient.ts` is now the app binding. It owns
  `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID`, the `'cpcal_'` OAuth state prefix, session keys, cached
  token and user, redirect/desktop resolution, app hooks and the keeper-domain `.ics`/task payload
  helpers. It delegates protocol calls to `createGoogleCalendarTransport`.
- `src/app/pedigreeAppWiring.ts` now imports `configureGoogleCalendarClient` from
  `@app/pedigreeCalendarClient`; `useSettingsSyncBindings.tsx`, `settingsSyncTypes.tsx` and the
  `settingsAndSyncScreenFlows.render.test.tsx` mock route through `@app/pedigreeCalendarClient`.
- `src/utils/googleCalendarClient.ts` was deleted. Nothing was moved into `@engine`: the OAuth flow,
  PKCE helpers and REST call shapes all carry calendar/keeper meaning or are protocol owned by the
  feature, not generic engine primitives. No part of B6 was left unsplit.
- `src/utils/README.md`, `src/features/README.md`, `src/app/README.md`, `ARCHITECTURE.md`,
  `docs/knowledge/05-engine-features-app.md` and the evidence path in
  `src/domain/humanAttentionRegister.ts` were updated.

## Tests

- App-binding tests moved from `src/utils/__tests__` to `src/app/__tests__`
  (`googleCalendarOAuth.test.ts`, `googleCalendarFetchAll.test.ts`,
  `googleCalendarOffline.test.ts`, `lazyGoogleCalendarClient.test.ts`) because `verify:extraction`
  runs the utils test tree without the app layer.
- A focused protocol test remains at the plan's verify path,
  `src/utils/__tests__/googleCalendarOAuth.test.ts`, so the order's command runs unchanged and the
  feature transport is checked without the app.
- `utilsFeaturesAppResiduals.test.tsx` keeps its mock conditional (`calendarMock.storeMode`) so the
  client tests use the real app wrapper while store residual tests keep the mocked token/list/callback
  behavior.

## Budget note

`verify:chunks` paid for the app binding entering the boot closure (because `pedigreeAppWiring.ts`
now statically routes through `@app/pedigreeCalendarClient` as ordered): keeper boot ceiling raised
from 1213 to 1218 KiB and precache ceiling from 4639 to 4643 KiB, with reasons recorded in
`scripts/chunk-budget.json`; the dev preview `staticEdges` record moved from 673 to 676 for the same
split. No new data or hidden module joined the precache. The measured keeper build (commit `633e056c0`, before merge `94e05e9c4`) is 107 chunks,
630 static edges, 127 precache entries / 4643 KiB, boot 24 chunks / 1218 KiB; the measured dev
preview build is 115 chunks, 676 static edges, 134 precache entries / 4958 KiB, boot 24 chunks /
1221 KiB.

## B5 plan correction (carried over)

The plan names `GENERATION_TITLES`, but the real symbol in `src/domain/pdf/pdfPrimitives.ts` is
`GEN_COLUMN_TITLES`. The plan should be corrected so the next reader does not hunt for the old name.

## Checks

- `npm run lint` PASS
- Focused tests: 8 files, 226 tests PASS (including the plan's
  `src/utils/__tests__/googleCalendarOAuth.test.ts` and
  `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx`)
- `npm run build` PASS
- `npm run verify:chunks` PASS (keeper build)
- `npm run verify:bundle-budget` PASS (both directions)
- `npm run verify:gates` PASS
