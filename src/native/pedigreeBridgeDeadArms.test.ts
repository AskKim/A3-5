/**
 * Pedigree — Native Bridge failure-arm tests
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Each case drives a native channel into failure and asserts both what the caller receives and the
 * diagnostic the bridge records, so an arm that stops reporting fails here rather than passing on
 * its return value alone.
 */

import { describe, it, expect, afterEach, vi } from 'vitest';
import { ANDROID_ASSET_ORIGIN, createPedigreeBridge, type PedigreeBridge } from './pedigreeBridge';

type DiagnosticEvent = { level: string; code: string; message: string };

function setupWindow(origin: string): Record<string, unknown> {
  const win: Record<string, unknown> = {
    location: { origin, href: origin + '/' },
    print: vi.fn(),
  };
  const doc = {
    body: { appendChild: vi.fn(), removeChild: vi.fn() },
    createElement: vi.fn(() => ({
      href: '',
      target: '',
      rel: '',
      download: '',
      style: { display: '' },
      click: vi.fn(),
    })),
  };
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', doc);
  return win;
}

function setupAndroid(postMessage: (message: unknown) => void): Record<string, unknown> {
  const win = setupWindow(ANDROID_ASSET_ORIGIN);
  win.pedigreeNative = {
    postMessage: vi.fn(postMessage),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  return win;
}

function setupIos(postMessage: (message: unknown) => void): Record<string, unknown> {
  const win = setupWindow('capacitor://localhost');
  win.webkit = { messageHandlers: { pedigreeNative: { postMessage: vi.fn(postMessage) } } };
  return win;
}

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
    setupAndroid(() => {});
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
    setupAndroid(() => {
      throw new Error('WebMessageListener detached');
    });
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
    setupIos(() => {
      throw new Error('message handler gone');
    });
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
    setupWindow('https://example.org');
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
    setupAndroid(() => {
      throw new Error('vault channel closed');
    });
    bridge = createPedigreeBridge();

    await expect(bridge.syncBackupSnapshotToNative(snapshot)).resolves.toBe(false);
    expect(codes(bridge)).toContain('SYNC_SNAPSHOT_FAILED');
  });

  it('reports IOS_SYNC_SNAPSHOT_FAILED when the iOS handler throws', async () => {
    setupIos(() => {
      throw new Error('vault handler closed');
    });
    bridge = createPedigreeBridge();

    await expect(bridge.syncBackupSnapshotToNative(snapshot)).resolves.toBe(false);
    expect(codes(bridge)).toContain('IOS_SYNC_SNAPSHOT_FAILED');
  });

  it('reports ANDROID_POST_MESSAGE_FAILED when a control envelope cannot be posted', () => {
    setupAndroid(() => {
      throw new Error('postMessage unavailable');
    });
    bridge = createPedigreeBridge();

    expect(bridge.requestPrint({ title: 'Records' })).toBe(false);
    expect(codes(bridge)).toContain('ANDROID_POST_MESSAGE_FAILED');
  });

  it('reports IOS_POST_MESSAGE_FAILED when a control envelope cannot be posted', () => {
    setupIos(() => {
      throw new Error('wk handler unavailable');
    });
    bridge = createPedigreeBridge();

    expect(bridge.requestPrint({ title: 'Records' })).toBe(false);
    expect(codes(bridge)).toContain('IOS_POST_MESSAGE_FAILED');
  });
});
