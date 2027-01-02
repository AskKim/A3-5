/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Gathers the pieces of a Rescue Bundle without changing anything in storage:
 * the database image (if readable), a JSON copy of the workspace, rolling safety copies, the
 * diagnostic report and recent error log, and the storage lane/epoch summary.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Read-only assembly port for WO-57. Each piece is gathered in its own try/catch so one missing or
 * unreadable item never fails the whole bundle; `rescueBundleManifest` records the honest status.
 * It calls no save/delete function, does not reconcile database lanes, and asks the rolling backup
 * reader not to create its IndexedDB store when the store does not exist yet. Diagnostics text is
 * redacted through `redactRescueText` before it enters the zip.
 */

import {
  buildErrorLogsJson,
  formatSupportReportText,
  type DiagnosticBuildInfo,
} from '../../domain/supportBundleText';
import { buildRescueBundleZip, redactRescueText } from '../../domain/rescueBundleManifest';
import type {
  RescueBundleCollectedItem,
  RescueBundleStorageSummary,
  RescueBundleZipResult,
} from '../../domain/rescueBundleManifest';
import { CURRENT_BACKUP_SCHEMA_VERSION } from '../../domain/backupVault';
import { exportWorkspaceBackupJson, formatTimestampedBackupSlug } from '../../domain/syncAndExports';
import { nowIsoUtc, type WorkspaceSnapshot } from '../../domain/models';
import { CURRENT_APP_VERSION } from '../../domain/upgradeGate';
import { encodeUtf8 } from '../../utils/es2018Shims';
import { getDiagnosticsPort } from './diagnostics';
import {
  checkStorageStatus,
  listRollingSnapshotBackups,
  loadRollingSnapshotBackup,
  readRescueDatabaseImageBytes,
  readRescueDatabaseLaneSummary,
  type StorageProtectionStatus,
} from './storageProtection';

interface CollectRescueBundleParams {
  readonly snapshot: WorkspaceSnapshot;
  readonly storageStatus: StorageProtectionStatus | null;
  readonly engineName?: string | null;
  readonly buildInfo?: Partial<DiagnosticBuildInfo>;
}

const DIAGNOSTICS_UNREADABLE_REASON =
  'The diagnostic log could not be read from this browser. The other items are still in this bundle.';
const ROLLING_UNREADABLE_REASON =
  'The rolling safety copies could not be read from this browser. The other items are still in this bundle.';

// FIX-181: the shared codec falls back to pure JS where `TextEncoder` is missing, so a rescue
// bundle still exports on an older WebView instead of throwing.
function toBytes(text: string): Uint8Array {
  return encodeUtf8(text);
}

function safeArchiveKey(key: string, fallback: string): string {
  const cleaned = key.replace(/[^A-Za-z0-9._-]+/g, '-').slice(0, 80);
  return cleaned || fallback;
}

function buildStorageSummary(
  storageStatus: StorageProtectionStatus | null,
  engineName: string | null | undefined,
  appVersion: string
): RescueBundleStorageSummary {
  const lane = readRescueDatabaseLaneSummary();
  const supported = Boolean(storageStatus && storageStatus.supported);
  return {
    lane: lane.lane,
    laneLabel: lane.laneLabel,
    writeEpoch: lane.writeEpoch,
    engineName: (engineName || '').trim() || 'Unknown',
    appVersion,
    schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
    persisted: storageStatus ? Boolean(storageStatus.supported ? storageStatus.persisted : false) : null,
    usageBytes: supported && storageStatus ? storageStatus.usageBytes : null,
    quotaBytes: supported && storageStatus ? storageStatus.quotaBytes : null,
    storageCheckedAtIso: storageStatus?.checkedAtIso ?? null,
  };
}

/**
 * Collects every Rescue Bundle piece read-only and returns the zip plus its honest manifest.
 * Never throws for one missing or unreadable piece; only a total zip failure can reject.
 */
