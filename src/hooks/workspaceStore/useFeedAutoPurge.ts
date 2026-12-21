/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When a feed tag photo is older than the purge window, the app runs the
 * biosecurity purge once, quietly, a few seconds after the workspace is ready.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Feed-tag biosecurity auto-purge slice (W1 P4, first slice of `useWorkspaceStore`).
 *
 * Pure move: the ref and the effect that used to sit inline in `useWorkspaceStore` live here now,
 * with the same hook order (ref, then effect), the same four conditions, the same 2.5 s timer and
 * the same dependency list. Nothing about when the purge runs or what it writes changed.
 */
import { useEffect, useRef, type MutableRefObject } from 'react';
import {
  normalizeFeedPurgeWindowDays,
  type FeedPurgeWindowDays,
  type WorkspaceSnapshot,
} from '../../domain/models';

export interface FeedAutoPurgeDeps {
  isLoading: boolean;
  hasSnapshotReady: boolean;
  wipedRecoveryDetected: boolean;
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  runFeedTagBiosecurityAutoPurge: (options?: {
    windowDays?: FeedPurgeWindowDays;
    silent?: boolean;
    todayIso?: string;
  }) => Promise<{ purgedCount: number; reclaimedBytes: number }>;
}

export function useFeedAutoPurge(deps: FeedAutoPurgeDeps): void {
  const {
    isLoading,
    hasSnapshotReady,
    wipedRecoveryDetected,
    snapshotRef,
    runFeedTagBiosecurityAutoPurge,
  } = deps;

  const feedAutoPurgeRanRef = useRef<boolean>(false);
  useEffect(() => {
    if (isLoading || !hasSnapshotReady || wipedRecoveryDetected || feedAutoPurgeRanRef.current) {
      return;
    }
    const currentSnapshot = snapshotRef.current;
    if (!currentSnapshot) return;
    const windowDays = normalizeFeedPurgeWindowDays(currentSnapshot.settings.feedTagPurgeWindowDays);
    if (windowDays <= 0) {
      feedAutoPurgeRanRef.current = true;
      return;
    }
    const hasUnpurgedTagPhoto = (currentSnapshot.feedBatches ?? []).some(
      (b) => !b.tagPhotoPurgedAtIso && Boolean(b.tagPhotoThumbnailDataUrl || b.tagPhotoDataUrl)
    );
    if (!hasUnpurgedTagPhoto) {
      feedAutoPurgeRanRef.current = true;
      return;
    }
    const timer = setTimeout(() => {
      if (feedAutoPurgeRanRef.current) return;
      feedAutoPurgeRanRef.current = true;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void runFeedTagBiosecurityAutoPurge({ silent: true, windowDays });
    }, 2500);
    return () => clearTimeout(timer);
  }, [isLoading, hasSnapshotReady, wipedRecoveryDetected, runFeedTagBiosecurityAutoPurge]);
}
