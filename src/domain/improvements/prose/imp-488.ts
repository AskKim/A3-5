/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-488, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_488: ImprovementProse = {
  summary:
    'The chore row was the last place the dashboard still spelled out a whole interaction inline: the palpation outcome buttons plus the birth tray (date, live born, stillborn, the shift-post-birth checkbox and the submit/cancel pair) sat between the row title and the delete button. Both are now `src/components/speciesDashboard/TaskCheckoffTray.tsx` — `TaskQuickCheckoff` and `BirthCheckoffTray` — moved verbatim and called with the same handlers, taking `SpeciesDashboardScreen` from 4,008 to 3,897 lines. The tray\'s open task id and its four quick-birth fields still live in the screen: closing and reopening the tray refills them from the linked breeding, so a child owning that state would silently reset a breeder\'s typed litter count on any parent re-render that unmounted it. Equivalence was rendered, not asserted: the hub was rendered at the merge base and on this tree with the sample workspace plus a breeding and five tasks, and the serialised HTML matched byte for byte on every path — row closed (113,818 bytes, SHA-256 `1e2759db…`), tray open (115,683 bytes, `96b81841…`, prefilled date 2026-11-28 / 3 live / 1 stillborn / shift on), after editing, after cancel (back to `1e2759db…`), after a refused submit (tray stays open with the same recorded arguments) and after a recorded submit (back to `1e2759db…`) — with the same `completeBreedingTaskWithOutcome` calls and the same re-prefill on reopen. The hub suite, which drives those buttons and the tray through the DOM, passes unchanged.',
  userIntent:
    'This is the slice the handoff\'s `next_action` pointed at: the task rows with their palpation and birth-checkoff trays. The row markup was the reason a one-line change to the tray meant scrolling through the row\'s title, metadata, highlight note and action buttons. Lifting the two self-contained affordances helps without touching state ownership, which is the part that can change behaviour; the remaining panels (the row\'s header and destructive actions, the CRM reminder cards, the breeding panels) still need their state moved with them.',
  restorePlaybook: [
    'Keep the tray\'s open task id and the four quick-birth fields in `SpeciesDashboardScreen`: `BirthCheckoffTray` is presentational, and a child that owned `activeBirthCheckoffTaskId` would lose the prefill if it ever unmounted.',
    'Keep the submit handler in the screen and pass it as `onSubmit`: it owns the clamp (`Math.max(0, Math.round(Number(...) || 0))`), the `res !== false` close and the toggle lock, and moving it into the child would move state ownership with it.',
    'Keep the prop names matching the variables the JSX used (`quickLiveCount`/`setQuickLiveCount`, …) so the markup stays the block that used to be inline.',
    'The guard (`canQuickCheckoff && linkedBreeding`) stays in the screen; the child renders only the button row, so a task with no linked breeding or a `Missed` breeding gets no checkoff and no tray.',
    'Re-run the render comparison after a move: closed, open, edited, cancelled, refused and recorded must hash identically against a merge-base worktree, and the hub suite must pass untouched.',
    'The rest of this row (the row header and its calendar/copy/delete actions, the CRM reminder cards, the breeding panels) is a separate slice with its own entry; do not fold it into this one.',
  ],
};
