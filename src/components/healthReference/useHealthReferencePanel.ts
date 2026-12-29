/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Health Reference panel's combined state and actions hook.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Joins `useHealthReferencePanelState` and `useHealthReferencePanelActions` into one panel handle.
 */

import { useHealthReferencePanelState } from './useHealthReferencePanelState';
import { useHealthReferencePanelActions } from './useHealthReferencePanelActions';
import type { HealthReferencePanelProps } from '../HealthReferencePanelPluginProps';

export function useHealthReferencePanel(props: HealthReferencePanelProps) {
  const state = useHealthReferencePanelState(props);
  const actions = useHealthReferencePanelActions(props, state);
  return { ...state, ...actions };
}
