/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ModuleBadge } from '../ModuleBadgeInspectorHost';
import type { PrintPreviewModalProps } from './shared';

export function HeaderBlock(props: Pick<PrintPreviewModalProps, 'moduleBadgeId'>) {
  const { moduleBadgeId } = props;
  return moduleBadgeId ? <ModuleBadge moduleId={moduleBadgeId} /> : null;
}
