/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The native shell boundary, driven through its exported surface: the Android and iOS channels a
 * print, export, vault, reminder or back-press takes, the browser fallbacks behind them, and the
 * `IPlatformBridge` adapter that the rest of the app consumes. Each case asserts what the caller
 * receives and, where it matters, the diagnostic the bridge records for a refused call.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import type { IPlatformBridge, PlatformCapabilities } from '../../engine/bridge';
import {
  ANDROID_ASSET_ORIGIN,
  createPedigreeBridge,
  createPedigreeBridgePlatformAdapter,
  type PedigreeBridge,
} from '../pedigreeBridge';

/**
 * The concrete adapter implements every optional member of `IPlatformBridge`; the interface keeps
 * them optional only because other shells may not. Narrowing here lets a test call the member it is
 * asserting instead of optional-chaining every call site.
 */
type AdapterFullSurface = IPlatformBridge & {
  openExternalUrl: NonNullable<IPlatformBridge['openExternalUrl']>;
  invokeStorageBridge: NonNullable<IPlatformBridge['invokeStorageBridge']>;
  getDiagnosticEvents: NonNullable<IPlatformBridge['getDiagnosticEvents']>;
  openDevPanel: NonNullable<IPlatformBridge['openDevPanel']>;
  onDiagnostic: NonNullable<IPlatformBridge['onDiagnostic']>;
};

const createAdapter = (
  ...args: Parameters<typeof createPedigreeBridgePlatformAdapter>
): AdapterFullSurface => createPedigreeBridgePlatformAdapter(...args) as AdapterFullSurface;

interface FakeAnchor {
  href: string;
  target: string;
  rel: string;
  download: string;
  style: { display: string };
  click: ReturnType<typeof vi.fn>;
}

interface FakeWindow {
  location: { origin: string; href: string };
  print?: ReturnType<typeof vi.fn>;
  pedigreeNative?: {
    postMessage: ReturnType<typeof vi.fn>;
    addEventListener?: ReturnType<typeof vi.fn>;
    removeEventListener?: ReturnType<typeof vi.fn>;
  };
  webkit?: { messageHandlers: { pedigreeNative: { postMessage: ReturnType<typeof vi.fn> } } };
  __pedigreeBridgeReceive?: unknown;
}

function webWindow(origin = 'https://example.test'): FakeWindow {
  return { location: { origin, href: origin + '/' }, print: vi.fn() };
}

function installDom(win: FakeWindow) {
  const anchors: FakeAnchor[] = [];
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
  vi.stubGlobal('document', doc);
  return { anchors, doc };
}

function installAndroid(postMessage: ReturnType<typeof vi.fn>): FakeWindow {
  const win = webWindow(ANDROID_ASSET_ORIGIN);
  win.pedigreeNative = { postMessage, addEventListener: vi.fn(), removeEventListener: vi.fn() };
  installDom(win);
  return win;
}

function installIos(postMessage: ReturnType<typeof vi.fn>): FakeWindow {
  const win = webWindow('capacitor://localhost');
  win.webkit = { messageHandlers: { pedigreeNative: { postMessage } } };
  installDom(win);
  return win;
}

