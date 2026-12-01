/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-182, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_182: ImprovementProse = {
  summary: 'Adds `speciesDashboardHub.render.test.tsx` against the predefined sample barn with only the tasks, breeding and settings that matter swapped in. The stored block order drives the card order and the up/down/top arrows fire `onMoveHubBlock`; dragging one card onto another hands `onReorderHubBlocks` the reordered id list; the chore block switches to the lazily imported Gantt (stubbed at its own boundary) and back to the checklist, hiding the open/done filter while the scheduler is shown. The chore rows are then walked through complete/open toggling, the open/done filter, calendar export, app-link copy and delete; a new chore is saved through the inline form with its category and priority; a calendar highlight flips the filter and offers its dismiss control. The breeding shortcuts fire `onCompleteBreedingTask` for `palpated_positive` and `missed`, and the inline birth tray posts the live/stillborn counts with the post-birth shift flag before closing. SpeciesDashboardScreen goes 29.2% → 40.0%; components rise to 40.3/32.1/27.5/41.7, so component floors move to 39/31/26/41. Totals 64.71/54.25/51.06/66.35 stay inside the global floors.',
  userIntent: 'The species hub is the screen a breeder opens every morning, and the parts that were never executed are the parts they touch first: reordering the module cards, switching the chore list to the scheduler, and marking a palpation or a birth straight from the chore row. A regression in any of those silently removes a checkoff the whole task cascade depends on.',
  restorePlaybook: [
    'The Gantt child is mocked at `../BarnSchedulerGantt`: the boundary under test is the lazy/Suspense wrapper handing it the hub task list, and the scheduler has its own suites.',
    'jsdom has no layout engine, so `Element.prototype.scrollIntoView` is stubbed once for the calendar-highlight test instead of wrapping it in a cast.',
    'The feed block heading is `Feed Inventory & Lot Ledger (n)` while its reorder group says `Feed & Lot Ledger` — address the section by the heading and the arrows by the group label.',
    'Two `Add Testing Data` buttons exist on an empty hub (the ready card and the settings section); take the first rather than assuming a unique name.',
  ],
};
