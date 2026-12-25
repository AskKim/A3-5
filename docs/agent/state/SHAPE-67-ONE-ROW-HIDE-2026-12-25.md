SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 67 — one module-chart row tested against the build (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** idle work shape 67 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Every row in a module chart says what hiding that module removes. Done when one row is tested against the build." Look job: one file, one row, no app change committed. No app code, test or check added.

**Base used:** `AskKim/A3-5` `origin/main` **`b76f18e89ffc67bafe03471ad69cacb63044b028`** (`b76f18e89`) on branch `shape67-work`.

## PART 1 — FOR HUMANS

### Short answer

**The row I tested is `ics-calendar` (ICS calendar) in the Admin module chart. The row is right. No defect found.** Hiding `ics-calendar` removes the calendar card from the Import/Export hub, the `Calendar Integration & Task Alarms` subunit and its jump link from Settings, and the `.ICS` hand-off buttons from the species dashboard. The next build replaces the confirmation modal chunk with a 66-byte stub and leaves the `.ics` builder code in place.

**Chart location:** the Admin module chart is built from `ADMIN_MODULE_REFERENCE` in `src/app/adminModuleReference.ts` (48 rows) and rendered by `src/components/ModuleReferenceScreen.tsx` / the Hide Module Helper page. The row lives at `src/app/adminModuleReference.ts:228-239`. The hide switch is the one word at `src/app/moduleHiderIds.ts:142`.

**Row words:**

- `hideEffect: 'launcher'` — the chart badge reads **"Hides its launchers"**.
- `hideNote:` **"The calendar card leaves the hub, the Calendar Integration subunit and its jump link leave Settings, and the .ICS hand-off buttons go with it; the confirmation modal is stubbed out of the build at the next build, while the .ics builder code stays with the boot wiring that imports it."**

### Build stamp

| Build | `build.json` entry | Entry bytes | `appVersion` | `builtAt` | `commit` | `dev` |
| --- | --- | ---: | --- | --- | --- | --- |
| Baseline (before hide) | `assets/index-DSd4_g68.js` | 376,902 | `0.1.0-alpha.4` | `2026-12-25T05:03:43.357Z` | `b76f18e8` | false |
| Hidden `ics-calendar` | `assets/index-CqfwQOh3.js` | 376,826 | `0.1.0-alpha.4` | `2026-12-25T05:04:54.701Z` | `b76f18e8` | false |

Both builds ran on base commit `b76f18e89ffc67bafe03471ad69cacb63044b028` with no other edit.

### Commands run

1. **Baseline build:** `npm run build` → exit 0.
2. **Hide one module:** one local line edit in `src/app/moduleHiderIds.ts:142`: `'ics-calendar': ACTIVE,` → `'ics-calendar': 'hidden',`. This edit was **not committed** and was reverted with `git checkout -- src/app/moduleHiderIds.ts`.
3. **Hidden build:** `npm run build` → exit 0.
4. **Look at the built app:** served each `dist/` on loopback (`127.0.0.1:8137` baseline, `127.0.0.1:8138` hidden) with a small static server and opened it in real headless Chromium **159.0.8154.6** (Playwright cache `chromium_headless_shell-1255`, `LD_LIBRARY_PATH` pointed at `~/.local/pw-libs`). In a fresh browser context each run: completed Getting Started (`Keep default`, `Keep default`, `Finish with sample herd`), then visited `/?route=settings`, `/?route=importExport`, `/dashboard/`, `/tasks/` and `/`. Both runs ended with **0 page errors** and **0 console errors**.
5. **Read back the artifacts:** compared `dist/build.json`, `dist/hidden-omitted.json`, `dist/assets/*.js` (names, bytes, text) and `dist/sw.js` precache totals.

### What the row claims, and what the build showed

| Claim in the row | Baseline build | Hidden build | Verdict |
| --- | --- | --- | --- |
| "The calendar card leaves the hub" | Hub body text contains the card **`Tasks & Breeding Calendar`** (the `calendar-ics` exporter, `.ICS`); hub body 23,212 chars; Exporters section renders | Card text **absent**; hub still renders Exporters with the other cards; hub body 22,933 chars (−279) | Right |
| "the Calendar Integration subunit and its jump link leave Settings" | Settings body text contains **`Calendar Integration & Task Alarms`**; Settings body 4,050 chars | Text **absent**; Settings still renders; Settings body 3,776 chars (−274) | Right |
| "the .ICS hand-off buttons go with it" | Species dashboard has **5** buttons whose aria-label is `Add … to system calendar` | Species dashboard has **0** such buttons; `/tasks/` and `/` had 0 in both builds | Right |
| "the confirmation modal is stubbed out of the build at the next build" | `CalendarIntegrationModals-BkIpw7O2.js` is **8,082 B**; `hidden-omitted.json` has **26** stubs and no `ics-calendar` entry | `CalendarIntegrationModals-*.js` is **gone**; `hidden-omitted.json` has **27** stubs, adding `{"id":"ics-calendar","modulePath":"src/components/CalendarIntegrationModals","exportName":"CalendarSyncConfirmModal"}`; stub `_hidden-screen_CalendarSyncConfirmModal-COvyxjDX.js` is **66 B** | Right |
| "while the .ics builder code stays with the boot wiring that imports it" | `calendarExport-CQbRCiNf.js` (15,793 B) has `BEGIN:VCALENDAR`; 3 chunks carry `BEGIN:VCALENDAR` | `calendarExport-C8_5_LDs.js` (15,779 B) stays and has `BEGIN:VCALENDAR`; still **3** chunks carry `BEGIN:VCALENDAR`; boot chunk `index-CqfwQOh3.js` keeps its 2 lazy loaders that call `buildIcsCalendarForTasks` from that chunk | Right (see note) |

**Note on the last claim, not a defect:** the builder code stays in its own lazy `calendarExport-*.js` chunk, not inside the boot entry chunk. The boot entry has no `BEGIN:VCALENDAR` text; it keeps two lazy `import('./calendarExport-…js')` handlers that call `buildIcsCalendarForTasks`, and staying screens (`HomeSpeciesScreen`, `SettingsRouteView`, `BreedingScreen`, `SchedulerGantt`, `pedigreeCalendarClient`, `ImportExportHubScreen`) import the same chunk. "Stays with the boot wiring that imports it" is accurate as "kept for the boot wiring and staying screens"; the builder bytes are in the lazy chunk.

### What is gone, and what is left — by the numbers

| Measure | Baseline | Hidden | Change |
| --- | ---: | ---: | ---: |
| JS chunks in `dist/assets` | 106 | 106 | 0 |
| Total JS bytes in `dist/assets` | 3,754,703 | 3,746,604 | **−8,099 B** |
| `CalendarIntegrationModals` chunk | 8,082 B | absent (66 B `_hidden-screen_` stub) | −8,016 B chunk |
| `hidden-omitted.json` omitted screens | 16 | 16 | 0 |
| `hidden-omitted.json` stubs | 26 | 27 | **+1** (`ics-calendar`) |
| `hidden-omitted.json` payloads | 1 | 1 | 0 |
| Precache entries (from build log) | 123 | 123 | 0 |
| Precache size (from build log) | 4,639.80 KiB | 4,631.89 KiB | **−7.91 KiB** |
| `calendarExport` chunk | 15,793 B | 15,779 B | stays |

**Left in place:** the Import/Export hub and its other exporter cards (only the `Tasks & Breeding Calendar` card left); Settings and its other sections (only the Calendar Integration subunit left); the `.ics` builder chunk and the shared `BEGIN:VCALENDAR` code; and all task, breeding and animal records (no data path changed).

### Verdict

**The `ics-calendar` row is right.** Every claim it makes about hiding is visible in the real build or in the built app served in a browser: the card leaves the hub (text present → absent), the Settings subunit and jump link leave (text present → absent), the dashboard hand-off buttons go from 5 to 0, the modal chunk is replaced by a 66-byte stub and `hidden-omitted.json` grows from 26 to 27 stubs, total JS falls by 8,099 B, precache falls by 7.91 KiB, and the `.ics` builder code stays in `calendarExport-*.js`. **No defect.**

**Coverage:** **1 of 48** chart rows tested against the build; **47 remain**. **Next job shape 67 revealed:** shape 68 — "The follow chart: hide one module and confirm its dependents leave with it. Done when both are observed and written."

## PART 2 — FOR AI / DEVELOPERS

- **Chart source:** `ADMIN_MODULE_REFERENCE` in `src/app/adminModuleReference.ts` (48 entries; `hideEffect` at line 86, row `'ics-calendar'` lines 228–239, `hideNote` at line 238); rendered by `ModuleReferenceScreen.tsx` (`buildAdminModuleChart`). Chart legend labels: `screen` = `Hides the screen`, `launcher` = `Hides its launchers`, `none` = `Is this even a thing?` (`MODULE_HIDE_EFFECT_LABELS`, lines ~656–660).
- **Switch:** `src/app/moduleHiderIds.ts:142` `'ics-calendar': ACTIVE,` (`ACTIVE` = `'active'`). The temporary hide edit matched `scripts/hidden-build-flip.ts` `withHidden` spelling (`'hidden'`).
- **Build outputs:** baseline `hidden-omitted.json` `{omitted:16, stubs:26, payloads:1, auditBuild:false, devPreview:false}`, `CalendarIntegrationModals-BkIpw7O2.js` 8,082 B, `calendarExport-CQbRCiNf.js` 15,793 B; hidden `{omitted:16, stubs:27, payloads:1}`, stub `_hidden-screen_CalendarSyncConfirmModal-COvyxjDX.js` 66 B, `calendarExport-C8_5_LDs.js` 15,779 B, no `CalendarIntegrationModals` asset. Build log precache: 123 entries 4,639.80 KiB → 123 entries 4,631.89 KiB.
- **Browser anchors:** headless Chromium 159.0.8154.6 (`~/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`); static server loopback 8137/8138; Getting Started completed with sample herd in each fresh context; `?route=settings` and `?route=importExport` resolved by the built app; Settings text 4,050 → 3,776 chars; Hub text 23,212 → 22,933 chars; Dashboard calendar icon buttons (`aria-label` ending `to system calendar`) 5 → 0; page and console errors `[]` on both builds.
- **Source anchors for runtime gates:** `ImportExportHubScreen.tsx:612-614` filters `BUILTIN_NON_NATIVE_EXPORTERS` with `isAppRouteEnabled(EXPORTER_MODULE_IDS[exporter.id] ?? 'importExport')`; registry card `calendar-ics` name `Tasks & Breeding Calendar` at `src/domain/exporters/registry.ts:515-523`, owner map at `:1085`; Settings gate `calendarModuleEnabled = isAppRouteEnabled('ics-calendar')` in `src/components/settings-sync/useSettingsSyncBindings.tsx:145-147`; dashboard task calendar button gate at `src/components/speciesDashboard/TaskRowChrome.tsx:180` / `SpeciesHubBlocks.tsx:890`; modal stub declaration `MODULE_BUILD_STUBS['ics-calendar']` at `src/app/moduleHiderIds.ts:325-330`; builder `buildIcsCalendarForTasks` in `src/domain/calendarExport.ts:327`.
- **Wording note:** `index-*.js` contains two minified call sites of `buildIcsCalendarForTasks` behind lazy import `hl()` → `calendarExport-*.js`; the boot chunk itself carries no `BEGIN:VCALENDAR`. `BEGIN:VCALENDAR` count by chunk in both builds: 3 (`calendarExport`, `calendarImportWrite`, `SettingsRouteView`).
- **Checks run:** only `npm run build` twice (baseline and hidden) and the headless-browser look. No test suite, no gate added. Existing docs checks run after writing (listed in the wire entry).
- **Cleanup:** `/tmp/shape67-base-dist`, `/tmp/shape67-hidden-dist`, `/tmp/shape67-*.mjs|cjs`, `/tmp/shape67-*.log`, `/tmp/serve-*.log`, `/tmp/build-*.log`, browser processes and static servers removed before landing; the temporary `src/app/moduleHiderIds.ts` edit was reverted, and `git status` before the commit holds only this page, two docs index rows, the live-doc line and the wire entry.
- **Change boundary:** no app code, test, gate, ceiling, dependency, `AGENTS.md`, prompt or deploy file committed; docs only.
