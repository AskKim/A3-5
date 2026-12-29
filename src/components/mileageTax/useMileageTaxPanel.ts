import type { MileageTaxPanelProps } from './shared';
import { useMileageTaxPanelState } from './useMileageTaxPanelState';
import { useMileageTaxPanelActions } from './useMileageTaxPanelActions';
export type MileageTaxPanelHandle = ReturnType<typeof useMileageTaxPanel>;
export function useMileageTaxPanel(props: MileageTaxPanelProps) {
  const state = useMileageTaxPanelState(props);
  const actions = useMileageTaxPanelActions(props, state);
  return { ...state, ...actions };
}
