/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shows and feed. Saving a show adjusts each entered animal's leg count; feed
 * lots and allocations move stock with them, and an old tag photo can be purged for biosecurity.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Show and feed-inventory actions, extracted from `useWorkspaceStore` as a sub-hook (Q7 slice:
 * shows and feed inventory).
 *
 * The action bodies live in the lazy `showAndFeedActionUnits.ts` module so the entry chunk carries
 * only the hook wrappers; the first show or feed action loads them on demand. They ride the
 * existing lazy `aiStudioShared` chunk, so there is no new chunk, precache entry, boot request or
 * static edge.
 *
 * These actions share `entityCrudController`'s queue → revision → outbox → reload order, but three of
 * them cascade into another record: a show result changes an animal's legs, an allocation consumes
 * batch stock (and optionally tops up a cage), and deleting either reverses it. The cascades run
 * inside the same queued mutation, so a failure rolls the whole change back.
 */

import { useCallback, useEffect, useMemo, useRef } from 'react';
import type {
  FeedAllocation,
  FeedBatch,
  FeedPurgeWindowDays,
  ShowEvent,
  WorkspaceSnapshot,
} from '../../domain/models';
import { normalizeFeedPurgeWindowDays } from '../../domain/models';
import { localSaveNotice } from '../../app/localSaveNotice';
import type { SyncOperation } from '../../domain/syncOutbox';
import type { ShowFeedActionsDeps } from './showAndFeedActionUnits';

export type { ShowFeedActionsDeps } from './showAndFeedActionUnits';

/** Loads the action bodies once, on the first action that needs them. */
const loadShowAndFeedActions = () => import('./showAndFeedActionUnits');

/** Applies one show's leg-count delta to every entered animal that moved. */
export async function applyShowLegDeltasAction(
  deps: ShowFeedActionsDeps,
  previousResults: ShowEvent['results'],
  nextResults: ShowEvent['results'],
  snapshotForLegs: WorkspaceSnapshot | null,
  timestamp: string,
  ops: SyncOperation[]
): Promise<void> {
  const { applyShowLegDeltasAction: run } = await loadShowAndFeedActions();
  return run(deps, previousResults, nextResults, snapshotForLegs, timestamp, ops);
}

interface ShowFeedActions {
  saveShow: (
    draft: Omit<ShowEvent, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<boolean>;
  deleteShow: (id: string) => Promise<void>;
  saveFeedBatch: (
    draft: Omit<FeedBatch, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<boolean>;
  deleteFeedBatch: (id: string) => Promise<void>;
  logFeedAllocation: (
    draft: Omit<FeedAllocation, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
    options?: { syncLinkedCageFeed?: boolean }
  ) => Promise<boolean>;
  deleteFeedAllocation: (id: string) => Promise<void>;
  runFeedTagBiosecurityAutoPurge: (options?: {
    windowDays?: FeedPurgeWindowDays;
    silent?: boolean;
    todayIso?: string;
  }) => Promise<{ purgedCount: number; reclaimedBytes: number }>;
}

export function useShowAndFeedActions(deps: ShowFeedActionsDeps): ShowFeedActions {
  const ports = useMemo<ShowFeedActionsDeps>(
    () => ({ ...deps, formatSaveNotice: localSaveNotice }),
    Object.values(deps)
  );

  const saveShow = useCallback(
    async (draft: Omit<ShowEvent, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) =>
      (await loadShowAndFeedActions()).saveShowAction(ports, draft),
    [ports]
  );
  const deleteShow = useCallback(
    async (id: string) => (await loadShowAndFeedActions()).deleteShowAction(ports, id),
    [ports]
  );
  const saveFeedBatch = useCallback(
    async (draft: Omit<FeedBatch, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) =>
      (await loadShowAndFeedActions()).saveFeedBatchAction(ports, draft),
    [ports]
  );
  const deleteFeedBatch = useCallback(
    async (id: string) => (await loadShowAndFeedActions()).deleteFeedBatchAction(ports, id),
    [ports]
  );
  const logFeedAllocation = useCallback(
    async (
      draft: Omit<FeedAllocation, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
      options?: { syncLinkedCageFeed?: boolean }
    ) => (await loadShowAndFeedActions()).logFeedAllocationAction(ports, draft, options),
    [ports]
  );
  const deleteFeedAllocation = useCallback(
    async (id: string) =>
      (await loadShowAndFeedActions()).deleteFeedAllocationAction(ports, id),
    [ports]
  );
  const runFeedTagBiosecurityAutoPurge = useCallback(
    async (options?: { windowDays?: FeedPurgeWindowDays; silent?: boolean; todayIso?: string }) =>
      (await loadShowAndFeedActions()).runFeedTagBiosecurityAutoPurgeAction(ports, options),
    [ports]
  );

  // Feed-tag biosecurity auto-purge trigger (W1 P4): the once-per-session ref and the 2.5 s effect
  // that calls the purge after the workspace is ready. Moved out of `useWorkspaceStore` unchanged,
  // with the same hook order, guards, timer, hidden-tab skip and dependency list.
  const feedAutoPurgeRanRef = useRef<boolean>(false);
  useEffect(() => {
    if (
      deps.loading ||
      !deps.ready ||
      deps.wiped ||
      feedAutoPurgeRanRef.current
    ) {
      return;
    }
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const windowDays = normalizeFeedPurgeWindowDays(currentSnapshot.settings.feedTagPurgeWindowDays);
    if (
      windowDays <= 0 ||
      !(currentSnapshot.feedBatches ?? []).some(
        (b) => !b.tagPhotoPurgedAtIso && (b.tagPhotoThumbnailDataUrl || b.tagPhotoDataUrl)
      )
    ) {
      feedAutoPurgeRanRef.current = true;
      return;
    }
    const timer = setTimeout(() => {
      if (feedAutoPurgeRanRef.current) return;
      feedAutoPurgeRanRef.current = true;
      if (typeof document < 'u' && document.visibilityState === 'hidden') return;
      void runFeedTagBiosecurityAutoPurge({ silent: true, windowDays });
    }, 2500);
    return () => clearTimeout(timer);
  }, [
    deps.loading,
    deps.ready,
    deps.wiped,
    runFeedTagBiosecurityAutoPurge,
  ]);

  return {
    saveShow,
    deleteShow,
    saveFeedBatch,
    deleteFeedBatch,
    logFeedAllocation,
    deleteFeedAllocation,
    runFeedTagBiosecurityAutoPurge,
  };
}
