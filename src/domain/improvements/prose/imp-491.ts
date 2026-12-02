/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-491, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_491: ImprovementProse = {
  summary:
    'The chore row was the last block in the task list that still spelled out its own chrome inline: the completion toggle, the title and its metadata line (category, due date, priority, animal link), the "Opened from calendar (dismiss)" note, and the calendar/copy/delete button cluster. Those are now `src/components/speciesDashboard/TaskRowChrome.tsx` — `TaskRowHeader` and `TaskRowActions` — moved verbatim and called with the same handlers, taking `SpeciesDashboardScreen` from 3,908 to 3,823 lines. The checkoff block the row already had is passed to the header as children, so the render order is the checkbox column, title, metadata, checkoff, then the action buttons, exactly as before; the screen keeps every derived flag (`displayTitle`, `isOverdue`, `isHighlighted`, `isRowBusy`) and every handler, including the highlight dismissal and the close-an-open-tray-before-delete step, so state ownership is untouched. Equivalence was rendered, not asserted: the hub rendered at the merge base and on this tree with the sample workspace and a five-task fixture produced identical HTML on every path — rows closed (113,018 bytes, SHA-256 `4bdba051…`), after completing a chore, opening its animal, exporting it to calendar, copying its app link and deleting another (same hash), the highlighted row with its dismiss note (101,580 bytes, `9cbcf173…`) and the empty-species hub (10,041 bytes, `2adaaf1a…`) — with the same handler arguments, no calendar button on a chore with no due date, and the birth tray closing when its chore is deleted. The hub suite exercises all of those through the DOM and passes unchanged.',
  userIntent:
    'This is the unit the handoff\'s `next_action` named: the row header with its highlight note and the calendar/copy/delete actions. With the checkoff tray already extracted, a breeder-facing tweak to the due-date line or the delete button no longer means reading a 150-line row, and the screen\'s task list is now a loop over composed pieces rather than a wall of markup.',
  restorePlaybook: [
    'Keep the derived flags in `SpeciesDashboardScreen` and pass them down: `TaskRowHeader` is presentational, and recomputing `displayTitle` or `isOverdue` inside it would duplicate the `formatSystemTaskTitle` call the row depends on.',
    'The delete handler stays in the screen and closes an open birth tray before deleting; moving it into `TaskRowActions` would give the child ownership of `activeBirthCheckoffTaskId`.',
    'Keep the calendar button conditional on `onExport` being defined (the screen only defines it when the task has a due date and an exporter exists), so a chore with no due date renders no button, as before.',
    'Keep the checkoff block as the header\'s child rather than a prop of its own fields, so the render order (toggle, title, metadata, checkoff, actions) stays the one the base tree produced.',
    'Re-run the render comparison after a move: closed rows, the action handlers, the highlighted row and the empty-species hub must hash identically against a merge-base worktree, and the hub suite must pass untouched.',
    'What remains of this row is the CRM reminder cards and the breeding panels; each needs its state moved with it, so they are separate slices with their own entries.',
  ],
};
