/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Public entry for optional cloud app-folder sync: settings, sign-in start, transports and the sync runner.
 * PART 2 — FOR AI / DEVELOPERS: Barrel for optional Cloud App-Folder Sync; re-exports client state, HTTP helpers, provider transports and the runner.
 *
 * Android wrapper redirect URI 'org.askkim.wrapper.oauth:/oauth2redirect' lives in ./cloudAppFolderSyncClientState.ts.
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
