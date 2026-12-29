/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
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
