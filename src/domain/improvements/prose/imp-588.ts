/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-588, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_588: ImprovementProse = {
  summary:
    "`src/domain/models.ts` — `addDaysIso(baseDateIso, daysOffset)` already answered `''` for a base date it could not read, but a non-finite offset went through `Math.round(NaN)` into `Date.UTC(year, month, day + NaN)`, and `new Date(NaN).getUTCFullYear()` is `NaN`, so the function returned the literal string `NaN-NaN-NaN`. That string is truthy, so it passed every `if (!iso)` guard downstream and was stored as a real calendar date: an expected due date on a breeding record, a task's `dueDateIso`, a facility schedule's `nextDueDateIso`. It also fails the shape every other reader expects — `diffCalendarDaysIso` splits it into `NaN` parts and answers `NaN` rather than a day count, so the schedule goes quiet instead of erroring. Executed on the unfixed tree: `addDaysIso('2026-01-15', NaN)` → `'NaN-NaN-NaN'`, `addDaysIso('2026-01-15', Infinity)` → `'NaN-NaN-NaN'`. The guard now returns `''` for any offset that is not finite, which is the same answer a missing base date gets, and the four callers I traced (`resolveCareLogWithdrawalClearDateIso`, `shiftTaskDatesByDays`, `resizeTaskStartDateByDays`, `evaluateCageMaintenanceStatus`) already treat `''` as 'no date'. Regression: `src/domain/__tests__/addDaysIsoNonFiniteOffset.test.ts` (5 tests; 4 failed before the guard, the first with `AssertionError: expected 'NaN-NaN-NaN' to be ''`).",
  userIntent:
    'A due date that reads `NaN-NaN-NaN` is not a crash the person can act on — it is a blank in a schedule they are supposed to trust, arriving from a number they never saw.',
  restorePlaybook: [
    'Reproduce: `addDaysIso(\'2026-01-15\', NaN)` answers `\'NaN-NaN-NaN\'` before the change and `\'\'` after it; the same for `±Infinity`.',
    'Keep the two reasons for `\'\'` together: an unreadable base date and a non-finite offset both mean "there is no date here", and both are what the call sites already handle.',
    'Do not clamp a non-finite offset to zero days. Zero is a real answer that would silently schedule the record for its anchor date; an absent date is the honest one.',
    'The fourth test is the contract worth keeping: whatever a caller passes, the answer is either `\'\'` or a `YYYY-MM-DD` string — never a shape that merely looks like a date.',
  ],
};
