SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk, 2026-12-15: Tasks and reminders

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

I walked Tasks and reminders as a keeper at phone width (390 × 844) and desktop width (1280 × 900).
The walk ran on the dev build at `http://localhost:3004` from a fresh workspace. I fixed three small,
test-provable defects; the rest are findings for Kim, most important first.

**The workspace.** Fresh onboarding named the workspace `Tasks Walk`, with Rabbit as the only
species. I added two does: `Briar` (`TW-001`) and `Clover` (`TW-002`). The walk began just after
midnight on 2026-12-15 in the browser's local zone (UTC was still the early hours of 2026-12-15).

### Doors and exact words

- From the herd, the keeper opens `Dashboard` in the top bar, then presses `Open Chores` on the
  species pulse strip. That opens `/tasks/`, headed `Tasks — Rabbit`.
- The species hub also has the `Rabbit Master Task List` block with its own `Add Chore` button.
- The Home card button is `Do Tasks`, but it opens the species hub, not `/tasks/`. From there the
  keeper must still find `Open Chores` or the task block.

The Tasks screen says, in its own words:

> `5 open · 1 done. Overdue chores first; tick one off or link it to an animal.`

Its filters and buttons read `Open`, `Done`, `All`, `Last 35 days`, `60 days`,
`Breeding Tick Sheet` and `Add a chore`. With no rows it says `No chores here — add one above and
it joins the hub board.`; the Done filter says `No chores are ticked off yet.`

### What each step did

1. **Door.** I reached Tasks from the herd without knowing the address, using `Dashboard` then
   `Open Chores`; the hub's `Rabbit Master Task List` block and `Add Chore` were the second door.
2. **Add and reload.** I added `Groom Briar` for one animal and `Clean water bottles` for the whole
   herd, both with due dates. I also added `Order feed` (2026-12-10), `Check first aid kit` (no
   date), `Clover health check` (2026-12-18), `Deep clean hutches` (2027-03-01), `Renew hay order`
   (2027-03-15) and `Feed Briar` (2026-12-15). They survived a full reload. Home showed the daily
   agenda with `1 overdue · 1 today · 2 upcoming`, later `2 overdue · 1 today · 0 upcoming`, and
   rows such as `2026-12-10 (Overdue)` and `2026-12-15 (Today)`. Its export button reads
   `Export Agenda .ICS (n)`.
   - **Defect found and fixed.** After saving a chore linked to one animal, the Add form kept that
     animal and its due date. The next herd-wide chore silently linked to the previous animal, twice
     in the walk. The reopened form showed `Linked animal: Briar (TW-001)` and the old due date.
     This is fixed in `f149179a0`; the next chore now opens with `No linked animal` and today's date.
3. **Reminders.** I opened Settings → `Calendar Integration & Task Alarms`, whose badge reads
   `OUTGOING` and whose summary read `09:30 · 1 alarm`. Its exact sentence is:
   > `Outgoing only: sends task reminders to Google Calendar, desktop apps, or offline .ICS files. Nothing in this section reads a calendar back in.`
   I ticked `Automatically send newly added tasks to calendar`, left `Scheduled local time on due
   date` at `09:30`, ticked `Include alarm notifications` and chose one alarm, `2 days before`.
   Saving the far-ahead `Renew hay order` chore (due 2027-03-15) downloaded
   `renew-hay-order-2027-03-15.ics` and showed the toast:
   > `Downloaded 1 calendar event (.ICS) with alarm.`
   Nothing asked for browser notification permission, nothing showed an in-app reminder, and no
   sentence told the keeper that the file must be imported into a calendar app (or Google Calendar
   connected) before an alarm can fire. The browser reminder engine in the tree is not wired to any
   screen. This is finding 1.
