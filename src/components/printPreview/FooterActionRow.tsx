/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The print preview footer action row, re-exporting the shared `PreviewToolbar` under the split name.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Passes the `PrintPreviewBindings` straight to `PreviewToolbar`.
 */

import { PreviewToolbar } from '../print-preview/PreviewToolbar';
import type { PrintPreviewBindings } from '../print-preview/printPreviewTypes';

export function FooterActionRow(props: PrintPreviewBindings) {
  return <PreviewToolbar {...props} />;
}
