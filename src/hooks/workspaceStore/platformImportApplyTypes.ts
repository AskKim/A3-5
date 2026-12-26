/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The type names the platform import apply action uses.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `platformImportApplyAction.ts` so the action imports its parameter and preview
 * types through one small module instead of four.
 */
export type { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
export type { ConflictSelectionMap } from '../../domain/importers/conflictResolver';
export type {
  PlatformImportApplySummary,
  PlatformImportPreview,
} from '../../domain/importers/importerTypes';
export type { BackupFileTransfersDeps } from './backupFileTransferTypes';
