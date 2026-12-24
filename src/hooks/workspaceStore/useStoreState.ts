/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One place that creates all the store's memory and hands it to the parts that need it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Combines `useStoreRefs` and `useStoreShellState` with the adapter and bridge handles the hook was
 * opened with. Each sub-hook takes this one `StoreState` bundle instead of a long list of setters.
 */
import type { IPlatformBridge } from '@engine/bridge';
import type { StorageAdapter } from '../../storage/storageAdapter';
import { useStoreRefs } from './useStoreRefs';
import { useStoreShellState } from './useStoreShellState';
import { useStorePanelState } from './useStorePanelState';

interface UseStoreStateDeps {
  activeBridge: IPlatformBridge;
  adapterRef: { current: StorageAdapter | null };
}

export function useStoreState({ activeBridge, adapterRef }: UseStoreStateDeps) {
  const refs = useStoreRefs();
  const shell = useStoreShellState({ snapshotRef: refs.snapshotRef, adapterRef });
  const panel = useStorePanelState();
  return { ...refs, ...shell, ...panel, activeBridge, adapterRef };
}
