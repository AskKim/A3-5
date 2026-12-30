/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { BenchScreenProps } from './benchScreenTypes';
import { useBenchScreenQueueState } from './useBenchScreenQueueState';
import { useBenchScreenDraftState } from './useBenchScreenDraftState';

export function useBenchScreenState(props: BenchScreenProps) {
  const core = useBenchScreenQueueState(props);
  const draft = useBenchScreenDraftState(props, core);
  return { ...core, ...draft };
}

export type BenchScreenState = ReturnType<typeof useBenchScreenState>;
