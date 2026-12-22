SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# AR-9 boot ceiling fresh-eyes read — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** Fresh-eyes read of `docs/agent/state/AR9-BOOT-CEILING-CALENDAR-BINDING-2026-12-22.md`, landed in `f6a14f83d` (merge `6c4628500`). Read only: no source, test, plan row, ceiling, `vite.config.ts` or deploy file changed.
**Base:** fresh `origin/main` from `AskKim/A3-5`, `6c4628500c4cea3d38ca897f3668e7e92d3b3a56` (`6c4628500`), read 2026-12-21.

## PART 1 — FOR HUMANS

**Short answer: the page has 41 checkable claims. 37 HOLD, 1 FIXED break and 3 are unproven. The break was one number: the page said the dev preview build is `134 precache entries / 4,956 KiB`, but `npm run verify:bundle-budget` measured `134 entries / 4,955 KiB` on the tip. Keeper boot, keeper precache, keeper and dev chunk counts, static edges, ceilings, code claims, tests and gates hold. Fixed after this read in commit `5f0288f63e0cde6739f5cb1207a1cca1a324662a` (merge `d3ea6cebae6771b79b0b647211a28bf0982c7337`), which changes only page line 47 to `4,955 KiB`.**

The real checks ran on `6c4628500`: `npm run build` exit 0, `npm run verify:chunks` exit 0, `npm run verify:bundle-budget` exit 0 and `npm run verify:gates` exit 0. The five named focused test files pass: 5 files / 65 tests, exit 0.

### What the read could not prove

- The browser walk itself: this read did not open a browser, so the claim that someone clicked Settings, opened the section and saw the controls is unproven. The labels and controls exist in the source and tests, and those source claims hold.
- The walk's live values `isOnline()` true and the unchanged web redirect URI: these are runtime observations, not rerun here.
- The `AskKim/staging` plan status `handoff-v4-barrel-and-import-cleanup`: that plan file is not in the A3-5 tree.

### BREAK — FIXED

- **B1 — dev preview precache KiB.** Page line 47 said `134 precache entries / 4,956 KiB`. `npm run verify:bundle-budget` prints `precache 134 entries / 4955 KiB` and `[verify:chunks] budget — 115 chunks, 673 static edges ... precache 134 entries / 4955 KiB`. The other three values on that line (115 chunks, 673 static edges, 134 entries) match. Fixed after this read in commit `5f0288f63e0cde6739f5cb1207a1cca1a324662a` (merge `d3ea6cebae6771b79b0b647211a28bf0982c7337`): page line 47 now says `134 precache entries / 4,955 KiB`.

## PART 2 — FOR AI / DEVELOPERS

### Claims and verdicts

