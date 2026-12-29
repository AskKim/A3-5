/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { useHealthReferencePanelState } from './useHealthReferencePanelState';
import { useHealthReferencePanelActions } from './useHealthReferencePanelActions';
import type { HealthReferencePanelProps } from '../HealthReferencePanelPluginProps';

export function useHealthReferencePanel(props: HealthReferencePanelProps) {
  const state = useHealthReferencePanelState(props);
  const actions = useHealthReferencePanelActions(props, state);
  return { ...state, ...actions };
}
