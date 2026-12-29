/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The print preview stage block, re-exporting the shared `PreviewStage` under the split name.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Passes the `PrintPreviewBindings` straight to `PreviewStage`.
 */

import { PreviewStage } from '../print-preview/PreviewStage';
import type { PrintPreviewBindings } from '../print-preview/printPreviewTypes';

export function PreviewStageBlock(props: PrintPreviewBindings) {
  return <PreviewStage {...props} />;
}
