/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one custom link that brings Google sign-in back into the Android app.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared redirect constant and result shape for the Android wrapper's OAuth return.
 * `ExternalNavigationBridge.kt` accepts exactly this scheme and path, verifies the returned
 * `state`, and sends one `OAUTH_RESULT` envelope over the existing native bridge reply channel.
 * No token exchange and no secret live on the native side.
 */

export const NATIVE_OAUTH_REDIRECT_SCHEME = 'org.askkim.wrapper.oauth';
export const NATIVE_OAUTH_REDIRECT_PATH = '/oauth2redirect';
export const NATIVE_OAUTH_REDIRECT_URI = `${NATIVE_OAUTH_REDIRECT_SCHEME}:${NATIVE_OAUTH_REDIRECT_PATH}`;

export type NativeOAuthOutcome = 'code' | 'cancelled' | 'error';

/** The OAuth result the Android wrapper sends back to the page through the bridge reply channel. */
export interface NativeOAuthRedirectResult {
  outcome: NativeOAuthOutcome;
  code?: string;
  state?: string;
  error?: string;
}

/**
 * The redirect URI the provider should return to: the wrapper's custom scheme inside the
 * Android app, or the page URL in a browser. One provider per file calls this; PKCE is unchanged.
 */
export function resolveOAuthRedirectUri(webRedirectUri: string, isNativeHost: boolean): string {
  return isNativeHost ? NATIVE_OAUTH_REDIRECT_URI : webRedirectUri;
}
