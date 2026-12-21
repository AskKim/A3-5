/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Row M8 A6 of the coverage sweep: the reachable dark arms of `src/native/pedigreeBridge.ts`.
 * The real bridge is never mocked. Stand-ins sit only at the web-platform edge (window, document,
 * URL, navigator, btoa, File, SharedArrayBuffer) or at the native host object the bridge posts to.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import type { IPlatformBridge, PlatformCapabilities } from '../../engine/bridge';
import {
  ANDROID_ASSET_ORIGIN,
  createPedigreeBridge,
  createPedigreeBridgePlatformAdapter,
  MAX_INCOMING_BASE64_CHARS,
  pedigreeBridge,
  subscribeOAuthRedirect,
  type PedigreeBridge,
} from '../pedigreeBridge';

type AdapterFullSurface = IPlatformBridge & {
  openExternalUrl: NonNullable<IPlatformBridge['openExternalUrl']>;
  invokeStorageBridge: NonNullable<IPlatformBridge['invokeStorageBridge']>;
  getDiagnosticEvents: NonNullable<IPlatformBridge['getDiagnosticEvents']>;
  openDevPanel: NonNullable<IPlatformBridge['openDevPanel']>;
  onDiagnostic: NonNullable<IPlatformBridge['onDiagnostic']>;
};

const asAdapter = (adapter: IPlatformBridge): AdapterFullSurface => adapter as AdapterFullSurface;

interface FakeAnchor {
  href: string;
  target: string;
  rel: string;
  download: string;
  style: { display: string };
  click: ReturnType<typeof vi.fn>;
}

interface AndroidHost {
  postMessage: ReturnType<typeof vi.fn>;
  addEventListener?: ReturnType<typeof vi.fn>;
  removeEventListener?: ReturnType<typeof vi.fn>;
  onmessage?: ((event: unknown) => void) | null;
}

interface FakeWindow {
  location?: { origin: string; href: string };
  print?: ReturnType<typeof vi.fn>;
  pedigreeNative?: AndroidHost;
  webkit?: { messageHandlers: { pedigreeNative: { postMessage: ReturnType<typeof vi.fn> } } };
  __pedigreeBridgeReceive?: (message: unknown) => void;
}

function webWindow(origin = 'https://example.test'): FakeWindow {
  return { location: { origin, href: origin + '/' }, print: vi.fn() };
}

function androidWindow(postMessage: ReturnType<typeof vi.fn>): FakeWindow {
  const win = webWindow(ANDROID_ASSET_ORIGIN);
  win.pedigreeNative = { postMessage, addEventListener: vi.fn(), removeEventListener: vi.fn() };
  return win;
}

function iosWindow(postMessage: ReturnType<typeof vi.fn>): FakeWindow {
  const win = webWindow('capacitor://localhost');
  win.webkit = { messageHandlers: { pedigreeNative: { postMessage } } };
  return win;
}

function installDom(
  win: FakeWindow,
  options: { document?: unknown; withUrl?: boolean } = {}
): { anchors: FakeAnchor[]; doc: Record<string, unknown> | undefined; revoke: ReturnType<typeof vi.fn> } {
  const anchors: FakeAnchor[] = [];
  const revoke = vi.fn();
  const doc = {
    body: { appendChild: vi.fn(), removeChild: vi.fn() },
    createElement: vi.fn(() => {
      const anchor: FakeAnchor = {
        href: '',
        target: '',
        rel: '',
        download: '',
        style: { display: '' },
        click: vi.fn(),
      };
      anchors.push(anchor);
      return anchor;
    }),
  };
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', 'document' in options ? options.document : doc);
  if (options.withUrl !== false) {
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:pedigree'),
      revokeObjectURL: revoke,
    });
  }
  return {
    anchors,
    doc: 'document' in options ? (options.document as Record<string, unknown> | undefined) : doc,
    revoke,
  };
}

function envelopes(post: ReturnType<typeof vi.fn>): Array<Record<string, unknown>> {
  return post.mock.calls
    .map((call) => call[0])
    .filter((arg): arg is string => typeof arg === 'string')
    .map((raw) => JSON.parse(raw) as Record<string, unknown>);
}

