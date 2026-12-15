/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The OAuth redirect port is the seam between the native bridge and the workspace hooks. These
 * tests pin that the port forwards one subscriber to the bridge and returns its unsubscribe.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { pedigreeBridge } from '../../../native/pedigreeBridge';
import { subscribeOAuthRedirect, type NativeOAuthRedirectResult } from '../oauthRedirect';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('oauthRedirect port', () => {
  it('forwards a subscription to the bridge and returns its unsubscribe', () => {
    const results: NativeOAuthRedirectResult[] = [];
    const emitRef: { current: ((result: NativeOAuthRedirectResult) => void) | null } = {
      current: null,
    };
    const spy = vi.spyOn(pedigreeBridge, 'onOAuthResult').mockImplementation((listener) => {
      emitRef.current = listener;
      return () => {
        emitRef.current = null;
      };
    });

    const stop = subscribeOAuthRedirect((result) => results.push(result));
    emitRef.current?.({ outcome: 'cancelled', state: 'cpcal_1', error: 'access_denied' });
    expect(results).toEqual([{ outcome: 'cancelled', state: 'cpcal_1', error: 'access_denied' }]);
    stop();
    expect(emitRef.current).toBeNull();
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
