/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Creates the shared native bridge and lets the app listen for a wrapper's sign-in redirect result.
 * PART 2 — FOR AI / DEVELOPERS: Factory, singleton (`pedigreeBridge`) and `subscribeOAuthRedirect` for `PedigreeBridge`.
 */

import { PedigreeBridge } from './bridge';
import type { NativeOAuthRedirectResult } from './shared';

export function createPedigreeBridge(): PedigreeBridge {
  return new PedigreeBridge();
}

export const pedigreeBridge = createPedigreeBridge();

/** App-port facade: subscribes to a wrapper's `OAUTH_RESULT` (Android or desktop) through the shared bridge. */
export function subscribeOAuthRedirect(
  listener: (result: NativeOAuthRedirectResult) => void
): () => void {
  return pedigreeBridge.onOAuthResult(listener);
}

