/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Health Reference panel's action bundle.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Combines the folder and wiki action hooks into one object.
 */

import type { HealthReferencePanelProps } from '../HealthReferencePanelPluginProps';
import type { HealthReferencePanelState } from './healthReferencePanelStateType';
import { useHealthReferencePanelActionsFolder } from './useHealthReferencePanelActionsFolder';
import { useHealthReferencePanelActionsWiki } from './useHealthReferencePanelActionsWiki';

export function useHealthReferencePanelActions(
  props: HealthReferencePanelProps,
  state: HealthReferencePanelState
) {
  const folder = useHealthReferencePanelActionsFolder(props, state);
  const wiki = useHealthReferencePanelActionsWiki(props, state);
  return { ...folder, ...wiki };
}
