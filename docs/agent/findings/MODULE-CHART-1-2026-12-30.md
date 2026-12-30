SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-30

# MODULE-CHART-1 — Tasks chart row claims calendar export keeps working

**Status:** FIXED — commit `90a3cb062`, merged as `5d5bdfa8b` (2026-12-30).

## PART 1 — FOR HUMANS

Shape 67 walk on the admin-on build from `origin/main` `40e6a142ad89e0f651776f2b0bae2e858580cbe5`. No app code, test, or gate changed.

**Row tested, in Admin → Hide Module Helper → Module reference:** The old row said task records stay, so breeding check-offs and the calendar export keep working. The fixed row now reads:

> `tasks` — `Hides the Tasks screen, its hub launcher and hub task block, the Home task count, task alert and Week Ahead card, the phone More entry, and the calendar export and task alarm controls in Settings; task records stay and nothing is deleted.`

This row names screens, doors, and data rather than saying “nothing”, and a keeper can check it by eye.

**Result: FAIL.** The named Tasks screen, hub launcher `Tasks`, and hub task block `Tasks — Rabbit` / `Open Tasks 5` tile did disappear. Task records stayed: after turning `tasks` back on, Tasks showed the same `5 open · 2 done.` and the same five task titles.

But hiding `tasks` also removed things the row did not name, and it broke the claim about the calendar export:

- Home summary count `Open Tasks 5` disappeared.
- Home task alert `1 DUE / OVERDUE TASK`, `Tasks →`, and the task row disappeared.
- Home `Week Ahead — Next 7 Days` card disappeared, including `Export .ICS (2)` and `Send to Google Calendar (2)`.
- Settings → Calendar Integration & Task Alarms lost `Task Naming Conventions`, `5 open dated tasks available`, `Export 5 Open Tasks (.ICS)`, and `Automatically send newly added tasks to calendar` with its two task checkboxes. The calendar section still opened for import and alarm controls, but the task calendar export did not keep working while `tasks` was hidden.
- Phone More sheet lost its `Tasks` entry.
- The top nav and the hamburger menu had no `Tasks` entry before or after; they did not change. Breeding Record words were unchanged. The Tasks screen route `/tasks/` sent the visitor to `/` (`My Workspace — All Species`), so the screen itself was removed as claimed.

**Switch back on:** `Reset Sandbox Overrides` cleared the only override. The `tasks` row returned to `tasks Content Active — Test Hide`, with no sandbox banner. Home showed `Open Tasks 5`, `Week Ahead — Next 7 Days`, `Export .ICS (2)`, `Send to Google Calendar (2)`, `1 DUE / OVERDUE TASK`, and `Tasks →` again. Settings showed `Export 5 Open Tasks (.ICS)` again. Tasks showed `Tasks — Rabbit` and `5 open · 2 done.` again. The app was as it was.

## PART 2 — FOR AI / DEVELOPERS

