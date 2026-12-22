SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# WALK-HOME-HIDER-1 — Home and Hide Module Helper keeper walk at 390 × 844 and 1280 × 900 — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `WALK-HOME-HIDER-1`, a keeper walk of the published preview `https://askkim.github.io/A3-5/` at 390 × 844 touch and 1280 × 900 on the Home screen and the module hider screen (`Admin → Hide Module Helper`), with a fresh `Willow Bend Rabbitry` sample workspace (293 animals / 327 records).
**Build walked:** published preview before the fixes; after-fix checks are build/test/typecheck only, not a second browser walk of the published preview.
**Screenshots:** `docs/agent/findings/walk-home-hider-2026-12-22/` (untouched before-state captures).
**Commits:** `2b28e88e1` (Home focus order and hidden-module doors, landed on main as merge `248ec5adf`); `a544c5e97` (hider phone tables and sandbox counts, landed on main as merge `8c7dd7e4e`); `59b9331b1` (this findings page and screenshots, landed as merge `a42fcbef5`); `95d3409b7` (hide breeding-linked tasks from Week Ahead, landed as merge `0bf34cd8b`).

## PART 1 — FOR HUMANS

### Findings

| # | Finding | 390 px y | Evidence | Status |
| --- | --- | --- | --- | --- |
| 1 | **HOME-FOCUS-ORDER** — Tab order followed DOM order while CSS `order` changed the visual order. After `Close device capability notice` (y 431) Tab jumped to `Open All species Memo Pad` (y 1418) and `Hide strip` (y 1551), then back up to `Week Ahead` (y 1147) and `Rabbit` (y 573). | 431 → 1418 → 1551 → 1147 → 573 | `home-390-before.webp`, `home-1280-before.webp` | **Fixed** in `2b28e88e1`, landed in `248ec5adf` |
| 2 | **HOME-HIDDEN-AGENDA** — With `breeding` hidden, Week Ahead still showed the breeding-sourced `Expected Kindling Check & Kit Count` row and its `1 overdue · 0 today · 1 upcoming` meta; its `Open Rabbit` opened the hidden breeding screen. | Week Ahead header 1049; item / `Open Rabbit` 1452 | `home-390-breeding-hidden-week-ahead.webp` | **Fixed** in `2b28e88e1` (birth items) and completed in `95d3409b7` (breeding-linked tasks), landed in `248ec5adf` and `0bf34cd8b` |
| 3 | **HOME-HIDDEN-DASHBOARD** — With `dashboard` hidden, Home still showed the species name button, `Open Hub` and `Do Tasks`, plus Week Ahead `Open Rabbit`; clicks did nothing (route fell back to Home). | `Open Hub` 586; `Do Tasks` 818 | `home-390-hidden-modules.webp`, `home-390-hidden-more.webp` | **Fixed** in `2b28e88e1`, landed in `248ec5adf` |
| 4 | **HIDER-SWITCH-TABLE** — `The switch` module table wrapper scrolled sideways (`scrollWidth 620` vs `clientWidth 320`); Status, Follows and Sandbox (`Test Hide` / `Test Show`) were off-screen until a sideways scroll. | Table start 1439 | `hider-390-switch.webp`, `hider-1280-switch.webp` | **Fixed** in `a544c5e97`, landed in `8c7dd7e4e` |
| 5 | **HIDER-REFERENCE-TABLES** — The four Module reference tables each scrolled sideways (`scrollWidth 900` vs `clientWidth 354`); right-hand columns were off-screen until a sideways scroll. | First table 2169 | `hider-390-reference.png` | **Fixed** in `a544c5e97`, landed in `8c7dd7e4e` |
| 6 | **HIDER-COUNTS-MISMATCH** — After `Test Hide memo`, the switch list said `48 modules · 19 active · 29 hidden` while the Module reference summary still said `28 hidden`, the memo row stayed `Active`, and Engine extraction still said `Switched on 20 / Hidden 28`. | Switch counts near `The switch` (y 1439 table; counts above) | `hider-390-switch.webp`, `hider-390-reference.png` | **Fixed** in `a544c5e97`, landed in `8c7dd7e4e` |

### What changed

