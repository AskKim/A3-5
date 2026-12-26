/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The parameter type for the ZIP archive export handlers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useHubBackupZipExportActions.ts` so the type-only imports stay with the type.
 */
import type { useHubBackupActionsParams } from './hubBackupActionsTypes';
import type { WorkspaceSnapshot } from '../../domain/models';

export type HubBackupZipExportParams = useHubBackupActionsParams & {
  includeColdStoreForExport: (
    base: WorkspaceSnapshot
  ) => Promise<{ snapshot: WorkspaceSnapshot; unreadableColdCount: number }>;
  applySampleBackupChoice: (base: WorkspaceSnapshot) => WorkspaceSnapshot;
};