**Build stamp:** admin-on dev-preview build (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build`) from `origin/main` `40e6a142ad89e0f651776f2b0bae2e858580cbe5`. `dist/build.json`: entry `assets/index-CbJkr9sY.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-30T08:13:47.558Z`, `commit` `40e6a142`, `dev` false. Admin menu item `Admin` was present.

**Mode:** fresh persistent Chromium profile; sample herd onboarding completed (`293 rabbits, 3 breedings, 7 tasks`); local preview at `http://127.0.0.1:4173/`; desktop 1280 × 900 and phone 390 × 844. Switch used: Admin → Hide Module Helper → `The switch` → row `tasks Content Active — Test Hide` → `Test Hide`. Banner after hiding: `Sandbox preview active (1 override) — local to this browser only; source code is unchanged.` Restore used `Reset Sandbox Overrides`; row returned to `tasks Content Active — Test Hide` with no override.

**Row source:** `src/app/adminModuleReference.ts:513-521`; the exact `hideNote` is at line 521.

### Numbered walk results

| # | Place checked | Exact words before hiding | Exact words after hiding `tasks` | Verdict |
| --- | --- | --- | --- | --- |
| 1 | Tasks screen `/tasks/` | `Tasks — Rabbit`; `5 open · 2 done. Overdue tasks first; tick one off or link it to an animal.`; five task rows starting `Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover`; buttons `Breeding Tick Sheet`, `Print task list`, `Add Task`. | Opening `/tasks/` landed at `/` and showed `My Workspace — All Species`; no `Tasks — Rabbit`, no task list. | PASS — screen removed as claimed. |
| 2 | Species Hub quick actions / hub launcher | `QUICK ACTIONS` list: `Customize`, `Bench`, `Herd`, `Breeding`, `Tasks`. | `QUICK ACTIONS` list: `Customize`, `Bench`, `Herd`, `Breeding`, `Pedigree`; no `Tasks`. Block mode label `Daily Chores` / `Tasks + Breedings` stayed. | PASS — named hub launcher removed; `Pedigree` filled the slot. |
| 3 | Species Hub task block | `Open Tasks 5`; `Tasks — Rabbit`; `#2`; `Tap any checkbox to mark completed`; `Open (5)`; `Done (2)`; `Add Task`; task rows. | No `Open Tasks 5`, no `Tasks — Rabbit`, no `#2` task block. `Rabbit Hub Settings` and `Remove sample data (... 7 tasks ...)` stayed. | PASS — named hub task block removed; `7 tasks` count stayed because records stayed. |
| 4 | Home summary count | Aria `Open Tasks: 5, open Rabbit Tasks`, visible `Open Tasks` / `5`. | Summary buttons only `Species` / `1`, `Gestations` / `1`, `Startup` / `Home`; no `Open Tasks`. | FAIL — unnamed removal. |
| 5 | Home task alert | `1 DUE / OVERDUE TASK`; `Tasks →`; `Copper Creek Crimson Clover — Pre-Kindling Health & Bedding Check`. `1 DOE DUE SOON` and `View Breeding` also present. | No `1 DUE / OVERDUE TASK`, no `Tasks →`, no task row. `1 DOE DUE SOON`, `Copper Creek Crimson Clover — Due in 2 days`, and `View Breeding` stayed. | FAIL — unnamed removal. |
| 6 | Home `Week Ahead — Next 7 Days` | Expanded card: `Week Ahead — Next 7 Days`; `1 overdue · 0 today · 1 upcoming`; `Export .ICS (2)`; `Send to Google Calendar (2)`; `Next 7 Days`, `Next 14 Days`, `Next 31 Days`; task rows; `Open Rabbit`. | No Week Ahead section (`0` matching sections); no `Export .ICS (2)`, no `Send to Google Calendar (2)`, no agenda task rows. | FAIL — unnamed removal and contradicts “calendar export keep working”. |
| 7 | Settings → `Calendar Integration & Task Alarms` expanded | `Task Naming Conventions`; `Include animal name in titles (uncheck to show ID only)`; `Include configured species / herd prefix`; `Calendar preview: Palpation Check: Copper Creek Briar (× Copper Creek Marshal) [Rabbit]`; `5 open dated tasks available`; `Export 5 Open Tasks (.ICS)`; `Automatically send newly added tasks to calendar`; `New dated tasks use your selected calendar mode above.`; `Include tasks auto-generated from new breeding events`; `Include manually created tasks`. | Those controls were absent. The section still showed `Calendar Destination Mode`, `Google Calendar Web Links + .ICS Fallback`, `External / Desktop Calendar App`, `Calendar import — incoming`, `Review a calendar file (.ics)…`, and alarm controls, but no task naming, no `Export 5 Open Tasks (.ICS)`, and no automatic task dispatch toggles. | FAIL — contradicts “the calendar export keep working”. |
| 8 | Top nav and hamburger menu | Top nav: `All Species`, `Dashboard`, `Herd`, `Bench`, `Breeding Record`, `Pedigree`, `Memo Pad`. Menu: `Settings`, `Developer`, `Import / Export`, `Admin`, `Memo Pad`, `Refresh app`, `Search (coming soon)`, `Documentation (coming soon)`. | Same top nav and same menu; no `Tasks` entry existed before or after. | PASS / no change. |
| 9 | Phone More sheet (390 × 844) | `More screens`; `Find (quick jump search)`; `All Species`; `Tasks`; `Bench`; `Memo`; `Import`; `Settings`; `Customize bar`; `Reset to default`. | `More screens`; `Find (quick jump search)`; `All Species`; `Bench`; `Memo`; `Import`; `Settings`; `Customize bar`; `Reset to default`; no `Tasks`. | FAIL — unnamed removal. |
| 10 | Cross-link from Breeding Record | `Breeding Record`; `Pick a Buck and a Doe, or type a new name, to log the pairing and schedule tasks.`; `Pregnancy check confirmed`; `Schedule tasks`; `To preview the tasks, pick a Buck and a Doe.`; `Rabbit Breeding & Kindling Ledger (3)`. | Same words; no change. No separate check-off control was visible on Breeding Record; the check-off boxes live in the hidden Tasks screen and hub task block. No check-off action was performed. | PASS for Breeding screen words; task records verified by restore below. |
| 11 | Restore `tasks` | — | `Reset Sandbox Overrides` cleared the override. Row `tasks Content Active — Test Hide`; no sandbox banner. Home again: `Open Tasks 5`, `Week Ahead — Next 7 Days`, `Export .ICS (2)`, `Send to Google Calendar (2)`, `1 DUE / OVERDUE TASK`, `Tasks →`. Settings again: `Export 5 Open Tasks (.ICS)`. Tasks again: `Tasks — Rabbit`; `5 open · 2 done. Overdue tasks first; tick one off or link it to an animal.`; same five task titles. Dashboard again: `Tasks` quick action, `Open Tasks 5`, `Tasks — Rabbit` block. Phone More again: `Tasks`. | PASS — app restored as it was. |

### Why the row fails

The old row named only the Tasks screen, its hub launcher, and the hub task block, and it said the calendar export keeps working because task records stay. In this build, hiding `tasks` removes the task surfaces from Home (`Open Tasks 5`, task alert and `Week Ahead` with export buttons), removes the phone More `Tasks` entry, and gates off the Settings task export and automatic task dispatch controls while leaving the rest of the calendar section active. The gates are visible in code: `src/components/HomeSpeciesScreen.tsx:301` and `:305` (`HomeSummaryStrip` and Week Ahead mounted only when `tasksEnabled`), `src/components/settings-sync/calendarSection/CalendarSectionPart3.tsx:181` (Task Naming Conventions) and `:259` (`Export ... Open Tasks (.ICS)`), `src/components/settings-sync/calendarSection/CalendarSectionPart4.tsx:30` (automatic task dispatch toggles), and `src/components/settings-sync/useSettingsSyncBindings.tsx:75` (`openDatedTasks` emptied when hidden). Hidden task records did survive the hide and return on restore.

**Fix landed:** The row now names all these removals and says task records stay and nothing is deleted. App behaviour did not change. The row reads cleanly in the Module reference panel at 1280 × 900 and 390 × 844. No test, gate script, prompt, workflow, deploy file or engine pin changed.