function caps(overrides: Partial<PlatformCapabilities> = {}): PlatformCapabilities {
  return {
    shell: 'web-browser',
    hasNativeBridge: false,
    hasPersistentStorage: false,
    requiresIosStorageBridge: false,
    supportsOpfs: false,
    supportsIndexedDb: true,
    supportsWebSqlite: true,
    supportsWebWorkers: true,
    canPrintDirect: false,
    canShareBinary: false,
    canAccessFileSystem: false,
    hasHardwareBackNavigation: false,
    hasNfc: false,
    ...overrides,
  };
}

function baseBridge(overrides: Partial<IPlatformBridge> = {}): IPlatformBridge {
  const capabilities = caps();
  return {
    shellType: 'web-browser',
    detectCapabilities: vi.fn(async () => capabilities),
    getCapabilities: vi.fn(() => capabilities),
    exportBinary: vi.fn(async () => ({ ok: true, handledBy: 'web-download' as const })),
    printDocument: vi.fn(async () => true),
    openExternalUrl: vi.fn(async () => true),
    registerBackHandler: vi.fn(() => () => {}),
    invokeStorageBridge: vi.fn(async () => ({ ok: true })),
    logDiagnostic: vi.fn(),
    getDiagnosticEvents: vi.fn(() => []),
    onDiagnostic: vi.fn(() => () => {}),
    openDevPanel: vi.fn(() => true),
    getContainerInfo: vi.fn(async () => null),
    ...overrides,
  };
}

const diagnostics = (bridge: PedigreeBridge): Array<{ level: string; code: string; message: string }> =>
  bridge.getDiagnosticEvents();

async function flushMicrotasks(): Promise<void> {
  for (let i = 0; i < 6; i += 1) await Promise.resolve();
}

