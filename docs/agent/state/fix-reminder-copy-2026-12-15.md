SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Tasks and reminders: say when the alarm rings

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

The 2026-12-15 Tasks and reminders keeper walk (finding 1,
[`KEEPER_WALK_TASKS_AND_REMINDERS_2026-12-15.md`](../findings/KEEPER_WALK_TASKS_AND_REMINDERS_2026-12-15.md))
found that Settings offered `Include alarm notifications` and the save toast promised a downloaded
`.ICS` file `with alarm`, while the app asks for no browser notification permission and shows no
in-app reminder. Nothing said the keeper must import the file or connect Google Calendar for the
alarm to ring.

The copy now says so in short words, in at most two sentences:

- Settings → `Calendar Integration & Task Alarms` header:
  `Outgoing only: the app makes a calendar event with an alarm. The alarm rings only once you import the file or connect Google Calendar.`
- Alarm tick label: `Calendar event with an alarm`
- Save toast in `offline_ics` mode:
  `Chore saved. Exported to calendar (.ICS) with an alarm. The alarm rings only once you import the file or connect Google Calendar.`
- `.ICS` export toast with an alarm on:
  `Downloaded 1 calendar event (.ICS) with an alarm. The alarm rings only once you import the file or connect Google Calendar.`

With the alarm tick off, the toasts stay short and make no alarm promise:
`Chore saved. Exported to calendar (.ICS).` and `Downloaded 1 calendar event (.ICS).`

Seen on 2026-12-15 at 390 × 844 and 1280 × 900:

![Settings calendar summary at 390](fix-reminder-copy-390-settings.png)

![Settings calendar summary at 1280](fix-reminder-copy-1280-settings.png)

![Alarm tick label at 390](fix-reminder-copy-390-alarm.png)

![Alarm tick label at 1280](fix-reminder-copy-1280-alarm.png)

![Chore save toast at 390](fix-reminder-copy-390-toast.png)

![Chore save toast at 1280](fix-reminder-copy-1280-toast.png)

The register row `copy-reminder-firing-promise` is removed because the queue is open-only and this
row is finished.

## PART 2 — FOR AI / DEVELOPERS

**Commits:** `49cfc5c44` (copy and tests) and `0f1cd84c0` (shared alarm note to stay inside the
keeper entry-chunk budget).

**Failing first.** The four touched test files failed on the unfixed tree: 9 failed, 89 passed.

- `src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx` — six status-message assertions
  expected the old `with alarm.` wording.
- `src/hooks/__tests__/breedingAndTasks.test.ts` — the saved-chore toast expected
  `Exported to calendar (.ICS).`
- `src/hooks/__tests__/careAndBreedingWritesResiduals.test.ts` — the saved-chore toast expected
  `Exported to calendar (.ICS).`
- `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx` — the new test expected the
  Settings summary, the `Calendar event with an alarm` checkbox label and no
  `Include alarm notifications`.

**What changed.**

- `src/components/settings-sync/CalendarSection.tsx` — the header summary and the alarm checkbox
  label.
- `src/hooks/workspaceStore/useBreedingAndTasks.ts` — the save-chore suffix and the `.ICS` export
  toast. The shared sentence `The alarm rings only once you import the file or connect Google
  Calendar.` is one module constant so the three statements cannot drift, and the entry chunk
  stays at the 372 KiB ceiling (380,928 B exactly).
- `src/domain/humanAttentionRegister.ts` — removed the finished `copy-reminder-firing-promise` row.
- The four test files above.

No notification engine, service worker push path, prompt, boot file, scorecard, deploy file, module
status or keep-off list was changed.

**Proof on the fixed tree.**

- Focused suites: 4 files, 98 tests passed.
- `npx tsc --noEmit`: exit 0.
- `npm run build`: exit 0.
- `npm run verify:chunks`: PASS — 108 chunks, 620 static edges, 0 cycles, largest code chunk
  380,928 B = 372 KiB, every budget held.
- `npm run verify:gates`: PASS.
- `npm run audit:docs -- --check`: 0 findings.

**Browser look.** Dev build on port 3005 at 390 × 844 and 1280 × 900, console open. Settings
showed the new summary and tick label; saving the chore `Renew hay order` due 2027-03-15 showed
`Chore saved. Exported to calendar (.ICS) with an alarm. The alarm rings only once you import the
file or connect Google Calendar.`

**What this does not prove.** No real calendar app import, no Google Calendar connection, no real
notification, no phone or screen reader. The copy is the whole change.

**Next exact step:** land through the merge train when the `main` tip CI is green.
