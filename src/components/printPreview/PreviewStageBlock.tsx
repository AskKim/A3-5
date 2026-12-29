/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { PreviewStage } from '../print-preview/PreviewStage';
import type { PrintPreviewBindings } from '../print-preview/printPreviewTypes';

export function PreviewStageBlock(props: PrintPreviewBindings) {
  return <PreviewStage {...props} />;
}
