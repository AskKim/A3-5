SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Dev — State: a keeper's calendar carried all the way in

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

This is the state page for bringing Kim's own calendar breedings into the herd, including the entries
whose animals are not in the herd yet. That last case is the stranded one: before this work it stayed
unmatched, so the breeding never landed.

### Chat and plan

- Chat: the Freebuff run on branch `freebuff/86ad8e65ac22c6af0ed2b3dc`.
- Plan: this one job. No `workorder-*` plan file is claimed; this page is its record.

### What is done

- The calendar review offers each row three answers: use a herd animal, create the animal the title
  names, or skip.
- A confirmed row writes the animal (when the title names one) and then the breeding record, with the
  entry's date, the sire, the dam and the status the title implies.
- A skipped row is named in the closing count.

### What is in flight

- Nothing. The check, its result and the code are the whole change.

### What waits on whom

- Nothing waits on another chat. Kim's Evans files stay out of this release.

### Files touched

- `src/domain/calendarImportApply.ts` — the decision rules, new.
- `src/domain/calendarImportMatching.ts` — the status a title implies.
- `src/components/CalendarImportModal.tsx` — the three answers and the closing count.
- `src/components/calendarImportWrite.ts` — create the animal, then save the breeding, new.
- `src/components/ImportExportHubScreen.tsx` — the hub's review now writes.
- `src/components/importExportHubStoreProps.ts` — the hub's store door.
- `src/components/settings-sync/useSettingsSyncBindings.tsx` and its types — one writer for both doors.
- `docs/agent/state/calendar-import-apply.md` — this page.

### Next exact step

- Run the new checks, `tsc --noEmit` and `npm run verify:gates`, then land through the merge train
  with `npm run land`.

### What a keeper sees

Open **Import / Export Hub → Imports → Review a Calendar (.ICS) File**. Pick the file. Every entry is
listed with three choices. Choose **Create the animals the title names** on a row whose animals are
new, leave a matched row on **Use an animal in the herd**, and press **Create 2 pairings**. The
message reads how many breeding records were made and how many entries were skipped, and names each
skipped one. Open the Breeding page's **Breeding Calendar**: each new pairing sits on its own bred
day, with its due day from the species' gestation.

## PART 2 — FOR AI / DEVELOPERS

**Chat and plan:** the Freebuff chat on branch `freebuff/86ad8e65ac22c6af0ed2b3dc`; one job, no claimed
plan file.

**Done:**

1. `resolveCalendarImportPlan` in `src/domain/calendarImportApply.ts` turns rows plus the keeper's
   per-row answer into `pairings` and `skipped`. A row with no species, no date, or a chosen answer
   whose animals do not resolve lands in `skipped` with a plain reason, never vanishes.
2. `buildCalendarImportBreedingWriter` in `src/components/calendarImportWrite.ts` saves the animal the
   title names (name, species, sex from the row's side), then calls the store's
   `logBreedingWithCascade`, which builds the due date from the species profile and cascades chores.
3. `CalendarImportModal` shows the three answers per row, builds the plan, and reports the skipped
   rows in its status line after a write.
4. `ImportExportHubScreen` now receives `saveCalendarAnimal` and `writeCalendarBreeding` and passes
   the writer to the review, so the hub door writes as the Settings door already did.

**In flight:** nothing.

**Waits on whom:** nothing. The Calendar screen, the keep-off list, the Evans and Everbreed
importers, workflows, `release.yml`, `deploy-pages.yml` and the live repo were not touched.

**Files touched:** as listed in PART 1, plus the new checks
`src/domain/__tests__/calendarImportApply.test.ts`,
`src/components/__tests__/calendarImportHubApply.render.test.tsx` and the extended
`src/domain/__tests__/calendarImportMatching.test.ts`.

**Next exact step:** the checks → `tsc --noEmit` → `npm run verify:gates` → `npm run land`.
