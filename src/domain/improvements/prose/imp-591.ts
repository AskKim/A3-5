/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-591, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_591: ImprovementProse = {
  summary:
    "Measured on the 97f6de05 tree while driving the exporter surface. `buildIcsCalendarForTasks` in `src/domain/calendarExport.ts` selected tasks with a shape check (`YYYY-MM-DD`) and then wrote the date straight into `DTSTART`/`DTEND`, so a task carrying `2026-13-01` exported `DTSTART:20261301T080000` / `DTEND:20261301T083000` and one carrying `2026-02-30` exported `DTSTART:20260230T080000` — values no iCalendar reader can parse, so the event is dropped on import while the export reports success. `buildGoogleCalendarEventPayload` and `buildExternalCalendarWebUrls` carried the same shape-only check in front of the same kind of value. One predicate, `isRealIsoCalendarDate`, now stands in for all three: it keeps the shape, rejects a month outside 1-12 and a day below 1, and confirms the date survives a UTC round-trip, so `2024-02-29` and `2028-02-29` pass while `2026-02-29` and `2026-02-30` do not. Regression: `src/domain/__tests__/calendarImpossibleDueDate.test.ts` (6 tests; against the unfixed file 4 failed with `expected { …(3) } to be null` three times and `expected 'BEGIN:VCALENDAR…' not to contain '20261301'`), green after, with the adjacent behaviour pinned in the same file: leap days, the non-leap 28th, the year boundaries and a mixed list that keeps the real event, plus a still-refused `2026-1-5`. The pre-existing `src/domain/__tests__/calendarExport.test.ts` still passes, so the timed/all-day split, `VALARM` offsets, escaping and folding are unchanged.",
  userIntent:
    'The export says it wrote the chores, the file opens, and the phone calendar simply shows no event for one of them — no error anywhere, so the only way to notice is to remember a chore that never appeared.',
  restorePlaybook: [
    "Reproduce: `buildIcsCalendarForTasks([task({ dueDateIso: '2026-13-01' })])` returned an ICS containing `DTSTART:20261301T080000` before the change and `null` after it; the same with `2026-02-30` and through `buildGoogleCalendarEventPayload` / `buildExternalCalendarWebUrls`.",
    'The rule belongs where the value is emitted, not in the date arithmetic: keep `isRealIsoCalendarDate` as the one gate in front of `buildIcsCalendarForTasks`, `buildGoogleCalendarEventPayload` and `buildExternalCalendarWebUrls`.',
    'The near-miss set is the guard against over-reach: 2024-02-29, 2028-02-29, 2026-02-28, 2026-12-31 and 2026-01-01 must still export, and a list mixing one impossible date with one real date must keep the real event and its `DTSTART`.',
    'The agenda builders (`buildMultiSpeciesAgenda`) still use the shape-only check on purpose: they sort and label rows rather than emit a calendar value, so an impossible date there is a display question, recorded as a lead rather than changed with this fix.',
  ],
};
