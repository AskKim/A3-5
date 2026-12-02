/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-553, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders the same words without them riding in the
 * data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_553: ImprovementProse = {
  summary:
    'The pedigree tree and the print preview each converted a focal point into viewport coordinates, projected it onto the unscaled content and placed the scaled content under it — the same arithmetic, written out once in `applyZoomCentered` and once inside each pinch flush. `computeZoomAnchor` and `computeZoomScrollTargets` in `src/features/viewport/zoomFocalPoint.ts` now hold it, called from both screens, while each keeps its own ceiling (0.2–2.0 for the tree, 0.2–2.5 for the preview) and writes its own transformed element. Separately, the preview\'s pinch, Ctrl/Cmd-wheel and pan listener wiring moved verbatim out of the modal into `attachPreviewPinchAndWheelListeners`, so `PrintPreviewModal` is 1,936 lines instead of 2,045.',
  userIntent:
    'Close the plan\'s viewport row with a seam chosen from repo precedent rather than left pending, and shrink the 1,000-line band by the one extraction the set actually holds.',
  restorePlaybook: [
    '`computeZoomAnchor` returns the content origin (12px when the sizer is missing) and the focal point divided by the previous zoom; `computeZoomScrollTargets` re-places it with the new zoom. Both callers pass the same values they used to compute inline.',
    '`attachPreviewPinchAndWheelListeners` is the modal\'s former `attachPinchAndWheelListeners` body, taking `iframeRef`, `viewportRef`, `sizerRef`, `zoomRef`, `applyVisualZoomFrame`, `applyZoomCentered` and `commitZoomToReact` through one deps object; the listener options, `requestAnimationFrame` flush and cleanup are untouched.',
    'Undo: inline the two helpers at each call site and move the listener body back into the modal; no test asserts the module boundary.',
  ],
};