1. **Home focus order:** Home sections now render in visual order in the DOM (title, notices, onboarding/start-herd, species cards, Week Ahead, intro/summary/memo). The inline `order` styles are removed, so Tab moves down the page without jumping. Test pins DOM order and the absence of inline `order`.
2. **Hidden breeding agenda:** `HomeSpeciesScreen` passes `breedings: breedingEnabled ? snapshot.breedings : []` into `buildMultiSpeciesAgenda`, so both the birth row and its count disappear with the breeding module.
3. **Hidden dashboard doors:** `dashboardEnabled` now gates the species-name hub button and `Open Hub`; `Do Tasks` and Week Ahead task `Open Rabbit` route to `tasks` when dashboard is hidden (tasks stays active); `Inspect Cages` routes to `herd` if dashboard is hidden. Tests cover the hidden doors and the Tasks routes.
4. **Hider tables on phones:** Below 768 px the switch and reference tables stack each row into labelled blocks (`Module`, `Bracket`, `Status`, `Follows`, `Sandbox`; and the seven reference columns), with a full-width 44 px `Test Hide` / `Test Show` button. Desktop (1280 px) keeps the same table layout and minimum widths.
5. **Sandbox count consistency:** The Module reference chart and its summary read sandbox overrides; `summarizeEngineExtraction` and `describeEngineExtraction` accept optional status overrides and `EngineExtractionSection` passes the live overrides. All hidden counts and row states now agree with the switch list.

### Checked and clean at both sizes

- No leaf text clipped on Home or Hide Module Helper at 390 px; the only clipped element is the skip link.
- Every visible control has an accessible name.
- No tap target under 44 px on these screens; the 16 × 16 checkbox inputs sit inside 44 px wrapping labels. On desktop, 36 px hider buttons are fine because the 44 px touch floor applies at `(hover: none)`.
- Hide Module Helper Tab order is monotonic; Home Tab order is fixed above.
- The `MODULE_STATUS` `<pre>` scrolls sideways on purpose (`aria-label="MODULE_STATUS snippet, scrolls sideways"`).
- The ownership inventory table fits at 390 px without sideways scroll.

### Not re-reported

Checked `docs/agent/findings/` and `docs/agent/state/` first: `ZOOM-REFLOW-200-400-1` says the hider-helper route was not walked; `TAB-ORDER-LONGEST-FORM` observed Home DOM order but did not report it; `REPORTS_MODULE_OFF_BY_DEFAULT_2026-12-21` only notes the sandbox switch. No open report covers these six defects.

### Owner calls

None of the fixes changed keeper wording. Owner call settled: the sideways-scrolling `MODULE_STATUS` code block stays as it is and was not changed.

### Checks

- **Code landing `2b28e88e1`:** `npx tsc --noEmit` PASS, `npm run verify:gates` PASS, `npm run build` PASS, `npm run verify:chunks` PASS (106 chunks, 601 edges, 125 precache entries / 4623 KiB, boot 21 chunks / 1184 KiB, under 1,242,112 B boot and unchanged keeper precache ceiling), `git diff --check` PASS; focused Home tests 42 PASS.
- **Code landing `a544c5e97`:** `npx tsc --noEmit` PASS, `npm run verify:gates` PASS, `npm run build` PASS, `npm run verify:chunks` PASS (same 106 chunks / 601 edges / 125 entries / 4623 KiB, boot 21 chunks / 1184 KiB), `git diff --check` PASS; focused hider tests 3 files / 23 tests PASS.
- **Follow-up landing `95d3409b7`:** `npx tsc --noEmit` PASS, `npm run verify:gates` PASS, `npm run build` PASS, `npm run verify:chunks` PASS (106 chunks / 601 edges / 125 entries / 4623 KiB, boot 21 chunks / 1184 KiB), `git diff --check` PASS; focused Home tests 42 PASS.

### After browser pass (RE-VIEW-1)

**Build viewed:** published preview `https://askkim.github.io/A3-5/` served `a42fcbef` (contains `248ec5adf` and `8c7dd7e4e`) at 390 × 844 touch and 1280 × 900 for five fixes. Finding 2 first failed there: Week Ahead still showed both breeding-linked tasks and `1 overdue · 0 today · 1 upcoming`. After the follow-up merge `0bf34cd8b`, the published preview still served `a42fcbef`, so finding 2 was re-checked at 390 × 844 touch and 1280 × 900 on the local dev server at `95d3409b7` (shown through the chat preview host); that build printed `repo 95d3409b7`.