4. **Awkward states.**
   - **No date.** The chore showed `No due date` on Tasks and on the hub; it stayed out of the dated
     Home agenda and its `.ics` export.
   - **Past due.** The hub said `Overdue: Dec 10, 2026`; Home said `2026-12-10 (Overdue)`. On the
     Tasks screen the date was red only, with no `Overdue` word.
   - **Completed.** Ticking `Groom Briar` moved it to the `Done (1)` filter, drawn with a line
     through it; the Tasks check button's accessible name is `Reopen Groom Briar`, and the hub's is
     `Mark Groom Briar open`. Neither row shows the word `Completed`.
   - **Sold, archived, deleted.** Marking Clover `Sold` showed the profile line
     `TW-002 · Rabbit · Sold · Archived (Pedigree Retained)` and the prompt `Archive Clover to
     OPFS`. The open chore `Clover health check` disappeared from Tasks, the hub and Home with no
     message; the hub count went from `Open (7)` to `Open (6)`. `Restore to Active Herd` brought the
     chore back. Archiving Clover without a sale also hid it. The delete dialog listed
     `Breeding records: 0`, `Active pedigrees: 0` and `Archived pedigrees: 0`, with no row for
     linked chores. Its second warning begins `Delete Clover for good? Take your own backup now if
     you want this record back, from Hub → System Backup.` The toast after deletion read:
     > `Clover is gone for good. With it: none. Kits keep a marker. Backups: Hub → System Backup.`
     The chore stayed hidden, and the Rabbit herd line read `2 (1 active)` because a stub was kept.
     This is finding 2.
5. **Calendar side.** The far-ahead `.ics` carried:
   ```text
   DTSTAMP:20261215T050020Z
   DTSTART:20270315T093000
   DTEND:20270315T100000
   TRIGGER:-P2D
   SUMMARY:Renew hay order [Rabbit]
   ```
   `DTSTART` is the keeper's chosen local time (`09:30`) written as floating local time, with no
   `Z` and no `TZID`; it is not shifted to UTC. `DTSTAMP` is UTC with `Z` because it is the file's
   creation stamp. The Tasks screen has no month calendar of its own; dated chores appear in the
   Home agenda and in `.ics` files. Before the Settings fix, the bulk export said
   `6 open dated tasks available` and `Export 6 Open Tasks (.ICS)` while Tasks showed five dated
   open chores, and the export included the hidden `Clover health check [Rabbit]`. This is fixed in
   `c9f104753`; after the fix Settings said `5 open dated tasks available` and
   `Export 5 Open Tasks (.ICS)`.
6. **Other promises checked.** The Home alert said `3 Due / Overdue Tasks` but named only
   `Order feed · Clean water bottles`, hiding the third chore with no sign. This is fixed in
   `9b8dc7b79`: it now reads `Order feed · Clean water bottles +1 more`. The `Do Tasks` button on
   Home opens the species hub rather than Tasks; the keeper needs one more click on `Open Chores`.

### Findings, most important first

1. **Open — a reminder promise the app does not tell the keeper how to keep.** Settings offers
   `Automatically send newly added tasks to calendar` and `Include alarm notifications`, and the
   save toast promises `Downloaded 1 calendar event (.ICS) with alarm.` What really happens is a
   file download: no browser permission is asked, no notification is shown, the browser reminder
   engine (`src/storage/reminderScheduler.ts`) is not connected to any screen, and nothing says the
   keeper must import the file or connect Google Calendar for an alarm to fire. A browser can keep
   a reminder only if the calendar app imports it or a tab/service worker is running and permitted;
   the screen says neither. Needs Kim's word on the copy and delivery promise. Register row:
   `copy-reminder-firing-promise`.
2. **Open — an open chore vanishes silently when its animal is sold, archived or deleted.** The
   open `Clover health check` left Tasks, the hub and Home with no notice; `Open (7)` became
   `Open (6)`. The delete dialog listed `Breeding records: 0`, `Active pedigrees: 0`, `Archived
   pedigrees: 0` and omitted linked chores; the toast said `With it: none.` while the chore still
   existed in storage. Needs Kim's word on whether the chore is hidden with a warning, moved, or kept
   visible. Register row: `defect-archived-animal-chores-vanish`.
