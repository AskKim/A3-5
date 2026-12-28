/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Loads the saved barn at startup and recovers to a usable snapshot when the
 * load fails.
 * PART 2 — FOR AI / DEVELOPERS: Startup workspace loading and kit promotion split out of
 * `useStartupHydration`.
 */
import {
  buildEmptyShellSnapshot,
  type WorkspaceSnapshot,
} from '../../domain/models';
import { COLD_STORE_MIGRATION_FAILED_NOTICE } from '../../domain/coldStoreNotice';
import { promoteAgedKits, sweepExpiredFormDrafts } from '../../domain/models/helpers';
import { isMemoryLikeError, logDiagnosticEvent } from '../../storage/crashLogger';
import {
  markPriorUseSentinelFromSnapshot,
  sweepOrphanedOpfsTmpOnBoot,
  sweepOrphanedZeroByteVaultFilesOnBoot,
  type WipedStorageRecoveryContext,
} from '../../storage/opfsStorage';
import { stripPhotoDataUrlsFromSnapshot } from '../../storage/photoHydration';
import {
  listRollingSnapshotBackups,
  loadRollingSnapshotBackup,
} from '../../storage/storageProtection';
import type { StorageAdapter } from '../../storage/storageAdapter';
import type { StartupHydrationDeps } from './startupHydrationTypes';

type StartupLoadResult =
  | {
      kind: 'loaded';
      snapshot: WorkspaceSnapshot;
      wiped: WipedStorageRecoveryContext | null;
      corruptionNotice: string | null;
      schemaNotice: string | null;
    }
  | {
      kind: 'recovered';
      snapshot: WorkspaceSnapshot;
      recoverySource: string;
      error: unknown;
    };

/**
 * Loads the workspace, or recovers from a failed load without ever rejecting: a startup error must
 * still leave a usable barn on screen.
 */
export async function loadStartupWorkspace(
  adapter: StorageAdapter,
  deps: Pick<StartupHydrationDeps, 'refreshVaultAndColdStore'>
): Promise<StartupLoadResult> {
  try {
    try {
      sweepExpiredFormDrafts();
    } catch {
      // A draft sweep failure must never block boot.
    }
    // Before the adapter reads the cold store: an older build's offloaded bundles still sit under
    // the folder this build no longer reads, and a stub whose bundle is missing looks like data loss.
    // Loaded on demand so the migrator stays out of the boot chunk; the await still finishes first.
    // A rejected import means the move never ran, so it gets the same plain line as a failed move —
    // swallowing it would be the one silent way a keeper's old photos and logs stay unreachable.
    const coldStoreNotice = await import('../../storage/coldStoreMigration')
      .then((module) => module.runStartupColdStoreMigration())
      .catch(() => COLD_STORE_MIGRATION_FAILED_NOTICE);

    const initial = await adapter.initialize({ lightweightPhotos: true });
    const wiped = adapter.getWipedRecoveryContext?.() ?? null;
    // A boot corruption line keeps its precedence; with none, a failed cold-store move is the next
    // thing the keeper must see, and it travels on the same channel.
    const corruptionNotice = adapter.getCorruptionRecoveryNotice?.() ?? coldStoreNotice;
    const schemaNotice = adapter.getNewerSchemaNotice?.() ?? null;
    if (!wiped?.detected) {
      void sweepOrphanedOpfsTmpOnBoot();
      void sweepOrphanedZeroByteVaultFilesOnBoot();
      markPriorUseSentinelFromSnapshot(initial);
    } else {
      void deps.refreshVaultAndColdStore();
    }
    return {
      kind: 'loaded',
      snapshot: initial,
      wiped: wiped && wiped.detected ? wiped : null,
      corruptionNotice,
      schemaNotice,
    };
  } catch (err) {
    logDiagnosticEvent({
      level: 'fatal',
      category: isMemoryLikeError(err) ? 'memory' : 'storage',
      message: 'Database initialization failed — trying recovery',
      error: err,
    });

    let emergencySnapshot: WorkspaceSnapshot | null = null;
    let recoverySource = 'empty workspace shell';
    try {
      const rollingList = await listRollingSnapshotBackups();
      for (const item of rollingList) {
        const recovered = await loadRollingSnapshotBackup(item.key);
        if (recovered) {
          emergencySnapshot = recovered;
          recoverySource = `rolling backup (${item.savedAtIso})`;
          break;
        }
      }
    } catch (rollingErr) {
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message: 'Emergency startup rolling backup scan failed — using an empty workspace shell',
        error: rollingErr,
      });
    }

    if (!emergencySnapshot) {
      // A crash is not an invitation to fill a real workspace with sample records: the emergency
      // path lands on the empty shell, and the sample herds only appear when the keeper asks.
      emergencySnapshot = buildEmptyShellSnapshot();
    }

    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: `Corrective action: Startup crash auto-recovered using ${recoverySource} (${emergencySnapshot.animals.length} animals)`,
      error: err,
    });

    return {
      kind: 'recovered',
      // A recovered snapshot keeps the strictest preview budget: this path must not pull the
      // device-detection module into the boot closure to save a few hundred KiB on a desktop.
      snapshot: stripPhotoDataUrlsFromSnapshot(emergencySnapshot),
      recoverySource,
      error: err,
    };
  }
}

/**
 * Promotes kits past their species' junior age and returns the resulting snapshot with the count
 * of promoted animals.
 */
export function promoteLoadedWorkspace(
  loaded: WorkspaceSnapshot
): readonly [WorkspaceSnapshot, number] {
  const promotion = promoteAgedKits(loaded.animals, loaded.speciesProfiles || []);
  return [
    promotion.promoted.length ? { ...loaded, animals: promotion.animals } : loaded,
    promotion.promoted.length,
  ] as const;
}
