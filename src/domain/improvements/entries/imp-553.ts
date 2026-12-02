/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pedigree tree and the print preview stop carrying their own copies of the zoom-around-a-point sum, and the preview's pinch wiring moves out of its modal.
 * PART 2 — FOR AI / DEVELOPERS: IMP-553, allocated from `claims/IMP-553.json` (claimToken below).
 *
 * Seam decision: the two viewports keep their own ceilings (`clampTreeZoom` 0.2–2.0, `clampPreviewZoom`
 * 0.2–2.5) and their own transformed node (`stageRef` / `iframeRef`), and share only the arithmetic
 * that was identical at four sites: `computeZoomAnchor` projects the focal point from viewport
 * coordinates onto the unscaled content, `computeZoomScrollTargets` places the scaled content back
 * under it. `applyVisualZoomFrame` stays per screen because it writes a different element.
 * The print preview's pinch/Ctrl-wheel/pan listener wiring moved verbatim into
 * `attachPreviewPinchAndWheelListeners`, which takes the modal's refs and zoom callbacks; the
 * listener options, the requestAnimationFrame pinch flush, the iframe coordinate mapping and the
 * cleanup are unchanged, and `PrintPreviewModal` drops from 2,045 to 1,936 lines.
 */
import type { ImprovementEntry } from '../types';

export const IMP_553: ImprovementEntry = {
  id: 'IMP-553',
  claimToken: '8d72a0ff-b64b-473a-b803-0f0403bcd8d9',
  title: 'One Focal-Point Sum For Two Viewports, And The Preview Gestures Moved Out',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/features/viewport/zoomFocalPoint.ts',
    'src/features/document-export/printPreviewGestures.ts',
    'src/components/PedigreeScreen.tsx',
    'src/components/PrintPreviewModal.tsx',
    'src/domain/improvements/entries/imp-553.ts',
    'src/domain/improvements/prose/imp-553.ts',
    'src/domain/improvements/claims/IMP-553.json',
  ],
  invariants: [
    {
      filePath: 'src/features/viewport/zoomFocalPoint.ts',
      requiredSubstrings: ['export function computeZoomAnchor(', 'export function computeZoomScrollTargets('],
    },
    {
      filePath: 'src/features/document-export/printPreviewGestures.ts',
      requiredSubstrings: ['export function attachPreviewPinchAndWheelListeners('],
    },
    {
      filePath: 'src/components/PrintPreviewModal.tsx',
      requiredSubstrings: ['attachPreviewPinchAndWheelListeners('],
    },
  ],
};