3. **Fixed `47fb0cd99` — the Tasks screen hid status words behind colour and line-through.** On
   `/tasks/` an overdue date was only red, today's date was only sage, and a done row was only
   struck through; the words `Overdue`, `Today` and `Completed` appeared on the hub or Home agenda
   instead. A keeper who cannot rely on colour or a screen reader heard `Reopen Groom Briar` but
   not `Completed`. Each row now says `Overdue: Dec 10, 2026`, `Today: Dec 15, 2026`, `Completed`
   or `No due date` in words, and the tick button's accessible name carries the same word. Register
   row `copy-tasks-status-words` removed.
4. **Fixed `9b8dc7b79` — Home due-task alert hid the third chore.** It said
   `3 Due / Overdue Tasks` over `Order feed · Clean water bottles`, with no `+1 more`. It now appends
   `+N more` like the other card alerts.
5. **Fixed `c9f104753` — Settings counted and exported a chore hidden by its archived animal.**
   `6 open dated tasks available` and the export included `Clover health check [Rabbit]`; the
   count and export now leave out open chores linked to archived animals.
6. **Fixed `f149179a0` — the Add Chore form kept the last linked animal and due date.** After one
   linked chore, the next herd-wide chore silently linked to that animal. Both the Tasks screen and
   the species hub now reset the linked animal and due date on a successful save.
7. **Open, low — `Do Tasks` on Home opens the hub, not the Tasks screen.** A keeper who presses
   `Do Tasks` lands on the species hub and must find `Open Chores` or `Rabbit Master Task List`
   before reaching `/tasks/`.

### What this walk did not check

- A real calendar app receiving the `.ics`, a real Google Calendar connection, or a real browser or
  phone notification firing. The promise was judged from what the app said and did in the browser.
- A screen reader's spoken output, a real Android phone, or another browser.
- Any hidden module switch; none was changed.
- Whether floating local time should become UTC or carry a `TZID`: the observed file keeps the
  keeper's selected local wall-clock time, which is what the screen promises.

### Screenshots

- [Hub with tasks block](../state/walk-tasks-390-hub-tasks.png)
- [Tasks screen at 390](../state/walk-tasks-390-tasks-screen.png)
- [Sticky linked animal before the fix](../state/walk-tasks-390-sticky-linked-animal.png)
- [Home agenda open](../state/walk-tasks-390-home-agenda-open.png)
- [Home final at 390](../state/walk-tasks-390-home-final.png)
- [Calendar and alarm settings at 390](../state/walk-tasks-390-settings-calendar.png)
- [Tasks screen at 1280](../state/walk-tasks-1280-tasks.png)
- [Calendar and alarm settings at 1280](../state/walk-tasks-1280-settings-calendar.png)
- [Fixed link reset at 390](../state/fix-sticky-linked-animal-390.png)
- [Fixed Home alert count at 390](../state/fix-home-due-alert-more-390.png)
- [Fixed Settings count at 390](../state/fix-settings-archived-task-count-390.png)

## PART 2 — FOR AI / DEVELOPERS

Method: cloud browser Playwright against the local dev server on port 3004 at 390 × 844 and
1280 × 900, with a fresh workspace named `Tasks Walk` (`Rabbit`; animals `Briar` `TW-001` and
`Clover` `TW-002`). The branch started at `020c15f5e` and was worked as
`freebuff/7560ee77ba121fb2e8626569`. The local date at the walk was 2026-12-15 in the browser
(UTC 2026-12-15).

