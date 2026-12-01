/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When the browser comes back from a Google Drive or OneDrive sign-in, this
 * finishes the job — it refreshes the cloud-sync state and says which app folder was connected. A
 * refused sign-in shows the provider's own message rather than a success toast. When the workspace
 * closes it also stops the background sync timer, so nothing keeps ticking after the app is gone.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The OAuth-callback effect (Q7), extracted from `useWorkspaceStore` so the effect and its cleanup
 * timer move together. Called at the position it occupied inline — after the conflict-dismissal
 * slice, before `useCloudSyncActions` — so the hook order is unchanged.
 *
 * Three rules a refactor can silently break, and the reason this file exists as one unit:
 * 1. The callback is consumed once per mount, and an unreadable query string is not fatal:
 *    `.catch(() => {})` keeps it out of the error banner; only the provider's own `res.error` is
 *    reported.
 * 2. A token is memory-only, which is what the toast says; the wording is the OAuth path's own and
 *    must not be merged with the access-token path's toast.
 * 3. The unmount cleanup clears `cloudBackgroundTimerRef`. The timer is scheduled by the sync
 *    actions, so the ref is passed in and stays owned by the store.
 */
import { useEffect, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import {
  consumeCloudOAuthPkceCallback,
  getCloudSyncClientState,
  type CloudSyncClientState,
} from '../../storage/cloudAppFolderSync';
import { cloudSyncProviderLabel } from './useCloudSyncActions';

export interface CloudOAuthCallbackDeps {
  notify: (message: string) => void;
  setCloudSyncState: Dispatch<SetStateAction<CloudSyncClientState>>;
  setErrorMessage: Dispatch<SetStateAction<string | null>>;
  /** Owned by the sync actions; cleared here on unmount so the workspace leaves no timer behind. */
  cloudBackgroundTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
}

export function useCloudOAuthCallbackEffect(deps: CloudOAuthCallbackDeps): void {
  const { notify, setCloudSyncState, setErrorMessage, cloudBackgroundTimerRef } = deps;

  useEffect(() => {
    void consumeCloudOAuthPkceCallback()
      .then((res) => {
        if (!res.handled) return;
        setCloudSyncState(getCloudSyncClientState());
        if (res.error) {
          setErrorMessage(res.error);
        } else if (res.provider) {
          notify(`Connected ${cloudSyncProviderLabel(res.provider)} (memory-only OAuth token).`);
        }
      })
      .catch(() => {
        // Non-fatal
      });
    return () => {
      if (cloudBackgroundTimerRef.current !== null) {
        clearTimeout(cloudBackgroundTimerRef.current);
        cloudBackgroundTimerRef.current = null;
      }
    };
  }, [cloudBackgroundTimerRef, notify, setCloudSyncState, setErrorMessage]);
}
