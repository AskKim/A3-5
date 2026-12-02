/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The runtime workspace's fourteen-signal browser matrix, asserted on the pure builder so the rows,
 * their order, their labels and both sides of every fallback are pinned without a DOM.
 */

import { describe, expect, it } from 'vitest';
import { buildBrowserMatrixEntries } from '../development/runtimeBrowserMatrix';

function signals(overrides: Record<string, boolean> = {}) {
  const base = {
    wasmSupported: true,
    opfsSupported: true,
    moduleWorkerSupported: true,
    workerRuntimeDisabled: false,
    directoryPickerSupported: true,
    clipboardWriteSupported: true,
    webShareFilesSupported: true,
    webpEncodeSupported: true,
    createImageBitmapSupported: true,
  };
  return { ...base, ...overrides };
}

function build(overrides: Record<string, boolean> = {}, extra: Record<string, unknown> = {}) {
  return buildBrowserMatrixEntries({
    activeBrowserCompat: { signals: signals(overrides) },
    persistStorageSupported: true,
    storageStatus: { persisted: true },
    liveResourceSnapshot: {
      counts: { idbConnections: 0, idbTransactions: 0, broadcastChannels: 0, pendingWebLocks: 0, activeForegroundTransferLeases: 0 },
      activeOpfsHandles: 0,
      activeTmpFiles: [],
      tabId: 'tab-1',
      lsProbe: { available: true, writable: true },
      hasSessionStorage: true,
      hasBroadcastChannel: true,
      hasWebLocks: true,
      isStandalone: true,
    },
    platformBridge: { getCapabilities: () => ({ hasNativeBridge: false }), shellType: 'browser' },
    ...(extra as object),
  } as never);
}

describe('buildBrowserMatrixEntries', () => {
  it('renders the same fourteen signals in the same order', () => {
    const rows = build();
    expect(rows.map((r) => r.id)).toEqual([
      'wasm', 'opfs', 'worker', 'dirPicker', 'persist', 'broadcast', 'locks',
      'ls', 'ss', 'clipboard', 'share', 'webp', 'bitmap', 'pwa',
    ]);
    expect(rows.map((r) => r.label)).toEqual([
      'WebAssembly (SQLite)', 'OPFS Private FS', 'Module Web Workers', 'Folder Sync Picker',
      'Persistent Storage', 'BroadcastChannel', 'Web Locks API', 'localStorage R/W',
      'sessionStorage', 'Async Clipboard', 'Web Share (Files)', 'WebP Canvas Encode',
      'createImageBitmap', 'Standalone PWA Mode',
    ]);
  });

  it('reports every signal as supported when the probes all pass', () => {
    expect(build().every((r) => r.supported)).toBe(true);
    expect(build().map((r) => r.detail)).toContain('SQLite WASM engine');
  });

  it('falls back per signal, keeping the row order and the labels', () => {
    const rows = build({ wasmSupported: false, opfsSupported: false, webpEncodeSupported: false });
    expect(rows).toHaveLength(14);
    expect(rows[0]).toMatchObject({ supported: false, detail: 'JSON IDB fallback' });
    expect(rows[1]).toMatchObject({ supported: false, detail: 'IDB vault fallback' });
    expect(rows[11]).toMatchObject({ supported: false, detail: 'JPEG fallback' });
    expect(build({ workerRuntimeDisabled: true })[2].detail).toBe('Fallback active');
  });
});
