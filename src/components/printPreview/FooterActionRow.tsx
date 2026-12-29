/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { PreviewToolbar } from '../print-preview/PreviewToolbar';
import type { PrintPreviewBindings } from '../print-preview/printPreviewTypes';

export function FooterActionRow(props: PrintPreviewBindings) {
  return <PreviewToolbar {...props} />;
}
