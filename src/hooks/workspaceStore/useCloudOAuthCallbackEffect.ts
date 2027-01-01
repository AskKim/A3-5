/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finishes a cloud-folder sign-in when the browser or the Android app comes back.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Cloud OAuth callback effect (`src/hooks/workspaceStore/useCloudOAuthCallbackEffect.ts`).
 * Consumes a redirect from `window.location` on mount and from the Android wrapper's native
 * `OAUTH_RESULT` through the OAuth redirect port while mounted.
 */
import { useEffect, type MutableRefObject } from 'react';
import {
  getCloudSyncClientState,
  type CloudSyncClientState,
} from '../../storage/cloudAppFolderSyncClientState';
import {
  subscribeOAuthRedirect,
  type NativeOAuthRedirectResult,
} from '../../app/ports/oauthRedirect';
import { cloudSyncProviderLabel } from './useCloudSyncActions';
import { logDiagnosticEvent } from '../../storage/crashLogger';

export interface CloudOAuthCallbackDeps {
  notify: (message: string) => void;
  setCloudSyncState: (state: CloudSyncClientState) => void;
  setErrorMessage: (message: string | null) => void;
  /** Owned by the sync actions; cleared here on unmount so the workspace leaves no timer behind. */
  cloudBackgroundTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
}

export function useCloudOAuthCallbackEffect(deps: CloudOAuthCallbackDeps): void {
  const { notify, setCloudSyncState, setErrorMessage, cloudBackgroundTimerRef } = deps;

  useEffect(() => {
    const finishCloudOAuthCallback = (nativeResult?: NativeOAuthRedirectResult) => {
      void import('../../storage/cloudAppFolderSync')
        .then(({ consumeCloudOAuthPkceCallback }) => consumeCloudOAuthPkceCallback(nativeResult))
        .then((res) => {
          if (!res.handled) return;
          setCloudSyncState(getCloudSyncClientState());
          if (res.error) {
            logDiagnosticEvent({ level: 'warn', category: 'runtime', message: res.error });
            setErrorMessage(res.offline && res.error ? res.error : 'Cloud sign-in did not finish. Try signing in again.');
          } else if (res.provider) {
            notify(`Connected ${cloudSyncProviderLabel(res.provider)} (memory-only OAuth token).`);
          }
        })
        .catch(() => {
          // Non-fatal
        });
    };
    finishCloudOAuthCallback();
    const stopNative = subscribeOAuthRedirect(finishCloudOAuthCallback);
    return () => {
      stopNative();
      if (cloudBackgroundTimerRef.current !== null) {
        clearTimeout(cloudBackgroundTimerRef.current);
        cloudBackgroundTimerRef.current = null;
      }
    };
  }, [cloudBackgroundTimerRef, notify, setCloudSyncState, setErrorMessage]);
}