| Step | Result | What I did and what the app said |
| --- | --- | --- |
| Door | Pass | `Dashboard` → pulse strip `Open Chores` → `/tasks/`, heading `Tasks — Rabbit`; hub block `Rabbit Master Task List` → `Add Chore`; Home `Do Tasks` opens the hub instead |
| Add / reload | Fixed `f149179a0` | One-animal and herd-wide dated chores survived reload and appeared in the Home agenda; the Add form retained the previous linked animal and due date until fixed |
| No date | Pass, wording differs | `No due date` on Tasks and hub; stays off the Home agenda and dated `.ics` export |
| Past due | Pass on hub/Home, wording gap on Tasks | Hub `Overdue: Dec 10, 2026`; Home `2026-12-10 (Overdue)`; Tasks only a red date with no `Overdue` word |
| Completed | Pass, wording gap | `Done (1)` filter, line-through row; Tasks action `Reopen Groom Briar`; hub action `Mark Groom Briar open`; no `Completed` word |
| Sold / archived / deleted | Finding 2 | Profile `TW-002 · Rabbit · Sold · Archived (Pedigree Retained)` and `Archive Clover to OPFS`; task hidden silently, hub `Open (7)` → `Open (6)`; delete list `Breeding records: 0`, `Active pedigrees: 0`, `Archived pedigrees: 0`; toast `Clover is gone for good. With it: none. Kits keep a marker. Backups: Hub → System Backup.`; task stays hidden; herd `2 (1 active)` |
| Reminder | Finding 1 | Settings `Calendar Integration & Task Alarms` / `OUTGOING` / `09:30 · 1 alarm`; `Outgoing only: sends task reminders to Google Calendar, desktop apps, or offline .ICS files. Nothing in this section reads a calendar back in.`; `Automatically send newly added tasks to calendar`; `Scheduled local time on due date`; `Include alarm notifications`; `2 days before`; download `renew-hay-order-2027-03-15.ics`; toast `Downloaded 1 calendar event (.ICS) with alarm.`; no permission request, no notification, no import/connect instruction |
| `.ics` time | Pass | `DTSTAMP:20261215T050020Z` UTC creation stamp; `DTSTART:20270315T093000`, `DTEND:20270315T100000` floating local time with no `Z` or `TZID`; `TRIGGER:-P2D`; summary `Renew hay order [Rabbit]` |
| Bulk export | Fixed `c9f104753` | Was `6 open dated tasks available` / `Export 6 Open Tasks (.ICS)` with hidden `Clover health check [Rabbit]`; now `5 open dated tasks available` / `Export 5 Open Tasks (.ICS)` |
| Home alert | Fixed `9b8dc7b79` | Was `3 Due / Overdue Tasks` over `Order feed · Clean water bottles`; now `Order feed · Clean water bottles +1 more` |

### Fixed findings and their proof

1. **Sticky linked animal and due date — commit `f149179a0`.**
   - **Failing-first tests:** `starts the next chore with no linked animal and today as its due date`
     in `src/components/__tests__/tasksScreen.render.test.tsx` and
     `src/components/__tests__/speciesDashboardHub.render.test.tsx`. Both failed first with the
     linked select still holding `seed-rabbit-pgs` instead of `''`.
   - **Fix:** `submitTask` in `src/components/TasksScreen.tsx` and
     `src/components/SpeciesDashboardScreen.tsx` now clears `taskAnimalId` and resets `taskDueIso`
     to `todayDateIso()` after a successful save.
   - **Browser check:** at 390 and 1280, after saving a chore linked to Briar with due date
     `2099-01-02`, the reopened form showed `Linked animal` = `No linked animal` and due date
     `2026-12-15`.
   - **Proof:** the four touched suites, `npx tsc --noEmit`, `npm run build`,
     `npm run verify:chunks` and `npm run verify:gates` all passed on the fixed tree.

2. **Settings count/export included archived-animal chores — commit `c9f104753`.**
   - **Failing-first test:** `counts and exports only open dated tasks whose linked animal is not
     archived` in `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx`. It failed
     first because the screen expected `1 open dated task available` but counted 2.
   - **Fix:** `src/components/settings-sync/useSettingsSyncBindings.tsx` filters
     `selectOpenTasks(..., { requireRealDueDate: true })` to drop tasks whose `linkedAnimalId` is in
     the set of archived animal ids, matching `selectSpeciesTasks`.
   - **Browser check:** with sold/archived Clover and hidden `Clover health check`, Settings showed
     `5 open dated tasks available` / `Export 5 Open Tasks (.ICS)` at 390 and 1280.
   - **Proof:** the touched suite, `npx tsc --noEmit`, `npm run build`, `npm run verify:chunks` and
     `npm run verify:gates` all passed on the fixed tree.

