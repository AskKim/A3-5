/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The single place the app listens for the sign-in answer the Android app sends back.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * OAuth redirect capability port (`src/app/ports/oauthRedirect.ts`).
 *
 * Pass-through app port, like `cloudAppFolderSync.ts`: the Android wrapper returns from Chrome
 * Custom Tabs through its custom scheme and forwards one `OAUTH_RESULT` envelope on the existing
 * `window.pedigreeNative` reply channel; `src/native/pedigreeBridge.ts` normalizes it and exposes
 * the subscription the workspace hooks use, so hooks never import `src/native` directly.
 */
export { subscribeOAuthRedirect, type NativeOAuthRedirectResult } from '../../native/pedigreeBridge';