export async function collectRescueBundle(
  params: CollectRescueBundleParams
): Promise<RescueBundleZipResult> {
  const generatedAtIso = nowIsoUtc();
  const appVersion = params.buildInfo?.appVersion?.trim() || CURRENT_APP_VERSION;
  const commit = params.buildInfo?.commit?.trim() || 'unknown';
  const buildInfo: Partial<DiagnosticBuildInfo> = {
    appVersion,
    commit,
    entry: params.buildInfo?.entry?.trim() || 'unknown',
  };

  let storageStatus = params.storageStatus;
  if (!storageStatus) {
    try {
      storageStatus = await checkStorageStatus();
    } catch {
      // Storage quota probe is optional: the bundle lists its value as Not reported.
      storageStatus = null;
    }
  }
  const storage = buildStorageSummary(storageStatus, params.engineName, appVersion);
  const items: RescueBundleCollectedItem[] = [];

  // 1. Database image, read-only and only when the store has already resolved its lane.
  try {
    const databaseBytes = await readRescueDatabaseImageBytes();
    if (databaseBytes) {
      items.push({
        id: 'database-image',
        label: 'Database image',
        archivePath: 'rescue/database-image.sqlite',
        status: 'included',
        bytes: databaseBytes,
      });
    } else {
      items.push({
        id: 'database-image',
        label: 'Database image',
        archivePath: 'rescue/database-image.sqlite',
        status: 'missing',
        reason: 'No readable database image is open in this browser yet. Open the app data and try again.',
      });
    }
  } catch {
    // The item itself is recorded as unreadable in the manifest; the bundle continues.
    items.push({
      id: 'database-image',
      label: 'Database image',
      archivePath: 'rescue/database-image.sqlite',
      status: 'unreadable',
      reason: 'The database image could not be read from this browser. The other items are still in this bundle.',
    });
  }

  // 2. JSON mirror of the current workspace.
  try {
    const mirrorText = exportWorkspaceBackupJson(params.snapshot);
    items.push({
      id: 'workspace-mirror',
      label: 'JSON mirror of workspace',
      archivePath: 'rescue/workspace-mirror.json',
      status: 'included',
      bytes: toBytes(mirrorText),
    });
  } catch {
    // The item itself is recorded as unreadable in the manifest; the bundle continues.
    items.push({
      id: 'workspace-mirror',
      label: 'JSON mirror of workspace',
      archivePath: 'rescue/workspace-mirror.json',
      status: 'unreadable',
      reason: 'The JSON mirror could not be made from the current workspace. Try again, or use the other items in this bundle.',
    });
  }

  // 3. Rolling safety copies, read with createIfMissing false so a missing store stays missing.
  try {
    const rollingMeta = await listRollingSnapshotBackups({ createIfMissing: false });
    if (rollingMeta.length === 0) {
      items.push({
        id: 'rolling-copies',
        label: 'Rolling safety copies',
        archivePath: 'rescue/rolling-copies/',
        status: 'missing',
        reason: 'No rolling safety copies are stored in this browser.',
      });
    } else {
      for (let index = 0; index < rollingMeta.length; index += 1) {
        const meta = rollingMeta[index];
        const ordinal = String(index + 1).padStart(2, '0');
        const id = `rolling-copy-${ordinal}`;
        const archivePath = `rescue/rolling-copies/${safeArchiveKey(meta.key, ordinal)}.json`;
        const label = `Rolling safety copy ${ordinal}${meta.savedAtIso ? ` (${meta.savedAtIso})` : ''}`;
        try {
          const rollingSnapshot = await loadRollingSnapshotBackup(meta.key, { createIfMissing: false });
          if (!rollingSnapshot) {
            items.push({
              id,
              label,
              archivePath,
              status: 'unreadable',
              reason: 'This rolling safety copy could not be read. It may be damaged or removed.',
            });
          } else {
            items.push({
              id,
              label,
              archivePath,
              status: 'included',
              bytes: toBytes(exportWorkspaceBackupJson(rollingSnapshot)),
            });
          }
        } catch {
          // This rolling copy is recorded as unreadable in the manifest; other copies continue.
          items.push({
            id,
            label,
            archivePath,
            status: 'unreadable',
            reason: 'This rolling safety copy could not be read. It may be damaged or removed.',
          });
        }
      }
    }
  } catch {
    // The rolling-copy group is recorded as unreadable in the manifest; other items continue.
    items.push({
      id: 'rolling-copies',
      label: 'Rolling safety copies',
      archivePath: 'rescue/rolling-copies/',
      status: 'unreadable',
      reason: ROLLING_UNREADABLE_REASON,
    });
  }

  // 4. Diagnostic report and recent error log, redacted before writing into the zip.
  try {
    const diagnostics = getDiagnosticsPort();
    const entries = await diagnostics.listDiagnosticLogs();
    const summary = await diagnostics.getDiagnosticSummary(entries);
    const reportText = redactRescueText(
      formatSupportReportText(entries, summary, params.snapshot, null, buildInfo)
    );
    const errorLogText = redactRescueText(
      buildErrorLogsJson(entries, summary, params.snapshot, buildInfo)
    );
    items.push({
      id: 'diagnostics-report',
      label: 'Diagnostics report',
      archivePath: 'diagnostics/support-report.txt',
      status: 'included',
      bytes: toBytes(reportText),
    });
    items.push({
      id: 'recent-error-log',
      label: 'Recent error log',
      archivePath: 'diagnostics/error-logs.json',
      status: 'included',
      bytes: toBytes(errorLogText),
      reason: entries.length === 0 ? 'No error log entries are stored in this browser.' : null,
    });
  } catch {
    // Both diagnostics items are recorded as unreadable in the manifest; the bundle continues.
    items.push(
      {
        id: 'diagnostics-report',
        label: 'Diagnostics report',
        archivePath: 'diagnostics/support-report.txt',
        status: 'unreadable',
        reason: DIAGNOSTICS_UNREADABLE_REASON,
      },
      {
        id: 'recent-error-log',
        label: 'Recent error log',
        archivePath: 'diagnostics/error-logs.json',
        status: 'unreadable',
        reason: DIAGNOSTICS_UNREADABLE_REASON,
      }
    );
  }

  // 5. Storage lane/epoch summary, always available in plain prose and JSON.
  items.push({
    id: 'storage-lane-summary',
    label: 'Storage lane and epoch summary',
    archivePath: 'diagnostics/storage-lane-summary.json',
    status: 'included',
    bytes: toBytes(`${JSON.stringify(storage, null, 2)}\n`),
  });

  const filename = `pedigree-rescue-bundle-${formatTimestampedBackupSlug()}.zip`;
  return buildRescueBundleZip({
    filename,
    generatedAtIso,
    appVersion,
    buildCommit: commit === 'unknown' ? null : commit,
    storage,
    items,
  });
}
