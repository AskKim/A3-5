# AR-9 — keeper boot ceiling restored, calendar binding out of boot (2026-12-22)

## PART 1 — FOR HUMANS

The owner's keeper boot ceiling is back at 1213 KiB. Boot no longer carries the Google Calendar app
binding. The app wiring now hands the calendar binding a hooks loader, and the binding resolves that
loader only when the Calendar settings screen (or another caller) asks the binding to act. Calendar
settings behaviour is the same.

## PART 2 — FOR AI / DEVELOPERS

### What changed

- `scripts/chunk-budget.json`: `boot.maxKiB` is restored to 1213. The B6 sentence that raised it to
  1218 stays in `maxKiBReason` as history and now carries the words "rejected: a row does not raise a
  ceiling". `pedigreeCalendarClient` is removed from the boot chunk allowlist. No other ceiling was
  raised.
- `src/app/pedigreeAppWiring.ts` no longer imports `configureGoogleCalendarClient` or
  `@app/pedigreeCalendarClient`. It keeps the hook types and registers a hooks loader with
  `setGoogleCalendarClientHooksLoader` during `initializePedigreeRuntimeDefaults`; the exported
  `loadGoogleCalendarClientHooks()` resolves that loader on demand.
- `src/app/pedigreeCalendarClient.ts` imports `loadGoogleCalendarClientHooks` and
  `getDefaultPedigreeBridge` from `./pedigreeAppWiring` instead of the dynamic import used only by
  the push path. Each hook read goes through `currentCalendarClientHooks()`, which merges the
  lazy app hooks under any explicit `configureGoogleCalendarClient` overrides. Because the binding
  now imports boot wiring (the reverse direction), the static binding chunk leaves the boot closure
  without adding a new chunk or static edge.
- `src/app/__tests__/pedigreeAppWiringHooks.test.ts` and
  `src/app/__tests__/pedigreeAppWiringRefusals.test.ts` inspect
  `loadGoogleCalendarClientHooks()` instead of mocking the client binding.
- `src/app/README.md` and `docs/knowledge/05-engine-features-app.md` record the loader boundary;
  `docs/knowledge/06-platform-build-release.md` records the restored keeper boot measurement.

### Behaviour

Calendar settings still opens the same Calendar Integration & Task Alarms section with the same
destination modes, incoming calendar import options, sample calendar action and alarm controls. The
loader resolves the four app hooks (`onDiagnosticEvent`, `onServerDateHeader`, `isOnline`,
`resolveOAuthRedirectUri`) after boot initialisation; no hook call runs during boot.

### Checks

- `npm run build` PASS
- `npm run verify:bundle-budget` PASS both directions: keeper boot 23 chunks / 1,200 KiB against
  1,213 KiB; dev preview boot 23 chunks / 1,203 KiB against 1,217 KiB (1213 + 4 KiB allowance).
  Keeper build (commit `f6a14f83d`, before merge `6c4628500`): 107 chunks, 627 static edges, 127 precache entries / 4,641 KiB. Dev preview build:
  115 chunks, 673 static edges, 134 precache entries / 4,955 KiB.
- `npm run verify:chunks` PASS
- `npm run verify:gates` PASS
- Focused tests: 5 files / 65 tests PASS (`pedigreeAppWiringHooks`, `pedigreeAppWiringRefusals`,
  `lazyGoogleCalendarClient`, `googleCalendarOAuth`, `googleCalendarOffline`)
- Browser walk (dev server, Settings route; walk ran on commit `f6a14f83d` before merge `6c4628500`): clicked Settings, opened
  `Calendar Integration & Task Alarms`, saw the expanded section with the Google sign-in notice,
  the three destination modes, incoming `.ics` matching controls, `Review a calendar file (.ics)…`,
  `Load the sample calendar` and the alarm time input. The loaded wiring returned all four hook
  keys, with `isOnline()` true and the web redirect URI unchanged.

Plan status: `handoff-v4-barrel-and-import-cleanup` stays in `AskKim/staging` until this change
lands; after AR-9 lands, B7 + AR-9 close the row for good.
