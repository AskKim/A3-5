/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The public entry for optional cloud app-folder backup and sync, including the Google Drive and OneDrive connections and sign-in helpers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Re-export barrel for `cloudAppFolderSyncClientState.ts`, `cloudAppFolderSync/httpHelpers.ts`, `cloudAppFolderSync/transports.ts` and `cloudAppFolderSync/runner.ts`. The Android wrapper redirect URI `'org.askkim.wrapper.oauth:/oauth2redirect'` lives in `./cloudAppFolderSyncClientState.ts`.
 */

export type { CloudSyncClientState } from './cloudAppFolderSyncClientState';
export {
  acknowledgeCloudCircuitBreakerWarning,
  clearAllCloudSyncState,
  clearCloudSyncMemoryToken,
  getCloudSyncClientState,
  getCloudSyncMemoryToken,
  hasCloudSyncMemoryToken,
  resetPersistedCloudCircuitBreaker,
  resolveCloudOAuthRedirectUri,
  setCloudSyncMemoryToken,
  startCloudOAuthPkceRedirect,
  updatePersistedCloudSyncSettings,
} from './cloudAppFolderSyncClientState';

export { CloudSyncTransportError } from './cloudAppFolderSync/httpHelpers';
export type { CloudSyncTransport } from './cloudAppFolderSync/httpHelpers';

export { createGoogleDriveAppFolderTransport, createOneDriveAppRootTransport } from './cloudAppFolderSync/transports';

export { runCloudAppFolderSync, consumeCloudOAuthPkceCallback } from './cloudAppFolderSync/runner';
export type { RunCloudAppFolderSyncResult } from './cloudAppFolderSync/runner';
