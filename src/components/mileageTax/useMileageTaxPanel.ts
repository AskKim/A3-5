/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Mileage & Tax panel's combined state and action hook.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Joins the state and action hooks and returns `MileageTaxPanelHandle` for the panel parts.
 */
import type { MileageTaxPanelProps } from './shared';
import { useMileageTaxPanelState } from './useMileageTaxPanelState';
import { useMileageTaxPanelActions } from './useMileageTaxPanelActions';
export type MileageTaxPanelHandle = ReturnType<typeof useMileageTaxPanel>;
export function useMileageTaxPanel(props: MileageTaxPanelProps) {
  const state = useMileageTaxPanelState(props);
  const actions = useMileageTaxPanelActions(props, state);
  return { ...state, ...actions };
}
