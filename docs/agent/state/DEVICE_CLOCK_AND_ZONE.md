SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The phone's date and time zone

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**Update 2026-12-15 — “Check for update” stale-skew request:** request dated 2026-12-15, branch
`fix/update-check-stale-2026-12-15`, code commit `848378b93`. The persisted clock-skew reading is
no longer saved or trusted across a reload; the Admin build stamp measures a fresh server `Date`
header on load, manual check and foreground return (one check per 10 seconds, no polling), and a
measured skew of 5 minutes or more shows “This device's clock is off, so this check cannot confirm
the app is current.” instead of “up to date”. The build stamp compares commit and entry, not the
clock, so skew did not make an old build read current on this tree. Full record:
[`update-check-stale-2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/update-check-stale-2026-12-15.md).

**Update 2026-12-15 — `CLOCK-WORD-DEVICE-1` wording:** branch
`fix/device-words-and-memo-2026-12-15`, code commit `451587a24`. The clock banner now says
`This device's clock is about 26 minutes off` and `Set this device's date and time to automatic so
due-date alerts ring on time.` The Admin build stamp says `This device's clock is off, so this
check cannot confirm the app is current.` Full record:
[`device-words-and-memo-2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/device-words-and-memo-2026-12-15.md).

A keeper's phone can be set to another time zone, or to the wrong date. This page lists every date in
the app that moves when that happens, and every date that stays put.

Where the app writes its own date, it uses the phone's own calendar day, not UTC. So a weigh-in
entered late on a December evening on the west coast is saved for that day, not the next one. Kim's
short rule for a keeper: **the app saves the day your phone shows.**

What moves when the phone's time zone or date changes:

- **The date a new record starts with.** A weigh-in, a breeding, a litter, a task, a ledger entry, a
  feed record, a show entry: each opens on your phone's today. Change the phone's date, and the next
  record opens on the wrong day.

- **Every date calculated from that one.** A breeding's due date is the bred date plus the species'
  gestation days, so it moves only because the bred date moved. It never drifts on its own.

- **The time stamp on a record.** Each animal, breeding, weight and note carries the time it was
  created and last changed. Those follow the phone's clock, not its zone: a phone set a day fast
  writes a stamp a day ahead, and a phone a day slow writes one behind.

- **A date and time shown on a screen.** Where the app shows a full date and time, it shows it in
  your phone's zone, so the same moment can read as two different days on two phones.

What stays put:

- **A date already saved.** A saved day such as a birth date or a weigh-in date is stored as a plain
  day and shown as that same day in every time zone. It does not slide to the day before.

- **A date you typed.** If you type the day yourself, the app keeps exactly that day.

- **The order of your breedings and weights** by their saved dates.

The one way to be sure a date is right: check the date field before you save, and fix your phone's
date and zone first if the app's "today" looks wrong.

## PART 2 — FOR AI / DEVELOPERS

Measured 2026-12-14 with a throwaway script over the real exported helpers in
`src/domain/models/helpers.ts`, run under `TZ=UTC`, `TZ=America/Los_Angeles` and
`TZ=Pacific/Auckland`, with `Date.now` pinned to two instants. The script was removed after the run;
the numbers below are what it printed.

### What moved, and with what

