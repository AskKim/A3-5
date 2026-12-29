/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The optional module badge shown in the print preview header.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the supplied badge component when the preview has a module badge id.
 */

import type { ComponentType } from 'react';
import type { PrintPreviewModalProps } from './shared';

export function HeaderBlock(
  props: Pick<PrintPreviewModalProps, 'moduleBadgeId'> & {
    badge: ComponentType<{ moduleId: string }>;
  }
) {
  const { moduleBadgeId, badge: Badge } = props;
  return moduleBadgeId ? <Badge moduleId={moduleBadgeId} /> : null;
}
