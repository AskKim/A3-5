/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { BenchScreenProps } from './benchScreenTypes';
import { useBenchScreenCoreState } from './useBenchScreenCoreState';
import { useBenchScreenDraftState } from './useBenchScreenDraftState';

export function useBenchScreenState(props: BenchScreenProps) {
  const core = useBenchScreenCoreState(props);
  const draft = useBenchScreenDraftState(props, core);
  return { ...core, ...draft };
}

export type BenchScreenState = ReturnType<typeof useBenchScreenState>;
