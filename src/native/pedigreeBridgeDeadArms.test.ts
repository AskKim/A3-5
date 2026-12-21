/**
 * Pedigree — Native Bridge failure-arm tests
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Each case drives a native channel into failure and asserts both what the caller receives and the
 * diagnostic the bridge records, so an arm that stops reporting fails here rather than passing on
 * its return value alone.
 */

import { describe, it, expect, afterEach, vi } from 'vitest';
import { createPedigreeBridge, type PedigreeBridge } from './pedigreeBridge';
import {
  androidWindow,
  installDom,
  iosWindow,
  webWindow,
} from './__tests__/pedigreeBridgeDomFixture';

type DiagnosticEvent = { level: string; code: string; message: string };

function codes(bridge: PedigreeBridge): string[] {
  return (bridge.getDiagnosticEvents() as DiagnosticEvent[]).map((event) => event.code);
}

const snapshot = {
  snapshotId: 'snap-1',
  createdAt: '2026-12-02T00:00:00.000Z',
  format: 'json' as const,
  bytes: new Uint8Array([1, 2, 3]),
};

describe('PedigreeBridge reporting arms', () => {
  let bridge: PedigreeBridge | null = null;

  afterEach(() => {
    bridge?.destroy();
    bridge = null;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('records BACK_HANDLER_ERROR when a back handler throws and keeps looking', async () => {
    installDom(androidWindow(vi.fn(() => {})), { anchorTagsOnly: true });
    bridge = createPedigreeBridge();
    const laterHandler = vi.fn(async () => true);
    bridge.registerBackHandler(laterHandler, 0);
    bridge.registerBackHandler(async () => {
      throw new Error('handler exploded');
    }, 0);

    await expect(bridge.dispatchBackPress()).resolves.toBe(true);

    expect(laterHandler).toHaveBeenCalledTimes(1);
    const events = bridge.getDiagnosticEvents() as DiagnosticEvent[];
    const recorded = events.find((event) => event.code === 'BACK_HANDLER_ERROR');
    expect(recorded?.message).toBe('handler exploded');
    expect(recorded?.level).toBe('error');
  });

  it('reports ANDROID_BINARY_EXPORT_FAILED and returns the error when the Android channel throws', async () => {
    installDom(androidWindow(vi.fn(() => {
      throw new Error('WebMessageListener detached');
    })), { anchorTagsOnly: true });
    bridge = createPedigreeBridge();

    const result = await bridge.exportOrShareBinary({
      filename: 'records.csv',
      mimeType: 'text/csv',
      mode: 'save',
      bytes: new Uint8Array([1, 2]),
    });

    expect(result).toEqual({
      ok: false,
      handledBy: 'error',
      error: 'WebMessageListener detached',
    });
    expect(codes(bridge)).toContain('ANDROID_BINARY_EXPORT_FAILED');
  });

  it('reports IOS_BINARY_EXPORT_FAILED and returns the error when the iOS handler throws', async () => {
    installDom(iosWindow(vi.fn(() => {
      throw new Error('message handler gone');
    })), { anchorTagsOnly: true });
    bridge = createPedigreeBridge();

    const result = await bridge.exportOrShareBinary({
      filename: 'records.csv',
      mimeType: 'text/csv',
      mode: 'share',
      bytes: new Uint8Array([1, 2]),
    });

    expect(result).toEqual({ ok: false, handledBy: 'error', error: 'message handler gone' });
    expect(codes(bridge)).toContain('IOS_BINARY_EXPORT_FAILED');
  });

  it('records WEB_SHARE_FALLBACK and still downloads when navigator.share rejects', async () => {
    installDom(webWindow('https://example.org'), { anchorTagsOnly: true });
    vi.stubGlobal('navigator', {
      share: vi.fn(async () => {
        throw new Error('share sheet failed');
      }),
      canShare: vi.fn(() => true),
    });
    bridge = createPedigreeBridge();

    const result = await bridge.exportOrShareBinary({
      filename: 'records.csv',
      mimeType: 'text/csv',
      mode: 'share',
      bytes: new Uint8Array([1, 2, 3]),
    });

    expect(result).toEqual({ ok: true, handledBy: 'web-download' });
    expect(codes(bridge)).toContain('WEB_SHARE_FALLBACK');
  });

  it('reports SYNC_SNAPSHOT_FAILED when the Android vault channel throws', async () => {
    installDom(androidWindow(vi.fn(() => {
      throw new Error('vault channel closed');
    })), { anchorTagsOnly: true });
    bridge = createPedigreeBridge();

    await expect(bridge.syncBackupSnapshotToNative(snapshot)).resolves.toBe(false);
    expect(codes(bridge)).toContain('SYNC_SNAPSHOT_FAILED');
  });

  it('reports IOS_SYNC_SNAPSHOT_FAILED when the iOS handler throws', async () => {
    installDom(iosWindow(vi.fn(() => {
      throw new Error('vault handler closed');
    })), { anchorTagsOnly: true });
    bridge = createPedigreeBridge();

    await expect(bridge.syncBackupSnapshotToNative(snapshot)).resolves.toBe(false);
    expect(codes(bridge)).toContain('IOS_SYNC_SNAPSHOT_FAILED');
  });

  it('reports ANDROID_POST_MESSAGE_FAILED when a control envelope cannot be posted', () => {
    installDom(androidWindow(vi.fn(() => {
      throw new Error('postMessage unavailable');
    })), { anchorTagsOnly: true });
    bridge = createPedigreeBridge();

    expect(bridge.requestPrint({ title: 'Records' })).toBe(false);
    expect(codes(bridge)).toContain('ANDROID_POST_MESSAGE_FAILED');
  });

  it('reports IOS_POST_MESSAGE_FAILED when a control envelope cannot be posted', () => {
    installDom(iosWindow(vi.fn(() => {
      throw new Error('wk handler unavailable');
    })), { anchorTagsOnly: true });
    bridge = createPedigreeBridge();

    expect(bridge.requestPrint({ title: 'Records' })).toBe(false);
    expect(codes(bridge)).toContain('IOS_POST_MESSAGE_FAILED');
  });
});
