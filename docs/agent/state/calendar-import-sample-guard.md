SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Dev — State: the sample calendar says why it cannot match

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Kim and Bo walked the calendar import on the dev preview tonight. A fresh workspace loaded the
built-in sample and showed **4 entries in Sample calendar · 0 matched** with a disabled-looking
**Create 0 pairings**, and nothing said why.

The cause was in the domain code: with no species code assigned, `buildCalendarImportSample` fell back
to the code `SAM`, so every `SAM - bred …` title matched nothing.

### Chat and plan

- Chat: the Freebuff run on branch `freebuff/e065fdebf58240fab89fdedc` (label
  `freebuff-calendar-sample-guard`).
- Plan: this one job. No `workorder-*` plan file is claimed; this page is its record.

### What is done

- The sample is never built in a state where it cannot match. With no species code, or with no animal
  in the coded species, it builds **no** calendar. The dialog opens and says what to do first, in the
  app's own words: assign a species code on the species page beside the species name, or add an animal
  in Herd.
- The review dialog now says its scope: only pairing titles — like `RAB - bred Buck x Dam`,
  `Bred - Dam x Sire`, `Due - Dam x Sire` or `T033 - Due (Jake)` — become breeding records. Other
  dated titles, such as chores and vet visits, stay unread and are not imported as tasks.
- Settings: the **Calendar Integration & Task Alarms** card carries a **Two-way** badge and a line
  that says the app can read events from Google Calendar and send calendar events with alarms out.
  The import controls sit under their own heading, **Calendar import — incoming**, with one line on
  how to get a file out of Google Calendar.
- The matching rules, the no-species-code mode and the chore linking are unchanged.

### What is in flight

- Nothing.

### What waits on whom

- Nothing waits on another chat. The test fix in
  `src/domain/__tests__/agentWirePlainTextProof.test.ts` belongs to another chat and was not touched,
  and a wire entry was added by script, not hand-edited.

### Files touched

- `src/domain/calendarImportSample.ts` — the two refused states, `blocked`, and the one guidance
  sentence.
- `src/domain/__tests__/calendarImportSample.test.ts` — the no-code and empty-herd cases.
- `src/components/settings-sync/useSettingsSyncBindings.tsx` — the sample button opens the dialog with
  the reason instead of a calendar that cannot match.
- `src/components/settings-sync/CalendarSection.tsx` — the Two-way label and the import heading.
- `src/components/CalendarImportModal.tsx` — the scope sentence and the `notice` line.
- `src/components/__tests__/componentsBindingBacklogResiduals.test.tsx` — the sample arms.
- `KNOWLEDGE_BASE.md` — regenerated dependency count.
- `docs/agent/team/wire/chats.md` — wire entry added by script.
- `docs/agent/team/wire/INDEX.md` — rebuilt wire index.
- `docs/README.md`, this page.

### Next exact step

- Landed at `db5682f82` (2026-12-14T23:44:41Z, parents `7d5b3fb19` + `f754bd421`). The job branch
  `freebuff/e065fdebf58240fab89fdedc` is gone from origin.

### What a keeper sees

Settings → **Calendar Integration & Task Alarms** now says **Two-way** and that the app can read
events from Google Calendar and send calendar events with alarms out. Below it, **Calendar import —
incoming** holds the matching controls and **Load the sample calendar**. On a fresh workspace,
pressing that opens the review with one plain sentence: assign a species code on the species page,
beside the name. No calendar is built, so no "0 matched" dead end.

## PART 2 — FOR AI / DEVELOPERS

**Chat and plan:** the Freebuff chat on branch `freebuff/e065fdebf58240fab89fdedc`; one job, no claimed
plan file.

**Done:**

1. `CalendarImportSample` gains `blocked?: 'no-species-code' | 'no-animals'`; `ics` and `entryCount`
   are empty and zero when it is set. No placeholder name is used in a built sample; the old `SAM`
   fallback is gone.
2. `calendarImportSampleGuidance` is the only place the two keeper sentences live, so the dialog and
   the Settings panel cannot drift.
3. `startSampleCalendarImport` opens the dialog with `calendarImportNotice` instead of sample text when
   the sample is blocked; `openCalendarImport` and `reviewGoogleCalendarEvents` clear the notice.
4. `CalendarImportModal` takes `notice?: string` and renders it as a status line above the file picker.
5. Matching, the no-code setting (`titlesHaveNoSpeciesCode`) and `planCalendarImportTasks` are
   untouched.

**In flight:** nothing.

**Waits on whom:** nothing. `release.yml`, `deploy-pages.yml`, the live repo and the matching rules
were not touched. A wire entry and its rebuilt index were added by script, not hand-edited.

**Next exact step:** landed at `db5682f82`; the job branch `freebuff/e065fdebf58240fab89fdedc` is
gone from origin.