| Value | Changes with the zone? | Changes with the clock? | Evidence |
| --- | --- | --- | --- |
| `todayDateIso()` — the default day on a new weigh-in, breeding, litter, task, ledger entry, feed record and show entry | Yes: it reads the local calendar day | Yes | At `2026-12-14T02:00Z`: `2026-12-14` in UTC, `2026-12-13` in Los Angeles. At `2026-12-14T23:30Z`: `2026-12-14` in UTC, `2026-12-15` in Auckland |
| A date derived from it, e.g. a breeding's due date (`addDaysIso`) | Only because its base day moved | Only through its base day | `2026-12-13` + 31 = `2027-01-13` in Los Angeles; `2026-12-14` + 31 = `2027-01-14` in UTC |
| `nowIsoUtc()` — `createdAt`, `updatedAt`, backup export time, sync operation time, diagnostics | No: identical in every zone | Yes, plus any recorded server skew | `2026-12-14T02:00:00.000Z` printed in all three zones |
| A full instant shown on a screen (`formatIsoDateForDisplay` on a timestamp) | Yes: rendered in the device zone | No | The instant `2026-12-14T02:00Z` read `12/13/2026` in Los Angeles and `12/14/2026` in UTC |
| A saved plain day shown on a screen (`formatIsoDateForDisplay`, `formatReadableDate` on `YYYY-MM-DD`) | No: pinned to UTC | No | `2026-12-14` read `12/14/2026` and `Dec 14, 2026` in all three zones |

### Why a plain day is pinned

`parseIsoUtcMs` accepts only a strict `YYYY-MM-DD`, and both display functions then format it with
`timeZone: 'UTC'`. A calendar date is not an instant, so rendering it in the device zone would slide
it a day west of UTC — the defect the pinning exists to stop. A full timestamp still goes through the
device zone, because it is an instant. This rule is pinned by the checks
`it('parses a strict calendar date and rejects one that does not exist')` and
`it('formats a calendar date for reading and keeps an impossible date as written')` in
`src/domain/__tests__/modelsHelpers.test.ts`, and by
`it('still treats a full ISO timestamp as an instant in the supplied zone')` in
`src/domain/__tests__/modelsDateParsing.test.ts`.

### The clock is corrected only when a server date is known

`nowEpochMs()` adds `coreClockSkewMs` to `Date.now()`. That skew is recorded by
`setCoreClockSkewMs` from `src/storage/storageProtection.ts`, which reads it off an HTTP `Date`
header (the release manifest checks, the Admin build-stamp check, a connectivity probe, cloud sync
and Google Calendar responses), and it is re-applied inside the archive and import worker. A
reload starts with no trusted skew; the next server `Date` header measures it fresh. So:

- a phone with a wrong clock and no successful network response writes wrong stamps, and every
  recorded skew of 0 makes no difference;

- a phone that has seen a server date writes stamps corrected by that difference, and a reload
  does not carry an old saved skew forward;

- a measured skew of 5 minutes or more makes the Admin update check say
  “This device's clock is off, so this check cannot confirm the app is current.” instead of
  “up to date”; a newer deployed build still shows “A new version is ready. Reload to update.”;

- the zone is never part of a stamp: stamps are UTC, always.

### Where the default day comes from, per screen

Each of these reads `todayDateIso()` for its starting date, so each moves with the phone's day:
`HerdScreen.tsx` (`logDateIso`, the weigh-in and care log), `breeding/useBreedingBindings.tsx`
(`bredDateIso`),
`TasksScreen.tsx`, `BenchScreen.tsx`, the ledger and feed drafts in `economics/` and `feed-ledger/`,
`JournalScreen.tsx`, `WoolHarvestPanel.tsx`, `JudgeNotebookScreen.tsx` and the client register. A
screen that shows `today` as a prop (`routes/calendar.tsx`, `routes/shows.tsx`, `routes/e-legs.tsx`)
passes the same value down.

### What this page does not prove

- The measurement ran the real helpers in Node with three `TZ` values. A real phone whose owner
  changes the zone in Settings was not exercised, and neither was a browser that changes the zone
  while the app is open.

- It does not measure what a keeper sees on a screen. It measures the values the screens read.

- A date typed into an `<input type="date">` is the phone's own picker; this page says nothing about
  how a particular browser renders it.

- The 2026-12-15 skew update did change one behaviour: the persisted skew is gone and the Admin
  build stamp re-measures and guards “up to date”; see the update line at the top and
  [`update-check-stale-2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/update-check-stale-2026-12-15.md). The zone table
  above is otherwise still the measurement from 2026-12-14.