| ID | Page line | Claim | Verdict | Evidence |
| --- | --- | --- | --- | --- |
| `C01` | 5 | The owner's keeper boot ceiling is back at 1213 KiB. | HOLD | `scripts/chunk-budget.json:4` has `"maxKiB": 1213`; `verify:chunks` reports keeper boot 23 chunks / 1200 KiB. |
| `C02` | 5–6 | Boot no longer carries the Google Calendar app binding. | HOLD | Boot closure script on `dist/assets` lists 23 chunks and `HAS_PEDIGREE_CAL_IN_BOOT false`; `pedigreeCalendarClient-BjfrNcr0.js` is emitted but not in the closure. |
| `C03` | 6–7 | The app wiring hands the calendar binding a hooks loader. | HOLD | `src/app/pedigreeAppWiring.ts:120-128` registers `googleCalendarClientHooksLoader`; `src/app/pedigreeCalendarClient.ts:68-70` calls `loadGoogleCalendarClientHooks()`. |
| `C04` | 7 | The binding resolves that loader only when the Calendar settings screen or another caller asks it to act. | HOLD | `src/app/pedigreeCalendarClient.ts:69-70,74,151,211,227` calls `currentCalendarClientHooks()` only at action/read sites; `pedigreeAppWiring.ts:209-215` registers an arrow, not a call. |
| `C05` | 8 | Calendar settings behaviour is the same. | HOLD | `git show --stat f6a14f83d` changes no Settings or Calendar UI component; labels remain in `src/components/settings-sync/CalendarSection.tsx:123,154,165-176,213,313,331,659`. |
| `C06` | 14 | `scripts/chunk-budget.json` `boot.maxKiB` is restored to 1213. | HOLD | `scripts/chunk-budget.json:4` is `1213`; `git show f6a14f83d -- scripts/chunk-budget.json` changes `1218` to `1213`. |
| `C07` | 14–15 | The B6 sentence that raised `maxKiB` to 1218 stays in `maxKiBReason` as history. | HOLD | `scripts/chunk-budget.json:36` contains `Raised from 1213 to 1218 KiB for V4 B6 (Google Calendar protocol split)`. |
| `C08` | 15–16 | `maxKiBReason` carries the words `rejected: a row does not raise a ceiling`. | HOLD | `scripts/chunk-budget.json:36` contains the exact substring `rejected: a row does not raise a ceiling`. |
| `C09` | 16 | `pedigreeCalendarClient` is removed from the boot chunk allowlist. | HOLD | `scripts/chunk-budget.json:5-35` boot `chunks` has no `pedigreeCalendarClient`; the f6 diff deletes that list entry. |
| `C10` | 16–17 | No other ceiling was raised. | HOLD | `git show f6a14f83d -- scripts/chunk-budget.json` only lowers `boot.maxKiB` and edits reason text; no other ceiling value changes. |
| `C11` | 18–19 | `src/app/pedigreeAppWiring.ts` no longer imports `configureGoogleCalendarClient`. | HOLD | `rg -n "configureGoogleCalendarClient" src/app/pedigreeAppWiring.ts` finds no match; the f6 diff removes the import. |
| `C12` | 19 | `src/app/pedigreeAppWiring.ts` no longer imports `@app/pedigreeCalendarClient`. | HOLD | No import statement exists; the only mention is the comment at `pedigreeAppWiring.ts:208`, and the f6 diff removes the import. |
| `C13` | 19 | The wiring keeps the hook types. | HOLD | `src/app/pedigreeAppWiring.ts:106-118` defines `GoogleCalendarClientHooks` with the four hook members. |
| `C14` | 20–21 | The wiring registers a hooks loader with `setGoogleCalendarClientHooksLoader` during `initializePedigreeRuntimeDefaults`. | HOLD | `initializePedigreeRuntimeDefaults` starts at `pedigreeAppWiring.ts:151`; `setGoogleCalendarClientHooksLoader(...)` is called at lines 209–215 inside it. |
| `C15` | 21 | The exported `loadGoogleCalendarClientHooks()` resolves that loader on demand. | HOLD | `src/app/pedigreeAppWiring.ts:120-125` exports it; line 124 calls `googleCalendarClientHooksLoader()` only when invoked. |
| `C16` | 22–24 | `src/app/pedigreeCalendarClient.ts` imports `loadGoogleCalendarClientHooks` and `getDefaultPedigreeBridge` from `./pedigreeAppWiring`. | HOLD | `src/app/pedigreeCalendarClient.ts:38-43` has both imports from `./pedigreeAppWiring`. |
| `C17` | 23–24 | That replaces the dynamic import used only by the push path. | HOLD | `git show f6a14f83d -- src/app/pedigreeCalendarClient.ts` removes `await import('./pedigreeAppWiring')`; `rg -n "import\\(" src/app/pedigreeCalendarClient.ts` finds no dynamic import; push calls `getDefaultPedigreeBridge()` at line 320. |
| `C18` | 24 | Each hook read goes through `currentCalendarClientHooks()`. | HOLD | `pedigreeCalendarClient.ts:69-70` defines the merge; reads at `:74`, `:151`, `:211` and `:227` call it. |
| `C19` | 24–25 | `currentCalendarClientHooks()` merges lazy app hooks under explicit `configureGoogleCalendarClient` overrides. | HOLD | `pedigreeCalendarClient.ts:70` returns `{ ...loadGoogleCalendarClientHooks(), ...calendarClientHooks }`; configure writes `calendarClientHooks` at line 81. |
| `C20` | 25–26 | The binding imports boot wiring in the reverse direction. | HOLD | `pedigreeCalendarClient.ts:38-43` imports `./pedigreeAppWiring`; `pedigreeAppWiring.ts` has no import of the binding. |
| `C21` | 26–27 | The static binding chunk leaves the boot closure without adding a new chunk or static edge. | HOLD | Boot closure script: 23 chunks, no `pedigreeCalendarClient`; `verify:chunks`: 107 chunks, 627 static edges; f6 diff only removes the wiring import. |
| `C22` | 28–30 | Both wiring test files inspect `loadGoogleCalendarClientHooks()` instead of mocking the client binding. | HOLD | `pedigreeAppWiringHooks.test.ts:121,232-239` and `pedigreeAppWiringRefusals.test.ts:47,544-548` use the loader; `rg` finds no `vi.mock('@app/pedigreeCalendarClient')` in either file; the f6 diff removes the mocks. |
| `C23` | 31 | `src/app/README.md` records the loader boundary. | HOLD | `src/app/README.md:33` says the wiring registers a hooks loader the binding resolves on demand and the binding chunk stays out of boot. |
| `C24` | 31–32 | `docs/knowledge/05-engine-features-app.md` records the loader boundary. | HOLD | `docs/knowledge/05-engine-features-app.md:108-109` says app wiring registers a hooks loader it resolves on demand so the binding chunk stays out of the boot closure. |
| `C25` | 32 | `docs/knowledge/06-platform-build-release.md` records the restored keeper boot measurement. | HOLD | `docs/knowledge/06-platform-build-release.md:83-86` records the 1213 KiB restore, on-demand loader and keeper 23 chunks / 1,200 KiB with 127 entries / 4,641 KiB. |
| `C26` | 36–37 | Calendar settings still opens the same Calendar Integration & Task Alarms section with the same destination modes, incoming calendar import options, sample calendar action and alarm controls. | HOLD | `src/components/settings-sync/CalendarSection.tsx:123` title, `:154` Google sign-in notice, `:165-176` three modes, `:213` incoming section, `:313` Review file, `:331` sample, `:659` alarm time input; `ActionNotice.tsx:60` notice. No UI file changed in f6. |
| `C27` | 38–39 | The loader resolves the four app hooks `onDiagnosticEvent`, `onServerDateHeader`, `isOnline` and `resolveOAuthRedirectUri` after boot initialisation. | HOLD | `pedigreeAppWiring.ts:106-118` declares the four hook members and `:209-215` returns all four from the registered loader. |
| `C28` | 39 | No hook call runs during boot. | HOLD | `pedigreeAppWiring.ts:209-215` passes an arrow to `setGoogleCalendarClientHooksLoader`; the loader is called only at `loadGoogleCalendarClientHooks` line 124, and binding call sites are action/read sites. |
| `C29` | 43 | `npm run build` PASS. | HOLD | Ran `npm run build` on `6c4628500`: exit 0. |
| `C30` | 44 | `npm run verify:bundle-budget` PASS both directions. | HOLD | Ran on `6c4628500`: exit 0; dev preview PASS and keeper PASS. |
| `C31` | 44–45 | Keeper boot is 23 chunks / 1,200 KiB against 1,213 KiB. | HOLD | `verify:chunks` prints `107 chunks, 627 static edges ... boot 23 chunks / 1200 KiB`; `maxKiB` is 1213. |
| `C32` | 45 | Dev preview boot is 23 chunks / 1,203 KiB against 1,217 KiB (1213 + 4 KiB allowance). | HOLD | `verify:bundle-budget` prints dev `boot 23 chunks / 1203 KiB`; dev ceiling text is `1213 KiB + 4 KiB allowance`. |
| `C33` | 46 | Keeper build is 107 chunks, 627 static edges, 127 precache entries / 4,641 KiB. | HOLD | `verify:chunks` prints `107 chunks, 627 static edges ... precache 127 entries / 4641 KiB`; `verify:bundle-budget` keeper line matches. |
| `C34` | 46–47 | Dev preview build is 115 chunks, 673 static edges, 134 precache entries / 4,956 KiB. | **FIXED** | `verify:bundle-budget` prints `115 chunks, 673 static edges ... precache 134 entries / 4955 KiB`; the KiB value was off by 1 (4,956 claimed vs 4,955 measured). Page line 47 corrected to `4,955 KiB` in commit `5f0288f63e0cde6739f5cb1207a1cca1a324662a`, merge `d3ea6cebae6771b79b0b647211a28bf0982c7337`. |
| `C35` | 48 | `npm run verify:chunks` PASS. | HOLD | Ran `npm run verify:chunks` on `6c4628500`: exit 0; `PASS — no new circular chunk imports, every bundle budget held.` |
| `C36` | 49 | `npm run verify:gates` PASS. | HOLD | Ran `npm run verify:gates` on `6c4628500`: exit 0; `PASS — every gate in this half is green.` |
| `C37` | 50–51 | Focused tests are 5 files / 65 tests PASS (`pedigreeAppWiringHooks`, `pedigreeAppWiringRefusals`, `lazyGoogleCalendarClient`, `googleCalendarOAuth`, `googleCalendarOffline`). | HOLD | Ran the five files under `src/app/__tests__/`: `5 passed (5)`, `65 passed (65)`, exit 0 (`3 + 22 + 3 + 30 + 7 = 65`). |
| `C38` | 52–55 | Browser walk: clicked Settings, opened the section and saw the expanded section, Google sign-in notice, three modes, incoming `.ics` controls, Review file, sample calendar and alarm time input. | **unproven** | No browser was run in this read-only check; the labels/controls exist in source (`CalendarSection.tsx:123,154,165-176,213,313,331,659`) and tests, but the historical walk itself is not reproducible from the tree. |
| `C39` | 55 | The loaded wiring returned all four hook keys. | HOLD | `pedigreeAppWiring.ts:106-118` defines four hook keys and `:209-215` returns all four; tests at `pedigreeAppWiringHooks.test.ts:232-240` and `pedigreeAppWiringRefusals.test.ts:544-548` inspect the loader result. |
| `C40` | 55–56 | `isOnline()` is true and the web redirect URI is unchanged in the walk. | **unproven** | Runtime values from the walk were not rerun; the redirect code path changed only to call `currentCalendarClientHooks()` (`pedigreeCalendarClient.ts:148-152`) and `isOnline` delegates to `getEffectiveOnlineStatus` (`pedigreeAppWiring.ts:212`). |
| `C41` | 58–59 | Plan status: `handoff-v4-barrel-and-import-cleanup` stays in `AskKim/staging` until this change lands; after AR-9 lands, B7 + AR-9 close the row. | **unproven** | `AskKim/staging` and that plan row are not in the A3-5 tree; AR-9 is present at this tip (`f6a14f83d` is an ancestor of `6c4628500`), but the plan-side status was not checked. |

### Counts

- Total claims: **41**
- HOLD: **37**
- FIXED: **1** (`C34`)
- unproven: **3** (`C38`, `C40`, `C41`)

### Commands run on `6c4628500`

| Command | Exit code | Key result |
| --- | --- | --- |
| `npm run build` | 0 | Build completed; PWA precache line emitted. |
| `npm run verify:chunks` | 0 | 107 chunks, 627 static edges; keeper precache 127 entries / 4,641 KiB; keeper boot 23 chunks / 1,200 KiB. |
| `npm run verify:bundle-budget` | 0 | PASS both directions; dev preview 115 chunks, 673 edges, 134 entries / 4,955 KiB, boot 23 / 1,203 KiB; keeper 107 / 627 / 127 / 4,641 KiB, boot 23 / 1,200 KiB. |
| `npm run verify:gates` | 0 | PASS — every gate in this half is green. |
| Five focused tests | 0 | 5 files / 65 tests passed. |

No source file, test, plan row, ceiling, `vite.config.ts` or deploy file was changed. Only this findings page and its index rows are in this read.
