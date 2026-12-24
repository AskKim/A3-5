/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Holds the small memory boxes the store uses to remember things between renders.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Refs owned by `useWorkspaceStore`: the pedigree ancestor cache, the loaded cold-store key set, the
 * snapshot mirror, the serial write queue, the silent-reload hook, the background-maintenance flag
 * and the cold-offload callback. Moved from `useWorkspaceStore.ts` unchanged.
 */
import { useRef } from 'react';
import type { Animal, WorkspaceSnapshot } from '../../domain/models';

export function useStoreRefs() {
  // Ancestor cache for pedigree lookup (originally removed)
  const pedigreeAncestorCacheRef = useRef<Map<string, Animal>>(new Map());

  const loadedPedigreeArchiveKeysRef = useRef<Set<string>>(new Set());
  const snapshotRef = useRef<WorkspaceSnapshot | null>(null);
  const writeQueueRef = useRef<Promise<unknown>>(Promise.resolve());
  const reloadFromAdapterSilentlyRef = useRef<() => Promise<void>>(async () => {});
  const backgroundMaintenanceInFlightRef = useRef<boolean>(false);
  const offloadAnimalsRef = useRef<
    ((animalIds: string[]) => Promise<{
      archivedCount: number;
      stubCount: number;
      removedCount: number;
      fileName: string;
    } | null>) | null
  >(null);

  return {
    pedigreeAncestorCacheRef,
    loadedPedigreeArchiveKeysRef,
    snapshotRef,
    writeQueueRef,
    reloadFromAdapterSilentlyRef,
    backgroundMaintenanceInFlightRef,
    offloadAnimalsRef,
  };
}
