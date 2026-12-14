SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Dev — State: reading records back out of the calendar

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

This is the state page for the V3 bar **reading records back out of the calendar**. The bar is the
month grid on the Breeding page. It is not the Calendar screen, which stays hidden and off.

### Chat and plan

- Chat: the Freebuff run on branch `freebuff/cecb8de9cca0b99d4928e38b`.
- Plan: this V3 bar only. No `workorder-*` plan file is claimed; the bar is the whole job, and this
  page is its record.

### What is done

- The bar is proved by a check that starts from a breeding record the app itself writes.
- The check runs the real component the Breeding page hosts, not a copy of its logic.

### What is in flight

- Nothing. The check, its result and this page are the whole change.

### What waits on whom

- Nothing waits on another chat. Kim's own files remain the other V3 bar and are not this page.

### Files touched

- `src/components/__tests__/breedingCalendarPanelFlows.render.test.tsx` — the check.
- `docs/agent/state/calendar-read-back.md` — this page.

### Next exact step

- Run `npx vitest run src/components/__tests__/breedingCalendarPanelFlows.render.test.tsx`, then
  `tsc --noEmit` and `npm run verify:gates`, and land through the merge train with `npm run land`.

### What a keeper sees

In `src/components/BreedingScreen.tsx`, log a pairing in the Breeding page's logger. Then press
**Breeding Calendar** on the same page. A modal opens — `src/components/breeding/BreedingCalendarModal.tsx`
— and it shows the month grid `src/components/calendar/MonthGrid.tsx`, which
`src/components/BreedingCalendarPanel.tsx` fills from the breeding records. The breeding's own day
holds a **Bred** chip and its due date holds a **Due** chip, and the **Due:** count at the top counts
it. If the due date falls in the next month, press the right arrow once to see it. The grid takes the
new pairing at once: no reload is needed.

## PART 2 — FOR AI / DEVELOPERS

**Chat and plan:** the Freebuff chat on branch `freebuff/cecb8de9cca0b99d4928e38b`; the V3 bar
"reading records back out of the calendar" from [`V3_TAG.md`](../V3_TAG.md). No claimed plan file.

**Done:** a describe block `breeding records read back out of the month grid` in
`src/components/__tests__/breedingCalendarPanelFlows.render.test.tsx` (extending the existing panel
check rather than adding a second suite) does three things:

1. Calls `logBreedingAction` — the writer behind **Log … Breeding** — twice: bred `2026-01-31` (a
   month-end day; 31-day Rabbit gestation) and bred `2026-12-20` (a year-end day), and asserts the
   saved `expectedDueDateIso` is exactly `2026-03-03` and `2027-01-20`. The expected strings are
   literals, so a one-day drift fails.
2. Renders the real `BreedingCalendarPanel` (the component the Breeding page's modal hosts, which
   renders the real `MonthGrid`) with those saved records, walks the month with the real
   **Previous month** / **Next month** buttons, and asserts each chip sits in the day cell for the
   exact ISO date (`button[aria-description="YYYY-MM-DD"]`), with no chip one day either side, and
   that the **Due:** pill reads `1` for the due month.
3. Re-renders the open panel with one more saved breeding and asserts the new **Bred** chip is on
   the grid without a remount or reload.

**In flight:** nothing.

**Waits on whom:** nothing. The Evans and Everbreed importers, the work orders, `release.yml`,
`deploy-pages.yml` and the live repo were not touched.

**Files touched:** the test file above and this page.

**Next exact step:** `npx vitest run src/components/__tests__/breedingCalendarPanelFlows.render.test.tsx`
→ `npx tsc --noEmit` → `npm run verify:gates` → `npm run land`.