describe('PedigreeBridge reachable dark arms', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('answers an absent window and missing browser APIs without throwing', async () => {
    vi.stubGlobal('window', undefined);
    vi.stubGlobal('document', undefined);
    const bare = createPedigreeBridge();
    expect(bare.openExternalUrl('https://example.test/x')).toBe(false);
    await expect(
      bare.exportOrShareBinary({
        filename: 'herd.csv',
        mimeType: 'text/csv',
        mode: 'save',
        bytes: new Uint8Array([1]),
      })
    ).resolves.toEqual({
      ok: false,
      handledBy: 'error',
      error: 'Browser download APIs unavailable',
    });
    bare.destroy();

    installDom(webWindow(), { document: undefined });
    const windowNoDoc = createPedigreeBridge();
    expect(windowNoDoc.openExternalUrl('https://example.test/x')).toBe(false);
    windowNoDoc.destroy();
  });

  it('clicks anchors without a document body for a link and a browser download', async () => {
    const win = webWindow();
    vi.stubGlobal('window', win);
    const anchors: FakeAnchor[] = [];
    const doc = {
      body: null,
      createElement: vi.fn(() => {
        const anchor: FakeAnchor = {
          href: '',
          target: '',
          rel: '',
          download: '',
          style: { display: '' },
          click: vi.fn(),
        };
        anchors.push(anchor);
        return anchor;
      }),
    };
    vi.stubGlobal('document', doc);
    const revoke = vi.fn();

    const bridge = createPedigreeBridge();
    expect(bridge.openExternalUrl('https://example.test/doc')).toBe(true);
    expect(anchors[0].click).toHaveBeenCalledTimes(1);

    vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:no-body'), revokeObjectURL: revoke });
    await expect(
      bridge.exportOrShareBinary({
        filename: 'herd.csv',
        mimeType: 'text/csv',
        mode: 'save',
        bytes: new Uint8Array([1, 2]),
      })
    ).resolves.toEqual({ ok: true, handledBy: 'web-download' });
    expect(anchors[1].download).toBe('herd.csv');
    expect(anchors[1].click).toHaveBeenCalledTimes(1);
    bridge.destroy();
    expect(revoke).toHaveBeenCalledWith('blob:no-body');
  });

  it('reports a browser download failure for an Error and for a non-Error throw', async () => {
    const win = webWindow();
    vi.stubGlobal('window', win);
    vi.stubGlobal('document', {
      body: { appendChild: vi.fn(), removeChild: vi.fn() },
      createElement: vi.fn(() => ({
        href: '',
        target: '',
        rel: '',
        download: '',
        style: { display: '' },
        click: vi.fn(),
      })),
    });

    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => {
        throw new Error('object url refused');
      }),
      revokeObjectURL: vi.fn(),
    });
    const bridge = createPedigreeBridge();
    await expect(
      bridge.exportOrShareBinary({
        filename: 'herd.csv',
        mimeType: 'text/csv',
        mode: 'save',
        bytes: new Uint8Array([1]),
      })
    ).resolves.toEqual({ ok: false, handledBy: 'error', error: 'object url refused' });

    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => {
        throw 'raw download failure';
      }),
      revokeObjectURL: vi.fn(),
    });
    await expect(
      bridge.exportOrShareBinary({
        filename: 'herd.csv',
        mimeType: 'text/csv',
        mode: 'save',
        bytes: new Uint8Array([1]),
      })
    ).resolves.toEqual({ ok: false, handledBy: 'error', error: 'Browser download failed' });
    bridge.destroy();
  });

  it('shares a binary through the Web Share API when the browser accepts it', async () => {
    vi.stubGlobal('window', webWindow());
    class FakeFile {
      constructor(
        public parts: unknown[],
        public name: string,
        public options?: { type?: string }
      ) {}
    }
    vi.stubGlobal('File', FakeFile);
    const share = vi.fn(async () => undefined);
    vi.stubGlobal('navigator', { share, canShare: () => true });
    const bridge = createPedigreeBridge();

    await expect(
      bridge.exportOrShareBinary({
        filename: 'herd.csv',
        mimeType: 'text/csv',
        mode: 'share',
        bytes: new Uint8Array([3, 4]),
      })
    ).resolves.toEqual({ ok: true, handledBy: 'web-share' });
    expect(share).toHaveBeenCalledTimes(1);
    const shared = (share.mock.calls[0] as unknown[])[0] as {
      files: FakeFile[];
      title: string;
    };
    expect(shared.title).toBe('herd.csv');
    expect(shared.files[0].name).toBe('herd.csv');
    expect(shared.files[0].options).toEqual({ type: 'text/csv' });
    bridge.destroy();
  });

  it('copies a Uint8Array backed by a non-ArrayBuffer store before posting to Android', async () => {
    const post = vi.fn();
    vi.stubGlobal('window', androidWindow(post));
    const bridge = createPedigreeBridge();
    const backing = new SharedArrayBuffer(3);
    const bytes = new Uint8Array(backing);
    bytes.set([5, 6, 7]);

    await expect(
      bridge.exportOrShareBinary({
        filename: 'herd.bin',
        mimeType: 'application/octet-stream',
        mode: 'save',
        bytes,
      })
    ).resolves.toEqual({ ok: true, handledBy: 'android' });

    const binary = post.mock.calls[1][0] as ArrayBuffer;
    expect(binary).toBeInstanceOf(ArrayBuffer);
    expect(Array.from(new Uint8Array(binary))).toEqual([5, 6, 7]);
    bridge.destroy();
  });

  it('encodes the payload with the pure encoder even when the WebView has no btoa', async () => {
    const post = vi.fn();
    vi.stubGlobal('window', iosWindow(post));
    vi.stubGlobal('btoa', undefined);
    const bridge = createPedigreeBridge();

    await expect(
      bridge.exportOrShareBinary({
        filename: 'herd.json',
        mimeType: 'application/json',
        mode: 'save',
        bytes: new Uint8Array([1, 2]),
      })
    ).resolves.toEqual({ ok: true, handledBy: 'ios' });
    const sent = post.mock.calls[0][0] as { payload: { base64Data: string } };
    expect(sent.payload.base64Data).toBe('AQI=');
    bridge.destroy();
  });

  it('reports the fallback message when a native bridge method throws a non-Error', async () => {
    const androidPost = vi.fn(() => {
      throw 'raw android failure';
    });
    vi.stubGlobal('window', androidWindow(androidPost));
    const android = createPedigreeBridge();

    await expect(
      android.exportOrShareBinary({
        filename: 'herd.csv',
        mimeType: 'text/csv',
        mode: 'save',
        bytes: new Uint8Array([1]),
      })
    ).resolves.toEqual({
      ok: false,
      handledBy: 'error',
      error: 'Failed to stream binary to Android',
    });
    expect(diagnostics(android)).toContainEqual(
      expect.objectContaining({
        level: 'error',
        code: 'ANDROID_BINARY_EXPORT_FAILED',
        message: 'Failed to stream binary to Android',
      })
    );

    await expect(
      android.syncBackupSnapshotToNative({
        snapshotId: 'snap-a',
        createdAt: '2026-01-01T00:00:00.000Z',
        format: 'json',
        bytes: new Uint8Array([1]),
      })
    ).resolves.toBe(false);
    expect(diagnostics(android)).toContainEqual(
      expect.objectContaining({
        code: 'SYNC_SNAPSHOT_FAILED',
        message: 'Failed to sync snapshot to Android vault',
      })
    );

    expect(android.requestPrint({ title: 'Herd' })).toBe(false);
    expect(diagnostics(android)).toContainEqual(
      expect.objectContaining({
        code: 'ANDROID_POST_MESSAGE_FAILED',
        message: 'Failed posting message to Android',
      })
    );
    android.destroy();

    const iosPost = vi.fn(() => {
      throw 'raw ios failure';
    });
    vi.stubGlobal('window', iosWindow(iosPost));
    const ios = createPedigreeBridge();

    await expect(
      ios.exportOrShareBinary({
        filename: 'herd.csv',
        mimeType: 'text/csv',
        mode: 'share',
        bytes: new Uint8Array([1]),
      })
    ).resolves.toEqual({
      ok: false,
      handledBy: 'error',
      error: 'Failed to send binary to iOS',
    });
    expect(diagnostics(ios)).toContainEqual(
      expect.objectContaining({
        code: 'IOS_BINARY_EXPORT_FAILED',
        message: 'Failed to send binary to iOS',
      })
    );

    await expect(
      ios.syncBackupSnapshotToNative({
        snapshotId: 'snap-i',
        createdAt: '2026-01-01T00:00:00.000Z',
        format: 'json',
        bytes: new Uint8Array([1]),
      })
    ).resolves.toBe(false);
    expect(diagnostics(ios)).toContainEqual(
      expect.objectContaining({
        code: 'IOS_SYNC_SNAPSHOT_FAILED',
        message: 'Failed to sync snapshot to iOS',
      })
    );

    expect(ios.requestPrint({ title: 'Herd' })).toBe(false);
    expect(diagnostics(ios)).toContainEqual(
      expect.objectContaining({
        code: 'IOS_POST_MESSAGE_FAILED',
        message: 'Failed posting message to iOS',
      })
    );
    ios.destroy();
  });

  it('uses the legacy Android envelope and empty metadata when the array buffer post fails', async () => {
    let calls = 0;
    const post = vi.fn(() => {
      calls += 1;
      if (calls === 2) throw new Error('array buffers unsupported');
    });
    vi.stubGlobal('window', androidWindow(post));
    const bridge = createPedigreeBridge();

    await expect(
      bridge.syncBackupSnapshotToNative({
        snapshotId: 'snap-fallback',
        createdAt: '2026-01-01T00:00:00.000Z',
        format: 'json',
        bytes: new Uint8Array([1, 2, 3]),
      })
    ).resolves.toBe(true);

    const sent = envelopes(post).filter((envelope) => envelope.type === 'SYNC_BACKUP_SNAPSHOT');
    expect(sent).toHaveLength(2);
    expect(sent[1].payload).toMatchObject({
      snapshotId: 'snap-fallback',
      base64Data: 'AQID',
      metadata: {},
    });
    bridge.destroy();
  });

  it('records a throwing non-Error back handler with its fallback message', async () => {
    vi.stubGlobal('window', webWindow());
    const bridge = createPedigreeBridge();
    bridge.registerBackHandler(() => {
      throw 'raw back failure';
    }, 1);

    await expect(bridge.dispatchBackPress()).resolves.toBe(false);
    expect(diagnostics(bridge)).toContainEqual(
      expect.objectContaining({
        level: 'error',
        code: 'BACK_HANDLER_ERROR',
        message: 'Back handler threw an error',
      })
    );
    bridge.destroy();
  });

  it('rejects a legacy message from a source window with no location', () => {
    const win: FakeWindow = {};
    vi.stubGlobal('window', win);
    const bridge = createPedigreeBridge();

    bridge.handleLegacyNativeMessage({ type: 'NOOP' }, win as unknown as Window);
    expect(diagnostics(bridge)).toContainEqual(
      expect.objectContaining({ level: 'warn', code: 'REJECTED_UNTRUSTED_SOURCE' })
    );
    bridge.destroy();
  });

  it('routes the installed legacy receiver to the validated entry point', async () => {
    const win = webWindow('https://example.test');
    vi.stubGlobal('window', win);
    const bridge = createPedigreeBridge();
    expect(typeof win.__pedigreeBridgeReceive).toBe('function');

    win.__pedigreeBridgeReceive?.({ type: 'NOOP' });
    expect(diagnostics(bridge)).toContainEqual(
      expect.objectContaining({ code: 'UNKNOWN_NATIVE_ENVELOPE' })
    );

    win.__pedigreeBridgeReceive?.('42');
    expect(diagnostics(bridge)).toContainEqual(
      expect.objectContaining({ code: 'MALFORMED_NATIVE_ENVELOPE' })
    );

    win.__pedigreeBridgeReceive?.({ type: 'NATIVE_BACK', requestId: 'back-web' });
    await flushMicrotasks();
    expect(bridge.isNativeWrapper()).toBe(false);
    expect(diagnostics(bridge).map((event) => event.code)).toEqual([
      'UNKNOWN_NATIVE_ENVELOPE',
      'MALFORMED_NATIVE_ENVELOPE',
    ]);
    bridge.destroy();
  });

  it('answers a container-info request with every optional field and falls back on bad ones', async () => {
    const post = vi.fn();
    vi.stubGlobal('window', androidWindow(post));
    const bridge = createPedigreeBridge();

    const requestId = (): string => {
      const last = envelopes(post)
        .filter((envelope) => envelope.type === 'GET_CONTAINER_INFO')
        .pop();
      return String(last?.requestId);
    };

    const zeroTimeout = bridge.getNativeContainerInfo(0);
    bridge.handleIncomingNativeMessage({
      type: 'CONTAINER_INFO_RESULT',
      requestId: requestId(),
      payload: {
        platform: 'ios',
        appVersion: '2.0.0',
        webViewPackage: 'com.google.android.webview',
        webViewVersion: '120.0.0.0',
        webViewMajorVersion: 120,
        opfsSupportedInWebView: true,
        origin: 'https://app.example.test',
        isDebugBuild: true,
        vaultSnapshotCount: 4,
        vaultTotalBytes: 2048,
        lastVaultBackupAt: '2026-01-01T00:00:00.000Z',
        appWebViewBytes: 1024,
      },
    });
    await expect(zeroTimeout).resolves.toEqual({
      platform: 'ios',
      appVersion: '2.0.0',
      webViewPackage: 'com.google.android.webview',
      webViewVersion: '120.0.0.0',
      webViewMajorVersion: 120,
      opfsSupportedInWebView: true,
      origin: 'https://app.example.test',
      isDebugBuild: true,
      vaultSnapshotCount: 4,
      vaultTotalBytes: 2048,
      lastVaultBackupAt: '2026-01-01T00:00:00.000Z',
      appWebViewBytes: 1024,
    });

    const withNullBackup = bridge.getNativeContainerInfo(0);
    bridge.handleIncomingNativeMessage({
      type: 'CONTAINER_INFO_RESULT',
      requestId: requestId(),
      payload: { platform: 'web', lastVaultBackupAt: null },
    });
    await expect(withNullBackup).resolves.toEqual({
      platform: 'web',
      lastVaultBackupAt: null,
    });

    const unknownPlatform = bridge.getNativeContainerInfo(0);
    bridge.handleIncomingNativeMessage({
      type: 'CONTAINER_INFO_RESULT',
      requestId: requestId(),
      payload: { platform: 'blackberry' },
    });
    await expect(unknownPlatform).resolves.toEqual({ platform: 'android' });

    const noPayload = bridge.getNativeContainerInfo(0);
    bridge.handleIncomingNativeMessage({
      type: 'CONTAINER_INFO_RESULT',
      requestId: requestId(),
    });
    await expect(noPayload).resolves.toEqual({ platform: 'android' });

    bridge.handleIncomingNativeMessage({
      type: 'CONTAINER_INFO_RESULT',
      requestId: 'unknown-request',
      payload: { platform: 'ios' },
    });
    expect(bridge.getDiagnosticEvents()).toEqual([]);
    bridge.destroy();
  });

  it('keeps reminder details empty and drops a native print payload when nothing is given', () => {
    const post = vi.fn();
    vi.stubGlobal('window', androidWindow(post));
    const bridge = createPedigreeBridge();

    expect(
      bridge.scheduleNativeReminders([
        { key: 'vaccine', title: 'Vaccine due', fireAtIso: '2026-01-01T00:00:00.000Z' },
      ])
    ).toBe(true);
    const schedule = envelopes(post).find((envelope) => envelope.type === 'SCHEDULE_REMINDERS');
    expect((schedule?.payload as { entries: unknown[] }).entries).toEqual([
      {
        key: 'vaccine',
        title: 'Vaccine due',
        detail: '',
        fireAtIso: '2026-01-01T00:00:00.000Z',
      },
    ]);

    expect(bridge.requestPrint()).toBe(true);
    expect(bridge.requestPrint({ title: '   ' })).toBe(true);
    const prints = envelopes(post).filter((envelope) => envelope.type === 'REQUEST_PRINT');
    expect(prints).toHaveLength(2);
    expect(prints[0]).not.toHaveProperty('payload');
    expect(prints[1]).not.toHaveProperty('payload');
    bridge.destroy();
  });

  it('reports reminder results with zero counts and info level when fields are missing', () => {
    const post = vi.fn();
    vi.stubGlobal('window', androidWindow(post));
    const bridge = createPedigreeBridge();

    bridge.handleIncomingNativeMessage({ type: 'SCHEDULE_REMINDERS_RESULT' });
    bridge.handleIncomingNativeMessage({
      type: 'SCHEDULE_REMINDERS_RESULT',
      payload: { scheduled: 'two', rejected: 'one' },
    });
    const reminders = diagnostics(bridge).filter(
      (event) => event.code === 'NATIVE_REMINDERS_SCHEDULED'
    );
    expect(reminders).toHaveLength(2);
    expect(reminders[0]).toMatchObject({
      level: 'info',
      message: 'Native reminders: 0 scheduled, 0 rejected',
    });
    expect(reminders[1]).toMatchObject({
      level: 'info',
      message: 'Native reminders: 0 scheduled, 0 rejected',
    });
    bridge.destroy();
  });

  it('rejects a malformed OAuth result, overlong fields and missing payloads', () => {
    const post = vi.fn();
    vi.stubGlobal('window', androidWindow(post));
    const bridge = createPedigreeBridge();

    bridge.handleIncomingNativeMessage({ type: 'OAUTH_RESULT' });
    bridge.handleIncomingNativeMessage({ type: 'OAUTH_RESULT', payload: { outcome: 'bogus' } });
    bridge.handleIncomingNativeMessage({
      type: 'OAUTH_RESULT',
      payload: { outcome: 'code', code: 'c'.repeat(4097) },
    });
    bridge.handleIncomingNativeMessage({
      type: 'OAUTH_RESULT',
      payload: { outcome: 'code', code: 'ok', state: 's'.repeat(513) },
    });
    bridge.handleIncomingNativeMessage({
      type: 'OAUTH_RESULT',
      payload: { outcome: 'error', error: 'e'.repeat(257) },
    });

    const rejected = diagnostics(bridge).filter((event) => event.code === 'OAUTH_RESULT_REJECTED');
    expect(rejected).toHaveLength(5);
    bridge.destroy();
  });

  it('normalizes incoming files, refuses oversized payloads and unsubscribes listeners', () => {
    const post = vi.fn();
    vi.stubGlobal('window', androidWindow(post));
    const bridge = createPedigreeBridge();
    const seen: Array<{ filename: string; sizeBytes?: number; base64Data?: string }> = [];
    const stopFirst = bridge.onIncomingFile((file) => seen.push(file));
    const stopSecond = bridge.onIncomingFile(() => {
      throw new Error('listener exploded');
    });
    stopSecond();

    bridge.handleIncomingNativeMessage({ type: 'OPEN_EXTERNAL_FILE' });
    expect(diagnostics(bridge).map((event) => event.code)).toEqual(['INCOMING_FILE_REJECTED']);

    bridge.handleIncomingNativeMessage({
      type: 'OPEN_EXTERNAL_FILE',
      payload: { filename: 'herd.json', sizeBytes: 12, base64Data: 'AAAA' },
    });
    expect(seen).toEqual([
      {
        filename: 'herd.json',
        mimeType: 'application/octet-stream',
        source: 'share',
        sizeBytes: 12,
        base64Data: 'AAAA',
      },
    ]);

    bridge.handleIncomingNativeMessage({
      type: 'OPEN_EXTERNAL_FILE',
      payload: { filename: 'negative.json', sizeBytes: -1 },
    });
    expect(seen[1]).toEqual({
      filename: 'negative.json',
      mimeType: 'application/octet-stream',
      source: 'share',
    });

    let huge = 'A';
    while (huge.length <= MAX_INCOMING_BASE64_CHARS) huge += huge;
    bridge.handleIncomingNativeMessage({
      type: 'OPEN_EXTERNAL_FILE',
      payload: { filename: 'huge.json', base64Data: huge },
    });
    expect(seen).toHaveLength(2);
    expect(diagnostics(bridge)).toContainEqual(
      expect.objectContaining({ level: 'warn', code: 'INCOMING_FILE_TOO_LARGE' })
    );
    stopFirst();
    bridge.handleIncomingNativeMessage({
      type: 'OPEN_EXTERNAL_FILE',
      payload: { filename: 'after-stop.json' },
    });
    expect(seen).toHaveLength(2);
    bridge.destroy();
  });

  it('attaches to an Android host without addEventListener and detaches its onmessage handler', () => {
    vi.stubGlobal('window', webWindow());
    const win = webWindow();
    const host: AndroidHost = { postMessage: vi.fn(), onmessage: null };
    win.pedigreeNative = host;
    vi.stubGlobal('window', win);

    const bridge = createPedigreeBridge();
    const handler = host.onmessage;
    expect(typeof handler).toBe('function');
    handler?.(null);
    expect(diagnostics(bridge)).toContainEqual(
      expect.objectContaining({ code: 'MALFORMED_NATIVE_ENVELOPE' })
    );
    bridge.destroy();
    expect(host.onmessage).toBeNull();

    const replacement = vi.fn();
    const second: AndroidHost = { postMessage: vi.fn(), onmessage: null };
    win.pedigreeNative = second;
    const bridge2 = createPedigreeBridge();
    second.onmessage = replacement;
    bridge2.destroy();
    expect(second.onmessage).toBe(replacement);
  });

  it('follows the shell-reported capabilities and maps web export errors when no base bridge answers', async () => {
    installDom(webWindow());
    const native = createPedigreeBridge();
    const base = baseBridge({
      shellType: 'desktop-electron',
      getCapabilities: vi.fn(() =>
        caps({
          shell: 'desktop-electron',
          hasNativeBridge: true,
          hasPersistentStorage: true,
          canPrintDirect: true,
          canShareBinary: true,
        })
      ),
    });
    const adapter = asAdapter(createPedigreeBridgePlatformAdapter(native, base));
    const merged = adapter.getCapabilities();
    expect(merged).toMatchObject({
      shell: 'desktop-electron',
      hasNativeBridge: true,
      hasPersistentStorage: true,
      canPrintDirect: true,
      canShareBinary: true,
      requiresIosStorageBridge: false,
      hasHardwareBackNavigation: false,
    });

    const falseBase = asAdapter(createPedigreeBridgePlatformAdapter(native, baseBridge()));
    expect(falseBase.getCapabilities()).toMatchObject({
      shell: 'web-browser',
      hasNativeBridge: false,
      hasPersistentStorage: false,
      canPrintDirect: false,
      canShareBinary: false,
    });

    vi.stubGlobal('document', undefined);
    const noBase = asAdapter(createPedigreeBridgePlatformAdapter(native));
    await expect(
      noBase.exportBinary({
        filename: 'herd.csv',
        mimeType: 'text/csv',
        mode: 'save',
        bytes: new Uint8Array([1]),
      })
    ).resolves.toEqual({
      ok: false,
      handledBy: 'error',
      error: 'Browser download APIs unavailable',
    });

    expect(noBase.getDiagnosticEvents()).toEqual([]);
    const seen: string[] = [];
    const unsubscribe = noBase.onDiagnostic((event) => seen.push(event.code));
    native.openExternalUrl('not a url');
    expect(seen).toEqual(['BLOCKED_MALFORMED_URL']);
    expect(noBase.getDiagnosticEvents().map((event) => event.code)).toEqual([
      'BLOCKED_MALFORMED_URL',
    ]);
    unsubscribe();
    native.destroy();
  });

  it('fills vault snapshot defaults on the native adapter when data, key and createdAt are absent', async () => {
    const post = vi.fn();
    vi.stubGlobal('window', androidWindow(post));
    const native = createPedigreeBridge();
    const adapter = asAdapter(createPedigreeBridgePlatformAdapter(native));

    await expect(
      adapter.invokeStorageBridge({
        action: 'vaultSnapshot',
        requestId: 'req-fallback',
        options: { createdAt: '2026-02-03T04:05:06.000Z' },
      })
    ).resolves.toEqual({ ok: true, requestId: 'req-fallback' });

    const snapshot = envelopes(post).find((envelope) => envelope.type === 'SYNC_BACKUP_SNAPSHOT');
    const payload = snapshot?.payload as Record<string, unknown>;
    expect(payload.snapshotId).toMatch(/^snapshot_\d+$/);
    expect(payload.createdAt).toBe('2026-02-03T04:05:06.000Z');
    expect(payload.format).toBe('json');
    expect(payload.byteLength).toBe(0);
    expect(payload.metadata).toEqual({});
    native.destroy();
  });

  it('caps the diagnostic ring at fifty events', () => {
    vi.stubGlobal('window', webWindow());
    const bridge = createPedigreeBridge();
    for (let i = 0; i < 51; i += 1) {
      expect(bridge.openExternalUrl('not a url')).toBe(false);
    }
    const events = diagnostics(bridge);
    expect(events).toHaveLength(50);
    expect(events.every((event) => event.code === 'BLOCKED_MALFORMED_URL')).toBe(true);
    bridge.destroy();
  });

  it('skips blob revocation on destroy when URL is gone', async () => {
    installDom(webWindow());
    const bridge = createPedigreeBridge();
    await expect(
      bridge.exportOrShareBinary({
        filename: 'herd.csv',
        mimeType: 'text/csv',
        mode: 'save',
        bytes: new Uint8Array([1]),
      })
    ).resolves.toEqual({ ok: true, handledBy: 'web-download' });

    vi.stubGlobal('URL', undefined);
    expect(() => bridge.destroy()).not.toThrow();
  });

  it('subscribes to OAuth redirect results through the module singleton facade', () => {
    const post = vi.fn();
    vi.stubGlobal('window', androidWindow(post));
    const seen: unknown[] = [];
    const stop = subscribeOAuthRedirect((result) => seen.push(result));

    pedigreeBridge.handleIncomingNativeMessage({
      type: 'OAUTH_RESULT',
      payload: { outcome: 'cancelled' },
    });
    expect(seen).toEqual([{ outcome: 'cancelled' }]);
    stop();

    pedigreeBridge.handleIncomingNativeMessage({
      type: 'OAUTH_RESULT',
      payload: { outcome: 'cancelled', error: 'access_denied' },
    });
    expect(seen).toHaveLength(1);
    expect(diagnostics(pedigreeBridge)).toContainEqual(
      expect.objectContaining({ code: 'NATIVE_OAUTH_RESULT_PARKED' })
    );
    pedigreeBridge.destroy();
  });
});
