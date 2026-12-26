/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The parameter type for the folder sync handlers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useHubDirectorySync.ts` so the type-only imports stay with the type; it is the
 * import-action params type the hook and its parent share.
 */
export type { useHubImportActionsParams as HubDirectorySyncParams } from './hubImportActionsTypes';
