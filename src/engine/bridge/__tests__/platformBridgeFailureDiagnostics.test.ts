/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Row 8 of `handoff-error-logging`: the engine bridge's behaviour-changing catches.
 *
 * `PlatformBridge` keeps its capability probes silent on purpose — a missing OPFS or share API is a
 * normal environment, not a failure. The three catches that change behaviour used to return `false`
 * or swallow silently, so a desktop host that refused a URL, an Android shell that threw on post and
 * a teardown listener that threw all looked identical to "not supported". Each now records a
 * diagnostic through the bridge's own channel (an `@engine` module may not import `crashLogger`).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPlatformBridge } from '../platformBridge';

describe('PlatformBridge failure diagnostics', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('records OPEN_EXTERNAL_URL_FAILED when the desktop host throws', async () => {
    vi.stubGlobal('electronAPI', {
      openExternal: vi.fn(async () => {
        throw new Error('shell refused to open the URL');
      }),
    });
    const bridge = createPlatformBridge();

    await expect(bridge.openExternalUrl('https://example.org/report')).resolves.toBe(false);

    expect(bridge.getDiagnostics()).toContainEqual(
      expect.objectContaining({
        level: 'warn',
        code: 'OPEN_EXTERNAL_URL_FAILED',
        message: 'Desktop host threw while opening an external URL',
      })
    );
    bridge.destroy();
  });

  it('records ANDROID_BRIDGE_POST_FAILED when the Android shell throws on post', async () => {
    vi.stubGlobal('AndroidBridge', {
      postMessage: vi.fn(() => {
        throw new TypeError('native bridge unavailable');
      }),
    });
    const bridge = createPlatformBridge();

    await expect(bridge.openExternalUrl('https://example.org/report')).resolves.toBe(false);

    expect(bridge.getDiagnostics()).toContainEqual(
      expect.objectContaining({
        level: 'warn',
        code: 'ANDROID_BRIDGE_POST_FAILED',
      })
    );
    bridge.destroy();
  });

  it('records HOST_TEARDOWN_FAILED when the desktop back-handler unsubscribe throws', () => {
    vi.stubGlobal('electronAPI', {
      onBackPressed: vi.fn(() => () => {
        throw new Error('listener already detached');
      }),
    });
    const bridge = createPlatformBridge();
    bridge.registerBackHandler(() => true);

    bridge.destroy();

    expect(bridge.getDiagnostics()).toContainEqual(
      expect.objectContaining({
        level: 'warn',
        code: 'HOST_TEARDOWN_FAILED',
      })
    );
  });
});
