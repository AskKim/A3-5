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