function capabilities(overrides: Partial<PlatformCapabilities> = {}): PlatformCapabilities {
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

function fakeBase(overrides: Partial<IPlatformBridge> = {}): IPlatformBridge {
  const caps = capabilities();
  return {
    shellType: 'web-browser',
    detectCapabilities: vi.fn(async () => caps),
    getCapabilities: vi.fn(() => caps),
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

const sentEnvelopes = (post: ReturnType<typeof vi.fn>): Array<Record<string, unknown>> =>
  post.mock.calls
    .map((call) => call[0])
    .filter((arg): arg is string => typeof arg === 'string')
    .map((raw) => JSON.parse(raw) as Record<string, unknown>);

const diagnostics = (bridge: PedigreeBridge): string[] =>
  bridge.getDiagnosticEvents().map((event) => event.code);

describe('PedigreeBridge platform adapter', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('names the shell it is wrapped in, and falls back to the base shell', () => {
    installAndroid(vi.fn());
    expect(createAdapter(createPedigreeBridge()).shellType).toBe(
      'android-webview'
    );

    installIos(vi.fn());
    expect(createAdapter(createPedigreeBridge()).shellType).toBe(
      'ios-wkwebview'
    );

    installDom(webWindow());
    expect(createAdapter(createPedigreeBridge()).shellType).toBe(
      'web-browser'
    );
    expect(
      createAdapter(createPedigreeBridge(), fakeBase({ shellType: 'desktop-electron' }))
        .shellType
    ).toBe('desktop-electron');
  });

  it('merges the base capabilities with what the native shell provides', async () => {
    installAndroid(vi.fn());
    const adapter = createAdapter(
      createPedigreeBridge(),
      fakeBase({ shellType: 'web-browser' })
    );
    const detected = await adapter.detectCapabilities();
    expect(detected.shell).toBe('android-webview');
    expect(detected.hasNativeBridge).toBe(true);
    expect(detected.hasHardwareBackNavigation).toBe(true);
    expect(detected.requiresIosStorageBridge).toBe(false);

    installIos(vi.fn());
    const ios = createAdapter(createPedigreeBridge(), fakeBase());
    const iosCaps = ios.getCapabilities();
    expect(iosCaps.shell).toBe('ios-wkwebview');
    expect(iosCaps.requiresIosStorageBridge).toBe(true);
    expect(iosCaps.hasHardwareBackNavigation).toBe(false);
  });

  it('describes a browser session on its own when no base bridge is supplied', async () => {
    installDom(webWindow());
    const adapter = createAdapter(createPedigreeBridge());
    const caps = await adapter.detectCapabilities();
    expect(caps.shell).toBe('web-browser');
    expect(caps.hasNativeBridge).toBe(false);
    expect(caps.supportsOpfs).toBe(false);
    expect(caps.canPrintDirect).toBe(true);
    expect(adapter.getCapabilities().supportsWebSqlite).toBe(true);
  });

  it('maps the native export result onto the engine vocabulary, and delegates on web', async () => {
    const post = vi.fn();
    installAndroid(post);
    const native = createPedigreeBridge();
    const adapter = createAdapter(native, fakeBase());
    const result = await adapter.exportBinary({
      filename: 'herd.json',
      mimeType: 'application/json',
      mode: 'save',
      bytes: new Uint8Array([1, 2, 3]),
    });
    expect(result).toEqual({ ok: true, handledBy: 'native-android' });

    installIos(vi.fn());
    const ios = createAdapter(createPedigreeBridge(), fakeBase());
    await expect(
      ios.exportBinary({
        filename: 'herd.json',
        mimeType: 'application/json',
        mode: 'save',
        bytes: new Uint8Array([1]),
      })
    ).resolves.toEqual({ ok: true, handledBy: 'native-ios' });

    const base = fakeBase();
    installDom(webWindow());
    const web = createAdapter(createPedigreeBridge(), base);
    await expect(
      web.exportBinary({
        filename: 'herd.json',
        mimeType: 'application/json',
        mode: 'save',
        bytes: new Uint8Array([1]),
      })
    ).resolves.toEqual({ ok: true, handledBy: 'web-download' });
    expect(base.exportBinary).toHaveBeenCalledTimes(1);
  });

  it('routes printing, external links, back handlers and the dev panel to the native side', async () => {
    const post = vi.fn();
    installAndroid(post);
    const native = createPedigreeBridge();
    const adapter = createAdapter(native);
    expect(
      await adapter.printDocument({ title: 'Pedigree', htmlContent: '<p>x</p>' })
    ).toBe(true);
    expect(adapter.openExternalUrl('https://example.test/doc')).toBe(true);
    const handler = vi.fn(() => true);
    adapter.registerBackHandler(handler, 3);
    expect(await native.dispatchBackPress()).toBe(true);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(adapter.openDevPanel()).toBe(true);
  });

  it('delegates a web print, link and back handler to the base bridge', async () => {
    installDom(webWindow());
    const base = fakeBase();
    const adapter = createAdapter(createPedigreeBridge(), base);
    expect(await adapter.printDocument({ htmlContent: '<p>x</p>' })).toBe(true);
    expect(await adapter.openExternalUrl('https://example.test/a', 'help')).toBe(true);
    const unregister = adapter.registerBackHandler(() => false);
    expect(typeof unregister).toBe('function');
    expect(base.printDocument).toHaveBeenCalledTimes(1);
    expect(base.openExternalUrl).toHaveBeenCalledWith('https://example.test/a', 'help');
    expect(base.registerBackHandler).toHaveBeenCalledTimes(1);
  });

  it('falls back to the native link opener when the base bridge has none', () => {
    installAndroid(vi.fn());
    const base = fakeBase({ openExternalUrl: undefined });
    const adapter = createAdapter(createPedigreeBridge(), base);
    expect(adapter.openExternalUrl('https://example.test/x')).toBe(true);
  });

  it('turns a vault snapshot operation into the native backup call with sane defaults', async () => {
    const post = vi.fn();
    installAndroid(post);
    const native = createPedigreeBridge();
    const adapter = createAdapter(native);

    await expect(
      adapter.invokeStorageBridge({
        action: 'vaultSnapshot',
        key: 'vault_1',
        data: 'backup text',
        requestId: 'req-1',
      })
    ).resolves.toEqual({ ok: true, requestId: 'req-1' });

    const envelopes = sentEnvelopes(post);
    const snapshot = envelopes.find((envelope) => envelope.type === 'SYNC_BACKUP_SNAPSHOT');
    const payload = snapshot?.payload as Record<string, unknown>;
    expect(payload.snapshotId).toBe('vault_1');
    expect(payload.format).toBe('json');
    expect(payload.byteLength).toBe(11);
    expect(typeof payload.createdAt).toBe('string');

    post.mockClear();
    const bytes = new Uint8Array([9, 8]);
    await expect(
      adapter.invokeStorageBridge({
        action: 'vaultSnapshot',
        data: bytes,
        options: { snapshotId: 'snap-9', format: 'zip', metadata: { note: 'x' } },
      })
    ).resolves.toEqual({ ok: true, requestId: undefined });
    const typed = sentEnvelopes(post).find((envelope) => envelope.type === 'SYNC_BACKUP_SNAPSHOT');
    expect((typed?.payload as Record<string, unknown>).format).toBe('zip');
    expect((typed?.payload as Record<string, unknown>).metadata).toEqual({ note: 'x' });
  });

  it('delegates a non-vault storage operation, and refuses when no native storage bridge exists', async () => {
    installDom(webWindow());
    const base = fakeBase();
    await expect(
      createAdapter(createPedigreeBridge(), base).invokeStorageBridge({
        action: 'read',
        key: 'herd',
        requestId: 'r-2',
      })
    ).resolves.toEqual({ ok: true });
    expect(base.invokeStorageBridge).toHaveBeenCalledTimes(1);

    const bare = fakeBase({ invokeStorageBridge: undefined });
    await expect(
      createAdapter(createPedigreeBridge(), bare).invokeStorageBridge({
        action: 'read',
        key: 'herd',
        requestId: 'r-3',
      })
    ).resolves.toEqual({
      ok: false,
      error: 'Native storage bridge unavailable',
      requestId: 'r-3',
    });
  });

  it('merges both diagnostic rings in time order and fans a subscription out to both', () => {
    installDom(webWindow());
    const base = fakeBase({
      getDiagnosticEvents: vi.fn(() => [
        { timestamp: '2026-01-01T00:00:00.000Z', level: 'info' as const, code: 'ENGINE', message: 'engine' },
      ]),
    });
    const bridge = createPedigreeBridge();
    const adapter = createAdapter(bridge, base);
    bridge.openExternalUrl('nonsense');
    adapter.logDiagnostic('warn', 'UI', 'ui event');
    expect(base.logDiagnostic).toHaveBeenCalledWith('warn', 'UI', 'ui event', undefined);

    const codes = adapter.getDiagnosticEvents().map((event) => event.code);
    expect(codes).toContain('ENGINE');
    expect(codes).toContain('BLOCKED_MALFORMED_URL');
    expect(codes[codes.length - 1]).toBe('BLOCKED_MALFORMED_URL');

    const seen: string[] = [];
    const unsubscribe = adapter.onDiagnostic?.((event) => seen.push(event.code)) ?? (() => {});
    bridge.openExternalUrl('nonsense');
    expect(seen).toContain('BLOCKED_MALFORMED_URL');
    unsubscribe();
  });

  it('delegates the container query to the native bridge', async () => {
    const post = vi.fn();
    installAndroid(post);
    const adapter = createAdapter(createPedigreeBridge());
    const pending = adapter.getContainerInfo?.(30);
    expect(pending).toBeInstanceOf(Promise);
    await expect(pending).resolves.toBeNull();
  });
});

describe('PedigreeBridge native channels and browser fallbacks', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('refuses native reminders on the web and forwards the valid ones on Android', () => {
    installDom(webWindow());
    expect(createPedigreeBridge().scheduleNativeReminders([{ key: 'k', title: 't', fireAtIso: 'x' }])).toBe(
      false
    );

    const post = vi.fn();
    installAndroid(post);
    const bridge = createPedigreeBridge();
    expect(
      bridge.scheduleNativeReminders([
        { key: 'k1', title: 'Vaccine due', fireAtIso: '2026-01-01T00:00:00.000Z', detail: 'Pen 3' },
        { key: '', title: 'no key', fireAtIso: '2026-01-01T00:00:00.000Z' },
        { key: 'k2', title: '', fireAtIso: '2026-01-01T00:00:00.000Z' },
      ])
    ).toBe(true);
    const schedule = sentEnvelopes(post).find((envelope) => envelope.type === 'SCHEDULE_REMINDERS');
    expect((schedule?.payload as { entries: unknown[] }).entries).toEqual([
      {
        key: 'k1',
        title: 'Vaccine due',
        detail: 'Pen 3',
        fireAtIso: '2026-01-01T00:00:00.000Z',
      },
    ]);
  });

  it('runs back handlers by priority, then most recent, and reports a throwing handler', async () => {
    installDom(webWindow());
    const bridge = createPedigreeBridge();
    const order: string[] = [];
    bridge.registerBackHandler(() => {
      order.push('low');
      return false;
    });
    bridge.registerBackHandler(() => {
      order.push('high');
      return true;
    }, 5);
    bridge.registerBackHandler(() => {
      throw new Error('handler exploded');
    }, 9);
    await expect(bridge.dispatchBackPress()).resolves.toBe(true);
    expect(order).toEqual(['high']);
    expect(diagnostics(bridge)).toContain('BACK_HANDLER_ERROR');

    const late: string[] = [];
    const lifo = createPedigreeBridge();
    lifo.registerBackHandler(() => {
      late.push('first');
      return false;
    });
    lifo.registerBackHandler(() => {
      late.push('second');
      return false;
    });
    await expect(lifo.dispatchBackPress()).resolves.toBe(false);
    expect(late).toEqual(['second', 'first']);
  });

  it('prints through the window on the web and reports the browser refuses', () => {
    const win = webWindow();
    installDom(win);
    const bridge = createPedigreeBridge();
    expect(bridge.requestPrint({ title: 'Herd report', orientation: 'landscape', htmlContent: '<p>x</p>' })).toBe(
      true
    );
    expect(win.print).toHaveBeenCalledTimes(1);

    const withoutPrint = webWindow();
    delete withoutPrint.print;
    installDom(withoutPrint);
    expect(createPedigreeBridge().requestPrint()).toBe(false);
  });

  it('refuses a malformed or unsafe external link and opens a mailto on the web', () => {
    const win = webWindow();
    const { anchors } = installDom(win);
    const bridge = createPedigreeBridge();
    expect(bridge.openExternalUrl('not a url')).toBe(false);
    expect(diagnostics(bridge)).toContain('BLOCKED_MALFORMED_URL');
    expect(bridge.openExternalUrl('javascript:alert(1)')).toBe(false);
    expect(diagnostics(bridge)).toContain('BLOCKED_UNSAFE_URL_SCHEME');
    expect(bridge.openExternalUrl('mailto:owner@example.test')).toBe(true);
    expect(win.location.href).toBe('mailto:owner@example.test');
    expect(bridge.openExternalUrl('https://example.test/a')).toBe(true);
    expect(anchors[anchors.length - 1].href).toBe('https://example.test/a');
    expect(anchors[anchors.length - 1].rel).toBe('noopener noreferrer');
  });

  it('streams a binary export to Android, including the legacy base64 envelope', async () => {
    const post = vi.fn();
    installAndroid(post);
    const bridge = createPedigreeBridge();
    await expect(
      bridge.exportOrShareBinary({
        filename: 'herd.zip',
        mimeType: 'application/zip',
        mode: 'save',
        bytes: new Uint8Array([1, 2, 3]).buffer,
      })
    ).resolves.toEqual({ ok: true, handledBy: 'android' });

    post.mockImplementationOnce(() => undefined).mockImplementationOnce(() => {
      throw new Error('array buffers unsupported');
    });
    await expect(
      bridge.exportOrShareBinary({
        filename: 'herd.zip',
        mimeType: 'application/zip',
        mode: 'save',
        bytes: new Uint8Array([4, 5]),
      })
    ).resolves.toEqual({ ok: true, handledBy: 'android' });
    const fallback = sentEnvelopes(post).filter(
      (envelope) => envelope.type === 'BEGIN_BINARY_TRANSFER'
    );
    expect(fallback[fallback.length - 1].payload).toMatchObject({ base64Data: 'BAU=' });
  });

  it('sends the iOS binary envelope, and reports a refused native export', async () => {
    const post = vi.fn();
    installIos(post);
    const bridge = createPedigreeBridge();
    await expect(
      bridge.exportOrShareBinary({
        filename: 'herd.json',
        mimeType: 'application/json',
        mode: 'share',
        bytes: new Uint8Array([7]),
      })
    ).resolves.toEqual({ ok: true, handledBy: 'ios' });
    expect(post.mock.calls[0][0]).toMatchObject({ type: 'EXPORT_OR_SHARE_BINARY' });

    const refusing = vi.fn(() => {
      throw new Error('handler offline');
    });
    installIos(refusing);
    await expect(
      createPedigreeBridge().exportOrShareBinary({
        filename: 'herd.json',
        mimeType: 'application/json',
        mode: 'save',
        bytes: new Uint8Array([7]),
      })
    ).resolves.toEqual({ ok: false, handledBy: 'error', error: 'handler offline' });
  });

  it('falls back to a browser download when sharing is unavailable or refused', async () => {
    const { anchors } = installDom(webWindow());
    vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:herd'), revokeObjectURL: vi.fn() });
    const bridge = createPedigreeBridge();
    await expect(
      bridge.exportOrShareBinary({
        filename: 'herd.csv',
        mimeType: 'text/csv',
        mode: 'save',
        bytes: new Uint8Array([1]),
      })
    ).resolves.toEqual({ ok: true, handledBy: 'web-download' });
    expect(anchors[anchors.length - 1].download).toBe('herd.csv');

    const share = vi.fn(async () => undefined);
    vi.stubGlobal('navigator', { share, canShare: () => false });
    await expect(
      createPedigreeBridge().exportOrShareBinary({
        filename: 'herd.csv',
        mimeType: 'text/csv',
        mode: 'share',
        bytes: new Uint8Array([1]),
      })
    ).resolves.toEqual({ ok: true, handledBy: 'web-download' });
    expect(share).not.toHaveBeenCalled();

    const abort = Object.assign(new Error('cancelled'), { name: 'AbortError' });
    vi.stubGlobal('navigator', {
      share: vi.fn(async () => {
        throw abort;
      }),
      canShare: () => true,
    });
    await expect(
      createPedigreeBridge().exportOrShareBinary({
        filename: 'herd.csv',
        mimeType: 'text/csv',
        mode: 'share',
        bytes: new Uint8Array([1]),
      })
    ).resolves.toEqual({ ok: false, handledBy: 'web-share', error: 'Share canceled by user' });

    vi.stubGlobal('navigator', {
      share: vi.fn(async () => {
        throw new Error('share exploded');
      }),
      canShare: () => true,
    });
    await expect(
      createPedigreeBridge().exportOrShareBinary({
        filename: 'herd.csv',
        mimeType: 'text/csv',
        mode: 'share',
        bytes: new Uint8Array([1]),
      })
    ).resolves.toEqual({ ok: true, handledBy: 'web-download' });
  });

  it('answers a container-info request, times out, and gives up when the post is refused', async () => {
    vi.useFakeTimers();
    installDom(webWindow());
    await expect(createPedigreeBridge().getNativeContainerInfo()).resolves.toBeNull();

    const post = vi.fn();
    installAndroid(post);
    const bridge = createPedigreeBridge();
    const timedOut = bridge.getNativeContainerInfo(20);
    await vi.advanceTimersByTimeAsync(25);
    await expect(timedOut).resolves.toBeNull();
    expect(diagnostics(bridge)).toContain('CONTAINER_INFO_TIMEOUT');

    const answered = bridge.getNativeContainerInfo(500);
    const request = sentEnvelopes(post)
      .filter((envelope) => envelope.type === 'GET_CONTAINER_INFO')
      .pop();
    bridge.handleIncomingNativeMessage({
      type: 'CONTAINER_INFO_RESULT',
      requestId: request?.requestId,
      payload: { platform: 'android', appVersion: '1.2.3', webViewMajorVersion: 120 },
    });
    await expect(answered).resolves.toEqual({
      platform: 'android',
      appVersion: '1.2.3',
      webViewMajorVersion: 120,
    });

    const refusing = vi.fn(() => {
      throw new Error('bridge gone');
    });
    installAndroid(refusing);
    await expect(createPedigreeBridge().getNativeContainerInfo(10)).resolves.toBeNull();
  });

  it('ignores a native message from a foreign origin, and a body that is not an envelope', () => {
    installAndroid(vi.fn());
    const bridge = createPedigreeBridge();
    bridge.handleIncomingNativeMessage({ type: 'NATIVE_BACK' }, 'https://evil.test');
    expect(diagnostics(bridge)).toContain('REJECTED_UNTRUSTED_ORIGIN');
    bridge.handleIncomingNativeMessage('{not json');
    bridge.handleIncomingNativeMessage({});
    // Each refusal is recorded, and none of the three reaches a handler.
    expect(diagnostics(bridge)).toEqual([
      'REJECTED_UNTRUSTED_ORIGIN',
      'MALFORMED_NATIVE_ENVELOPE',
      'MALFORMED_NATIVE_ENVELOPE',
    ]);
  });

  it('delivers an incoming file to every listener and reports an incomplete envelope', () => {
    const post = vi.fn();
    installAndroid(post);
    const bridge = createPedigreeBridge();
    const seen: string[] = [];
    bridge.onIncomingFile((file) => seen.push(file.filename));
    bridge.onIncomingFile(() => {
      throw new Error('listener exploded');
    });
    bridge.onIncomingFile((file) => seen.push(file.mimeType));

    bridge.handleIncomingNativeMessage({
      type: 'OPEN_EXTERNAL_FILE',
      payload: { filename: ' herd.json ', source: 'view' },
    });
    expect(seen).toEqual(['herd.json', 'application/octet-stream']);
    expect(diagnostics(bridge)).toContain('INCOMING_FILE_LISTENER_FAILED');

    bridge.handleIncomingNativeMessage({ type: 'OPEN_EXTERNAL_FILE', payload: {} });
    expect(diagnostics(bridge)).toContain('INCOMING_FILE_REJECTED');
  });

  it('answers a native back press and reports the reminder result', async () => {
    const post = vi.fn();
    installAndroid(post);
    const bridge = createPedigreeBridge();
    bridge.registerBackHandler(() => true);
    bridge.handleIncomingNativeMessage({ type: 'NATIVE_BACK', requestId: 'back-1' });
    for (let i = 0; i < 5; i += 1) await Promise.resolve();
    const result = sentEnvelopes(post).find((envelope) => envelope.type === 'NATIVE_BACK_RESULT');
    expect(result?.payload).toEqual({ handled: true });

    bridge.handleIncomingNativeMessage({
      type: 'SCHEDULE_REMINDERS_RESULT',
      payload: { scheduled: 2, rejected: 1 },
    });
    expect(diagnostics(bridge)).toContain('NATIVE_REMINDERS_SCHEDULED');
  });

  it('delivers an OAuth result, parks one until a listener appears, and rejects an incomplete one', () => {
    const post = vi.fn();
    installAndroid(post);
    const bridge = createPedigreeBridge();
    const seen: unknown[] = [];

    bridge.handleIncomingNativeMessage({
      type: 'OAUTH_RESULT',
      payload: { outcome: 'code', code: 'auth-code', state: 'cpcal_1' },
    });
    expect(diagnostics(bridge)).toContain('NATIVE_OAUTH_RESULT_PARKED');

    const stop = bridge.onOAuthResult((result) => seen.push(result));
    expect(seen).toEqual([{ outcome: 'code', code: 'auth-code', state: 'cpcal_1' }]);
    bridge.handleIncomingNativeMessage({
      type: 'OAUTH_RESULT',
      payload: { outcome: 'cancelled', state: 'cpcal_2', error: 'access_denied' },
    });
    expect(seen).toHaveLength(2);
    stop();

    bridge.handleIncomingNativeMessage({ type: 'OAUTH_RESULT', payload: { outcome: 'code' } });
    expect(diagnostics(bridge)).toContain('OAUTH_RESULT_REJECTED');
    bridge.onOAuthResult(() => {
      throw new Error('listener exploded');
    });
    bridge.handleIncomingNativeMessage({
      type: 'OAUTH_RESULT',
      payload: { outcome: 'error', error: 'state_mismatch' },
    });
    expect(diagnostics(bridge)).toContain('OAUTH_RESULT_LISTENER_FAILED');
    expect(diagnostics(bridge)).toContain('NATIVE_OAUTH_RESULT');
  });

  it('releases a pending container request and its blob URL when destroyed', async () => {
    vi.useFakeTimers();
    const post = vi.fn();
    installAndroid(post);
    const revoke = vi.fn();
    vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:destroy'), revokeObjectURL: revoke });
    const bridge = createPedigreeBridge();
    const pending = bridge.getNativeContainerInfo(1000);
    installDom(webWindow());
    await bridge.exportOrShareBinary({
      filename: 'x.json',
      mimeType: 'application/json',
      mode: 'save',
      bytes: new Uint8Array([1]),
    });
    bridge.destroy();
    await expect(pending).resolves.toBeNull();
    expect(revoke).toHaveBeenCalledWith('blob:destroy');
  });

  it('refuses a native message from a foreign origin and one that is not an envelope', () => {
    const bridge = createPedigreeBridge();

    bridge.handleIncomingNativeMessage('{"type":"NOOP"}', 'https://evil.test');
    expect(bridge.getDiagnosticEvents()).toContainEqual(
      expect.objectContaining({ level: 'warn', code: 'REJECTED_UNTRUSTED_ORIGIN' })
    );

    // An opaque origin cannot be compared, so the payload itself is judged and refused.
    bridge.handleIncomingNativeMessage('not-json', 'null');
    expect(bridge.getDiagnosticEvents()).toContainEqual(
      expect.objectContaining({ level: 'warn', code: 'MALFORMED_NATIVE_ENVELOPE' })
    );

    bridge.destroy();
  });

  it('refuses the legacy entry point when it carries no source window', () => {
    const bridge = createPedigreeBridge();

    bridge.handleLegacyNativeMessage('{"type":"NOOP"}', null);

    expect(bridge.getDiagnosticEvents()).toContainEqual(
      expect.objectContaining({ level: 'warn', code: 'REJECTED_UNTRUSTED_SOURCE' })
    );
    bridge.destroy();
  });

  it('reports the host it runs in from the window it can see', () => {
    const bridge = createPedigreeBridge();
    expect(bridge.getPlatform()).toBe('web');

    try {
      vi.stubGlobal('window', { pedigreeNative: { postMessage: vi.fn() } });
      expect(bridge.getPlatform()).toBe('android');

      vi.stubGlobal('window', { webkit: { messageHandlers: { pedigreeNative: { postMessage: vi.fn() } } } });
      expect(bridge.getPlatform()).toBe('ios');

      vi.stubGlobal('window', {});
      expect(bridge.getPlatform()).toBe('web');
    } finally {
      vi.unstubAllGlobals();
    }
    bridge.destroy();
  });
});