- **HOME-FOCUS-ORDER:** at 390, Tab now runs down the page: notice y 431 → `Rabbit` 573 → `Open Hub` 586 → `Do Tasks` 818 → `Add Species` 996 → `Week Ahead` 1147 → `Open All species Memo Pad` 1418 → `Hide strip` 1551; at 1280 the order is also monotonic. After screenshot: `home-390-after-focus-order.webp`.
- **HOME-HIDDEN-AGENDA:** at 390 and 1280 with `breeding` hidden, Week Ahead header y 1036 now reads `Clear`, the section says no tasks or expected births are scheduled, the export button is disabled at `(0)`, and no `Expected Kindling` row remains. Card due alert for the remaining task is unchanged. After screenshot: `home-390-after-breeding-hidden.webp`.
- **HOME-HIDDEN-DASHBOARD:** at 390 and 1280 with `dashboard` hidden, the `Rabbit` heading is plain text at y 573, `Open Hub` is gone from y 586, `Do Tasks` at y 818 opens `/tasks/`, and Week Ahead `Open Rabbit` opens `/tasks/`; `Do Tasks` tap measured 44 px high. After screenshot: `home-390-after-dashboard-hidden.webp`.
- **HIDER-SWITCH-TABLE:** at 390 below 768 px, each switch row stacks under `Module`, `Bracket`, `Status`, `Follows` and `Sandbox` labels; the wrapper measures `scrollWidth 320 = clientWidth 320`, the page is 380/380 with no sideways scroll, and every `Test Hide` / `Test Show` is 296 × 44 px. The stacked table starts at y 25847 after the reference rows above it. At 1280 the table keeps its normal row layout (`1178 = 1178`). After screenshot: `hider-390-after-switch.webp`.
- **HIDER-REFERENCE-TABLES:** at 390, all four tables stack under their seven column labels; each wrapper measures `scrollWidth 354 = clientWidth 354` (first table at y 2170) with no sideways scroll. At 1280 each measures `1220 = 1220`. After screenshot: `hider-390-after-reference.webp`.
- **HIDER-COUNTS-MISMATCH:** after `Test Hide memo`, at 390 and 1280 the switch list says `48 modules · 19 active · 29 hidden`, the reference summary says `29 hidden`, the memo row reads `Hidden`, and Engine extraction says `19 modules are on and 29 hidden today`; the memo switch row is at y 35851 at 390. After screenshots: `hider-390-after-counts.webp`, `hider-1280-after-counts.webp`.

## PART 2 — FOR AI / DEVELOPERS

- **`src/components/HomeSpeciesScreen.tsx`:** sections moved into DOM order title → notices → onboarding/start-herd → cards → Week Ahead → intro/summary; all inline `style={{ order }}` removed. Added `dashboardEnabled`, gated name button / `Open Hub` / cages-alert condition, routed `Do Tasks`, agenda task `Open Rabbit` and `Inspect Cages`; agenda receives `breedings: breedingEnabled ? snapshot.breedings : []`.
- **`src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx`:** pins DOM order and no inline `order`; hidden-breeding agenda rows/counts; hidden-dashboard doors and Tasks routes.
- **`src/components/ModuleMaintenanceSection.tsx` / `ModuleReferenceScreen.tsx`:** tables use `hider-maint-table` / `hider-ref-table` classes with `data-label` cells; reference rows merge `useSandboxModuleOverrides()` statuses before `summarizeAdminModuleChart`.
- **`src/index.css`:** responsive stacked-row rules under `@media (max-width: 48rem)`; desktop keeps `min-width: 620px` / `900px`.
- **`src/app/engineExtractionReport.ts` / `src/components/EngineExtractionSection.tsx`:** optional `Partial<Record<AppModuleId, AppModuleStatus>>` override argument defaults to `{}`; panel passes sandbox overrides.
- **Tests:** `moduleReferenceScreen.render.test.tsx` and `engineExtractionSection.render.test.tsx` pin sandbox-hidden rows, summary count and extraction count.
- **Week Ahead follow-up (`95d3409b7`):** `HomeSpeciesScreen` filters `snapshot.tasks` by `!task.linkedBreedingId` when `breedingEnabled` is false before building the agenda; test covers a breeding-linked Birth Check task and the birth item together.
- **Screenshots:** `docs/agent/findings/walk-home-hider-2026-12-22/` before files (`home-390-before.webp`, `home-1280-before.webp`, `hider-390-collapsed.webp`, `hider-390-switch.webp`, `hider-390-reference.png`, `hider-1280-switch.webp`, `home-390-hidden-modules.webp`, `home-390-hidden-more.webp`, `home-390-breeding-hidden-week-ahead.webp`) and after files (`home-390-after-focus-order.webp`, `home-390-after-breeding-hidden.webp`, `home-390-after-dashboard-hidden.webp`, `hider-390-after-switch.webp`, `hider-390-after-reference.webp`, `hider-390-after-counts.webp`, `hider-1280-after-counts.webp`).
