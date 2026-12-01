/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-171, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_171: ImprovementProse = {
  summary: 'Extends `schedulerGantt.render.test.tsx` with the pointer and keyboard path: a two-column drag commits `onRescheduleTask` with both dates shifted two days, a same-day drag and a cancelled drag commit nothing, dragging the bar separator resizes the start edge by one day while the due date stays put, arrow keys nudge one day each way, and a chore with an unusable date lands in the unscheduled strip where `Schedule Today` reschedules it to today. Gantt coverage goes 46.8% → 64.5% (branches 70%, functions 61%), so the component statement floor moves to 37.',
  userIntent: 'IMP-169 covered the Gantt grid but left its pointer path untested: dragging a bar, resizing its start edge and arrow-key nudging are the gestures that actually write new chore dates, and a sign error there would move work silently.',
  restorePlaybook: [
    'jsdom reports `clientWidth` as 0, so the component falls back to a 560px track; with the default 21-day window one column is 560/21 ≈ 26.7px and a two-column drag is +2 days.',
    'Fire `pointermove` and `pointerup` on `window` (the effect binds there), and wait for the bar to report `aria-pressed="true"` before moving, or the listener is not attached yet.',
    'Starting a drag from the separator selects the owning bar, not the separator: assert selection on the bar.',
  ],
};
