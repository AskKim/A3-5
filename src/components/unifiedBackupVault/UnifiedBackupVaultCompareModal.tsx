/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Compare modal wiring for the Local Backups panel. The compare dialog and the snapshot diff
 * code it renders load only when a keeper compares or tests a backup copy.
 *
 * PART 1 — FOR HUMANS: The compare and backup-check modal wiring for the Local Backups panel.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily loads the compare dialog and snapshot diff only when a keeper compares or tests a backup copy.
 */
import { Suspense, type ComponentProps } from 'react';
import { InlineChunkBoundary, retryableLazyNamedRoute } from '@utils/lazyRoute';
import type { UnifiedBackupVaultModel } from './useUnifiedBackupVaultController';

// The compare dialog and the snapshot diff code it renders load only when a keeper compares or
// tests a backup copy, so they stay on that later load instead of the hub's first paint.
const BackupCompareModal = retryableLazyNamedRoute<
  ComponentProps<typeof import('../backup/BackupCompareModal')['BackupCompareModal']>
>(() => import('../backup/BackupCompareModal'), 'BackupCompareModal', 'backup compare');

export function UnifiedBackupVaultCompareModal(m: UnifiedBackupVaultModel) {
  const [
    , , , , , , , , , , , , , , , , , , , , , , , , setConfirmRestoreKey, , setConfirmDeleteKey, ,
    , , , , compareState, setCompareState, , , , , , , , , , , , , , , closeCompareModal
  ] = m;
  return (
    compareState && (
        <InlineChunkBoundary label="the backup compare dialog">
          <Suspense fallback={null}>
            <BackupCompareModal
              title={compareState.title}
              subtitle={compareState.subtitle}
              diff={compareState.diff}
              drillSummary={compareState.drillSummary}
              isSandbox={compareState.isSandbox}
              onClose={closeCompareModal}
              onProceedToRestore={
                compareState.restoreTargetKey
                  ? () => {
                      const key = compareState.restoreTargetKey;
                      setCompareState(null);
                      if (key) {
                        setConfirmDeleteKey(null);
                        setConfirmRestoreKey(key);
                      }
                    }
                  : undefined
              }
            />
          </Suspense>
        </InlineChunkBoundary>
      )
  );
}