3. **Home due alert omitted `+N more` — commit `9b8dc7b79`.**
   - **Failing-first test:** `says how many due chores the card alert leaves out` in
     `src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx`. It failed first because no
     `+1 more` text existed.
   - **Fix:** `src/components/HomeSpeciesScreen.tsx` appends
     `` ` +${dueTasks.length - 2} more` `` when `dueTasks.length > 2`, following the other card
     alerts.
   - **Browser check:** both widths showed `3 Due / Overdue Tasks` over
     `Order feed · Clean water bottles +1 more`.
   - **Proof:** the touched suite, `npx tsc --noEmit`, `npm run build`, `npm run verify:chunks` and
     `npm run verify:gates` all passed on the fixed tree.

The combined proof run on the fixed tree (`9b8dc7b79`) passed the four touched suites (77 tests),
`npx tsc --noEmit`, `npm run build`, `npm run verify:chunks` (109 chunks, 628 static edges, no
cycles, every budget held) and `npm run verify:gates`.

### Code paths behind the open findings

- **Reminder promise.** `src/components/settings-sync/CalendarSection.tsx` renders
  `Outgoing only: sends task reminders to Google Calendar, desktop apps, or offline .ICS files.`,
  `Automatically send newly added tasks to calendar`, `Scheduled local time on due date`,
  `Include alarm notifications` and `formatCalendarAlarmSummary`. `saveTaskAction` in
  `src/hooks/workspaceStore/useBreedingAndTasks.ts` only queues Google Calendar when that mode is
  online and `ics-calendar` is enabled; otherwise it downloads `.ics` and returns
  `Exported to calendar (.ICS).` / `Offline — downloaded .ICS fallback.` The reminder pieces
  `src/features/reminders/*`, `src/app/ports/reminders.tsx` and
  `src/storage/reminderScheduler.ts` have no production screen import. The `.ics` is
  `src/domain/calendarExport.ts`: `formatLocalFloatingDateTime` emits `YYYYMMDDTHHmm00` without a
  zone, and `formatUtcStamp` emits the UTC `DTSTAMP`.
- **Archived-linked chore hiding.** `selectSpeciesTasks` in
  `src/hooks/workspaceStore/speciesSelectors.ts` filters out incomplete tasks linked to archived
  animals. `describeDeletedAnimals` in `src/hooks/workspaceStore/useAnimalsCrud.ts` counts pairings,
  photos, ledger entries and care logs, not tasks. `DeleteAnimalDialog.tsx` lists only breeding and
  pedigree rows and other usage.
- **Tasks status wording.** `TasksScreen.tsx` applies `dueTone` classes and `line-through` without
  status words; `TaskRowChrome.tsx` uses `Overdue: ` and `Due ` and `Mark … open`.

### C5 and landing checks

C5 is closed in `docs/plans/workorder-agent-struggle-ledger.yaml`: the guard is
`scripts/verify-landing-tree.ts` from commit `89d401322`, listed in `scripts/gates.json` so the
Merge Train runs it through `npm run verify:gates` (`scripts/merge-train.ts:219`), and `npm run land`
runs the same script before queueing. Live proof on 2026-12-15: `npm run verify:gates` failed
`verify:landing-tree` and named `docs/agent/state/walk-far-ahead-download.ics` in the working tree;
after deleting the downloaded file the gate passed, and a clean tree passed
`npx tsx scripts/verify-landing-tree.ts`. The stale `scripts/land.mjs` path in the row was corrected
to `scripts/land.ts`.

`main` was red when checked on 2026-12-15 (`6b74200a3`): CI failed
`src/app/__tests__/adminWorkflowsCatalog.test.ts` and the `src/app/**` function-coverage floor
(86.82% against 87%). The fixes are therefore separate commits on the clean workspace branch
`f149179a0`, `c9f104753` and `9b8dc7b79`; check the wire for the landing state and merge ids.
