/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Packs the logs, and optionally a copy of your data, into one file you can send for support.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Support Bundle Exporter (.ZIP with Logs + Optional Copy of User Workspace Data) & Email/Share Helper.
 *
 * Packages:
 * - `diagnostics/support-report.txt`: Human-readable device, memory, quota & crash summary
 * - `diagnostics/error-logs.json`: Complete verbose structured log history within retention window
 * - Optional copy of user data (`pedigree-backup.json` + optional `photos/...`) placed at archive
 *   root so maintainers can inspect reports AND 1-click restore the exact workspace into
 *   The Free Pedigree Project to reproduce issues.
 */

import { strToU8, zipSync, Zippable } from 'fflate';
import { buildCompleteBackupZipFiles } from './backupArchive';
import { WorkspaceSnapshot } from './models';
import { exportWorkspaceBackupJson, formatTimestampedBackupSlug } from './syncAndExports';
import { buildErrorLogsJson, formatSupportReportText } from './supportBundleText';
import type {
  DiagnosticBuildInfo,
  DiagnosticConfig,
  DiagnosticLogEntry,
  DiagnosticSummary,
} from './supportBundleText';
export type {
  DiagnosticBuildInfo,
  DiagnosticCategory,
  DiagnosticConfig,
  DiagnosticLogEntry,
  DiagnosticLogLevel,
  DiagnosticSummary,
  LogRetentionDays,
  MemorySample,
} from './supportBundleText';

export interface SupportBundleBuildResult {
  bytes: Uint8Array;
  filename: string;
  logCount: number;
  includedData: boolean;
  includedPhotos: boolean;
  animalCount: number;
  photoCount: number;
}

export interface SupportBundleBuildParams {
  entries: DiagnosticLogEntry[];
  summary: DiagnosticSummary;
  snapshot?: WorkspaceSnapshot | null;
  /** Why the workspace copy is missing, so the report can say it was omitted on purpose. */
  snapshotOmissionReason?: string | null;
  /** Running app version and build stamp, copied into both diagnostics members. */
  buildInfo?: Partial<DiagnosticBuildInfo>;
  /** Optional keeper note about what they were doing. Blank becomes "Not given". */
  keeperAction?: string | null;
  includeData: boolean;
  includePhotos: boolean;
}

export function buildSupportBundleZipArchive(
  params: SupportBundleBuildParams
): SupportBundleBuildResult {
  const {
    entries,
    summary,
    snapshot,
    includeData,
    includePhotos,
    snapshotOmissionReason,
    buildInfo,
    keeperAction,
  } = params;
  const stamp = formatTimestampedBackupSlug();
  let zipFiles: Zippable = {};

  let photoCount = 0;
  let animalCount = 0;

  if (includeData && snapshot) {
    animalCount = snapshot.animals.length;
    if (includePhotos) {
      const built = buildCompleteBackupZipFiles(snapshot);
      zipFiles = built.zipFiles;
      photoCount = built.photoCount;
    } else {
      const dbOnlySnapshot: WorkspaceSnapshot = {
        ...snapshot,
        animalPhotos: [],
      };
      zipFiles['pedigree-backup.json'] = [
        strToU8(exportWorkspaceBackupJson(dbOnlySnapshot)),
        { level: 6 },
      ];
    }
  }

  zipFiles['diagnostics/support-report.txt'] = [
    strToU8(
      formatSupportReportText(
        entries,
        summary,
        snapshot,
        includeData ? snapshotOmissionReason : null,
        buildInfo,
        keeperAction
      )
    ),
    { level: 6 },
  ];
  zipFiles['diagnostics/error-logs.json'] = [
    strToU8(buildErrorLogsJson(entries, summary, snapshot, buildInfo, keeperAction)),
    { level: 6 },
  ];

  const filename = includeData
    ? `pedigree-support-bundle-with-data-${stamp}.zip`
    : `pedigree-error-logs-${stamp}.zip`;

  return {
    bytes: zipSync(zipFiles),
    filename,
    logCount: entries.length,
    includedData: Boolean(includeData && snapshot),
    includedPhotos: Boolean(includeData && snapshot && includePhotos),
    animalCount,
    photoCount,
  };
}

export {
  MAX_BUNDLE_LOG_ENTRIES,
  buildErrorLogsJson,
  buildSupportMailtoHref,
  describeBrowserForSupport,
  formatSupportReportText,
  redactDiagnosticEntry,
  redactSensitiveText,
} from './supportBundleText';
