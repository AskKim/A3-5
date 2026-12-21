/**
 * The Free Pedigree Project — Native Wrapper Bridge
 * Copyright (C) 2026 Pedigree Contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The bridge the Android and iOS shells use to reach the app code.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Wiring: docs/WIRING_GUIDE.md § 3 — wrapped by the app layer, published through PlatformBridgeContext.
 */

import { randomHexToken } from '../engine/primitives/randomToken';
import { MAX_JSON_BACKUP_BYTES } from '../engine/primitives/sanitization';
import type {
  NativeOAuthOutcome,
  NativeOAuthRedirectResult,
} from '../engine/bridge/nativeOAuth';

export type { NativeOAuthRedirectResult } from '../engine/bridge/nativeOAuth';

type NativePlatform = 'android' | 'ios' | 'web';

/**
 * The largest base64 string a shell hand-off may carry. Derived from the import path's own
 * single-file ceiling (`MAX_JSON_BACKUP_BYTES`), so a file the importer would accept is never
 * refused at this hop: base64 spends four characters per three bytes, plus the padding byte.
 */
export const MAX_INCOMING_BASE64_CHARS = Math.ceil((MAX_JSON_BACKUP_BYTES * 4) / 3) + 4;

/**
 * True when an encoded payload is small enough to decode inside the import limit. Checked before
 * `atob` runs, so an oversized envelope is refused without allocating its decoded buffer.
 */
export function isIncomingBase64WithinLimit(
  data: string,
  maxChars: number = MAX_INCOMING_BASE64_CHARS
): boolean {
  return data.length <= Math.max(0, maxChars);
}

interface NativeEnvelope<TPayload extends Record<string, unknown> = Record<string, unknown>> {
  type: string;
  requestId?: string;
  payload?: TPayload;
}

export interface NativeContainerInfo {
  platform: NativePlatform;
  appVersion?: string;
  webViewPackage?: string;
  webViewVersion?: string;
  webViewMajorVersion?: number;
  opfsSupportedInWebView?: boolean;
  origin?: string;
  isDebugBuild?: boolean;
  vaultSnapshotCount?: number;
  vaultTotalBytes?: number;
  lastVaultBackupAt?: string | null;
  appWebViewBytes?: number;
}

interface BinaryExportOptions {
  filename: string;
  mimeType: string;
  mode: 'save' | 'share';
  bytes: Uint8Array | ArrayBuffer;
}

interface BinaryExportResult {
  ok: boolean;
  handledBy: 'android' | 'ios' | 'web-share' | 'web-download' | 'error';
  error?: string;
}

interface NativePrintOptions {
  title?: string;
  orientation?: 'landscape' | 'portrait';
  htmlContent?: string;
}

interface BackupSnapshotInput {
  snapshotId: string;
  createdAt: string;
  format: 'json' | 'sqlite' | 'zip';
  bytes: Uint8Array | ArrayBuffer;
  metadata?: Record<string, unknown>;
}

interface NativeReminderEntry {
  key: string;
  title: string;
  detail?: string;
  /** Absolute ISO-8601 instant at which the reminder should fire. */
  fireAtIso: string;
}

export interface IncomingExternalFile {
  filename: string;
  mimeType: string;
  /** How the shell received it: a tapped link (`view`) or a share sheet (`share`). */
  source: 'view' | 'share';
  sizeBytes?: number;
  /** Payload as sent by the shell; empty when the shell could only stage a URI. */
  base64Data?: string;
}

interface BridgeDiagnosticEvent {
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  code: string;
  message: string;
}

type BackHandler = () => boolean | Promise<boolean>;
type DiagnosticEventListener = (event: BridgeDiagnosticEvent) => void;

interface AndroidWebMessageEvent {
  data: unknown;
  origin?: string;
}

interface AndroidPedigreeNativeObject {
  postMessage: (message: string | ArrayBuffer) => void;
  onmessage?: ((event: AndroidWebMessageEvent) => void) | null;
  addEventListener?: (type: 'message', listener: (event: AndroidWebMessageEvent) => void) => void;
  removeEventListener?: (type: 'message', listener: (event: AndroidWebMessageEvent) => void) => void;
}

interface IosScriptMessageHandler {
  postMessage: (message: unknown) => void;
}

interface WindowWithNativeBridge extends Window {
  pedigreeNative?: AndroidPedigreeNativeObject;
  webkit?: {
    messageHandlers?: {
      pedigreeNative?: IosScriptMessageHandler;
      [key: string]: IosScriptMessageHandler | undefined;
    };
  };
  __pedigreeBridgeReceive?: (message: unknown) => void;
}

interface RegisteredBackEntry {
  id: number;
  priority: number;
  handler: BackHandler;
}

interface PendingRequest<T> {
  resolve: (value: T) => void;
  timer: ReturnType<typeof setTimeout>;
}

export const ANDROID_ASSET_ORIGIN = 'https://appassets.androidplatform.net';

function getWindowRef(): WindowWithNativeBridge | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }
  return window as WindowWithNativeBridge;
}

/**
 * The document origin a window reports, or an empty string when it has none or is opaque. A
 * sandboxed frame and a `data:`/`file:` document answer `null`, which is not a source the legacy
 * receiver trusts.
 */
function readWindowOrigin(win: Window | null | undefined): string {
  if (!win || typeof win !== 'object') {
    return '';
  }
  const location = (win as { location?: { origin?: unknown } }).location;
  const origin = location && typeof location.origin === 'string' ? location.origin.trim() : '';
  return origin && origin !== 'null' ? origin : '';
}

function toUint8Array(input: Uint8Array | ArrayBuffer): Uint8Array {
  if (input instanceof Uint8Array) {
    return input;
  }
  return new Uint8Array(input);
}

function toSlicedArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  if (
    bytes.byteOffset === 0 &&
    bytes.byteLength === bytes.buffer.byteLength &&
    bytes.buffer instanceof ArrayBuffer
  ) {
    return bytes.buffer;
  }
  if (bytes.buffer instanceof ArrayBuffer) {
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  }
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  if (typeof btoa !== 'function') {
    return '';
  }
  const chunkSize = 0x1000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    parts.push(String.fromCharCode.apply(null, slice as unknown as number[]));
  }
  return btoa(parts.join(''));
}

function createRequestId(prefix: string): string {
  return prefix + '_' + Date.now().toString(36) + '_' + randomHexToken(6);
}

function parseEnvelope(raw: unknown): NativeEnvelope | null {
  if (!raw) {
    return null;
  }
  let parsed: unknown = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch (_err) {
      // Absence is the answer: malformed native envelope JSON returns null.
      return null;
    }
  }
  if (typeof parsed !== 'object' || parsed === null) {
    return null;
  }
  const candidate = parsed as Record<string, unknown>;
  if (typeof candidate.type !== 'string' || !candidate.type) {
    return null;
  }
  const envelope: NativeEnvelope = {
    type: candidate.type,
  };
  if (typeof candidate.requestId === 'string') {
    envelope.requestId = candidate.requestId;
  }
  if (typeof candidate.payload === 'object' && candidate.payload !== null) {
    envelope.payload = candidate.payload as Record<string, unknown>;
  }
  return envelope;
}

export class PedigreeBridge {
  private backEntries: RegisteredBackEntry[] = [];
  private nextBackEntryId = 1;
  private pendingContainerInfo = new Map<string, PendingRequest<NativeContainerInfo | null>>();
  private pendingBlobRevokes = new Map<ReturnType<typeof setTimeout>, string>();
  private diagnosticListeners = new Set<DiagnosticEventListener>();
  private incomingFileListeners = new Set<(file: IncomingExternalFile) => void>();
  private oauthRedirectListeners = new Set<(result: NativeOAuthRedirectResult) => void>();
  private pendingOAuthRedirectResult: NativeOAuthRedirectResult | null = null;
  private recentDiagnostics: BridgeDiagnosticEvent[] = [];
  /** Guards `recordDiagnostic` against a throwing diagnostic listener re-entering itself. */
  private reportingDiagnosticListenerFailure = false;
  private listenerAttached = false;
  private boundAndroidObject: AndroidPedigreeNativeObject | null = null;
  private boundMessageHandler: ((event: AndroidWebMessageEvent) => void) | null = null;

  constructor() {
    this.ensureListenersAttached();
  }

  public getPlatform(): NativePlatform {
    const win = getWindowRef();
    if (!win) {
      return 'web';
    }
    if (win.pedigreeNative && typeof win.pedigreeNative.postMessage === 'function') {
      return 'android';
    }
    if (
      win.webkit &&
      win.webkit.messageHandlers &&
      win.webkit.messageHandlers.pedigreeNative &&
      typeof win.webkit.messageHandlers.pedigreeNative.postMessage === 'function'
    ) {
      return 'ios';
    }
    return 'web';
  }

  public isNativeWrapper(): boolean {
    return this.getPlatform() !== 'web';
  }

  public getExpectedOrigin(): string {
    const win = getWindowRef();
    if (win && win.location && typeof win.location.origin === 'string' && win.location.origin !== 'null') {
      return win.location.origin;
    }
    return ANDROID_ASSET_ORIGIN;
  }

  public onDiagnostic(listener: DiagnosticEventListener): () => void {
    this.diagnosticListeners.add(listener);
    return () => {
      this.diagnosticListeners.delete(listener);
    };
  }

  public getDiagnosticEvents(): BridgeDiagnosticEvent[] {
    return this.recentDiagnostics.slice();
  }

  /**
   * Subscribes to files the shell received from another app (`ACTION_VIEW` / `ACTION_SEND`).
   * The shell only delivers files it accepted while the PWA was the launch target.
   */
  public onIncomingFile(listener: (file: IncomingExternalFile) => void): () => void {
    this.ensureListenersAttached();
    this.incomingFileListeners.add(listener);
    return () => {
      this.incomingFileListeners.delete(listener);
    };
  }

  /**
   * Subscribes to the OAuth redirect result a wrapper sends back (`OAUTH_RESULT`): the Android
   * wrapper from Chrome Custom Tabs, or the desktop wrapper from its OAuth flow. A result that
   * arrives before the app mounts is held and handed to the first subscriber, so a cold start that
   * begins with the redirect is not lost.
   */
  public onOAuthResult(
    listener: (result: NativeOAuthRedirectResult) => void
  ): () => void {
    this.ensureListenersAttached();
    this.oauthRedirectListeners.add(listener);
    const parked = this.pendingOAuthRedirectResult;
    if (parked) {
      this.pendingOAuthRedirectResult = null;
      this.notifyOAuthRedirectListener(listener, parked);
    }
    return () => {
      this.oauthRedirectListeners.delete(listener);
    };
  }

  /**
   * Hands the already-computed reminder schedule to the native shell, which turns each entry into
   * a persisted wake-up. Returns false on web or when the bridge refuses the message.
   */
  public scheduleNativeReminders(entries: readonly NativeReminderEntry[]): boolean {
    this.ensureListenersAttached();
    if (!this.isNativeWrapper()) {
      return false;
    }
    const payloadEntries = entries
      .filter(function (entry) {
        return (
          typeof entry.key === 'string' &&
          entry.key.length > 0 &&
          typeof entry.title === 'string' &&
          entry.title.length > 0 &&
          typeof entry.fireAtIso === 'string' &&
          entry.fireAtIso.length > 0
        );
      })
      .map(function (entry) {
        return {
          key: entry.key,
          title: entry.title,
          detail: entry.detail || '',
          fireAtIso: entry.fireAtIso,
        };
      });
    return this.postControlEnvelope({
      type: 'SCHEDULE_REMINDERS',
      requestId: createRequestId('rem'),
      payload: { entries: payloadEntries },
    });
  }

  public registerBackHandler(handler: BackHandler, priority = 0): () => void {
    this.ensureListenersAttached();
    const id = this.nextBackEntryId;
    this.nextBackEntryId += 1;
    const entry: RegisteredBackEntry = { id, priority, handler };
    this.backEntries.push(entry);

    return () => {
      this.backEntries = this.backEntries.filter(function (item) {
        return item.id !== id;
      });
    };
  }

  public async dispatchBackPress(): Promise<boolean> {
    // Evaluate highest priority first; within same priority evaluate LIFO (most recently added first).
    const snapshot = this.backEntries.slice().sort(function (a, b) {
      if (b.priority !== a.priority) {
        return b.priority - a.priority;
      }
      return b.id - a.id;
    });

    for (let i = 0; i < snapshot.length; i += 1) {
      try {
        const handled = await snapshot[i].handler();
        if (handled) {
          return true;
        }
      } catch (err) {
        this.recordDiagnostic(
          'error',
          'BACK_HANDLER_ERROR',
          err instanceof Error ? err.message : 'Back handler threw an error'
        );
      }
    }
    return false;
  }

  public async exportOrShareBinary(options: BinaryExportOptions): Promise<BinaryExportResult> {
    this.ensureListenersAttached();
    const bytes = toUint8Array(options.bytes);
    const platform = this.getPlatform();
    const requestId = createRequestId('bin');

    if (platform === 'android') {
      const androidObj = this.getAndroidObject();
      if (!androidObj) {
        return { ok: false, handledBy: 'error', error: 'Android bridge unavailable' };
      }
      try {
        const metaEnvelope: NativeEnvelope = {
          type: 'BEGIN_BINARY_TRANSFER',
          requestId: requestId,
          payload: {
            filename: options.filename,
            mimeType: options.mimeType,
            mode: options.mode,
            byteLength: bytes.byteLength,
          },
        };
        androidObj.postMessage(JSON.stringify(metaEnvelope));
        try {
          androidObj.postMessage(toSlicedArrayBuffer(bytes));
        } catch (_arrayBufErr) {
          // Fallback for legacy Android WebViews (<116) without WEB_MESSAGE_ARRAY_BUFFER
          const fallbackEnvelope: NativeEnvelope = {
            type: 'BEGIN_BINARY_TRANSFER',
            requestId: requestId,
            payload: {
              filename: options.filename,
              mimeType: options.mimeType,
              mode: options.mode,
              byteLength: bytes.byteLength,
              base64Data: uint8ArrayToBase64(bytes),
            },
          };
          androidObj.postMessage(JSON.stringify(fallbackEnvelope));
        }
        return { ok: true, handledBy: 'android' };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to stream binary to Android';
        this.recordDiagnostic('error', 'ANDROID_BINARY_EXPORT_FAILED', message);
        return { ok: false, handledBy: 'error', error: message };
      }
    }

    if (platform === 'ios') {
      const iosHandler = this.getIosHandler();
      if (!iosHandler) {
        return { ok: false, handledBy: 'error', error: 'iOS bridge unavailable' };
      }
      try {
        const envelope: NativeEnvelope = {
          type: 'EXPORT_OR_SHARE_BINARY',
          requestId: requestId,
          payload: {
            filename: options.filename,
            mimeType: options.mimeType,
            mode: options.mode,
            byteLength: bytes.byteLength,
            base64Data: uint8ArrayToBase64(bytes),
          },
        };
        iosHandler.postMessage(envelope);
        return { ok: true, handledBy: 'ios' };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to send binary to iOS';
        this.recordDiagnostic('error', 'IOS_BINARY_EXPORT_FAILED', message);
        return { ok: false, handledBy: 'error', error: message };
      }
    }

    // Standard browser fallback
    const slicedBuffer = toSlicedArrayBuffer(bytes);
    if (
      options.mode === 'share' &&
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof File !== 'undefined'
    ) {
      try {
        const file = new File([slicedBuffer], options.filename, { type: options.mimeType });
        const canShare =
          typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] });
        if (canShare) {
          await navigator.share({ files: [file], title: options.filename });
          return { ok: true, handledBy: 'web-share' };
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return { ok: false, handledBy: 'web-share', error: 'Share canceled by user' };
        }
        this.recordDiagnostic('warn', 'WEB_SHARE_FALLBACK', 'Falling back to blob download after share error');
      }
    }

    return this.triggerBrowserDownload(slicedBuffer, options.filename, options.mimeType);
  }

  public requestPrint(options?: NativePrintOptions): boolean {
    this.ensureListenersAttached();
    const platform = this.getPlatform();
    const requestId = createRequestId('print');

    if (platform !== 'web') {
      const payload: Record<string, unknown> = {};
      if (options?.title && options.title.trim()) {
        payload.title = options.title.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 160);
      }
      if (options?.orientation === 'landscape' || options?.orientation === 'portrait') {
        payload.orientation = options.orientation;
      }
      if (typeof options?.htmlContent === 'string' && options.htmlContent.trim()) {
        payload.htmlContent = options.htmlContent;
      }
      return this.postControlEnvelope(
        Object.keys(payload).length > 0
          ? {
              type: 'REQUEST_PRINT',
              requestId: requestId,
              payload: payload,
            }
          : {
              type: 'REQUEST_PRINT',
              requestId: requestId,
            }
      );
    }

    const win = getWindowRef();
    if (win && typeof win.print === 'function') {
      win.print();
      return true;
    }
    return false;
  }

  public openExternalUrl(url: string, purpose?: string): boolean {
    this.ensureListenersAttached();
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch (_err) {
      this.recordDiagnostic('warn', 'BLOCKED_MALFORMED_URL', 'Rejected malformed external URL');
      return false;
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'mailto:') {
      this.recordDiagnostic(
        'warn',
        'BLOCKED_UNSAFE_URL_SCHEME',
        'Blocked external URL with disallowed protocol: ' + parsed.protocol
      );
      return false;
    }

    const platform = this.getPlatform();
    if (platform !== 'web') {
      return this.postControlEnvelope({
        type: 'OPEN_EXTERNAL_URL',
        requestId: createRequestId('ext'),
        payload: {
          url: parsed.href,
          protocol: parsed.protocol,
          purpose: purpose || 'external',
        },
      });
    }

    const win = getWindowRef();
    if (!win || typeof document === 'undefined') {
      return false;
    }

    if (parsed.protocol === 'mailto:') {
      win.location.href = parsed.href;
      return true;
    }

    const anchor = document.createElement('a');
    anchor.href = parsed.href;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.style.display = 'none';
    if (document.body) {
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } else {
      anchor.click();
    }
    return true;
  }

  public openNativeDevPanel(): boolean {
    this.ensureListenersAttached();
    if (!this.isNativeWrapper()) {
      return false;
    }
    return this.postControlEnvelope({
      type: 'OPEN_DEV_PANEL',
      requestId: createRequestId('dev'),
    });
  }

  public openDevPanel(): boolean {
    return this.openNativeDevPanel();
  }

  public getNativeContainerInfo(timeoutMs = 400): Promise<NativeContainerInfo | null> {
    this.ensureListenersAttached();
    if (!this.isNativeWrapper()) {
      return Promise.resolve(null);
    }

    const requestId = createRequestId('info');
    return new Promise<NativeContainerInfo | null>((resolve) => {
      const effectiveTimeout = timeoutMs > 0 ? timeoutMs : 400;
      const timer = setTimeout(() => {
        this.pendingContainerInfo.delete(requestId);
        this.recordDiagnostic('warn', 'CONTAINER_INFO_TIMEOUT', 'Native container info request timed out');
        resolve(null);
      }, effectiveTimeout);

      this.pendingContainerInfo.set(requestId, { resolve, timer });

      const posted = this.postControlEnvelope({
        type: 'GET_CONTAINER_INFO',
        requestId: requestId,
      });

      if (!posted) {
        clearTimeout(timer);
        this.pendingContainerInfo.delete(requestId);
        resolve(null);
      }
    });
  }

  public syncBackupSnapshotToNative(snapshot: BackupSnapshotInput): Promise<boolean> {
    this.ensureListenersAttached();
    const platform = this.getPlatform();
    if (platform === 'web') {
      return Promise.resolve(false);
    }

    const bytes = toUint8Array(snapshot.bytes);
    const requestId = createRequestId('vault');

    if (platform === 'android') {
      const androidObj = this.getAndroidObject();
      if (!androidObj) {
        return Promise.resolve(false);
      }
      try {
        const envelope: NativeEnvelope = {
          type: 'SYNC_BACKUP_SNAPSHOT',
          requestId: requestId,
          payload: {
            snapshotId: snapshot.snapshotId,
            createdAt: snapshot.createdAt,
            format: snapshot.format,
            byteLength: bytes.byteLength,
            metadata: snapshot.metadata || {},
          },
        };
        androidObj.postMessage(JSON.stringify(envelope));
        try {
          androidObj.postMessage(toSlicedArrayBuffer(bytes));
        } catch (_arrayBufErr) {
          // Fallback for legacy Android WebViews (<116) without WEB_MESSAGE_ARRAY_BUFFER
          const fallbackEnvelope: NativeEnvelope = {
            type: 'SYNC_BACKUP_SNAPSHOT',
            requestId: requestId,
            payload: {
              snapshotId: snapshot.snapshotId,
              createdAt: snapshot.createdAt,
              format: snapshot.format,
              byteLength: bytes.byteLength,
              base64Data: uint8ArrayToBase64(bytes),
              metadata: snapshot.metadata || {},
            },
          };
          androidObj.postMessage(JSON.stringify(fallbackEnvelope));
        }
        return Promise.resolve(true);
      } catch (err) {
        this.recordDiagnostic(
          'error',
          'SYNC_SNAPSHOT_FAILED',
          err instanceof Error ? err.message : 'Failed to sync snapshot to Android vault'
        );
        return Promise.resolve(false);
      }
    }

    const iosHandler = this.getIosHandler();
    if (!iosHandler) {
      return Promise.resolve(false);
    }
    try {
      iosHandler.postMessage({
        type: 'SYNC_BACKUP_SNAPSHOT',
        requestId: requestId,
        payload: {
          snapshotId: snapshot.snapshotId,
          createdAt: snapshot.createdAt,
          format: snapshot.format,
          byteLength: bytes.byteLength,
          base64Data: uint8ArrayToBase64(bytes),
          metadata: snapshot.metadata || {},
        },
      });
      return Promise.resolve(true);
    } catch (err) {
      this.recordDiagnostic(
        'error',
        'IOS_SYNC_SNAPSHOT_FAILED',
        err instanceof Error ? err.message : 'Failed to sync snapshot to iOS'
      );
      return Promise.resolve(false);
    }
  }

  public handleIncomingNativeMessage(rawData: unknown, origin?: string): void {
    if (origin && origin !== 'null' && origin !== this.getExpectedOrigin()) {
      this.recordDiagnostic(
        'warn',
        'REJECTED_UNTRUSTED_ORIGIN',
        'Ignored native message from unexpected origin: ' + origin
      );
      return;
    }

    this.deliverNativeEnvelope(rawData);
  }

  /**
   * The legacy entry point the shell drives through `evaluateJavascript`:
   * `window.__pedigreeBridgeReceive('<json>')`. It carries no origin of its own, so — unlike the
   * `WebMessageListener` path, which is handed one — it derives the source it is willing to trust
   * and refuses everything else: the call must come from this document's own window, and that
   * document must be the app at the expected origin. A foreign window, a sandboxed frame and an
   * opaque `null` origin are all refused, so the origin-less path is not a way around the listener's
   * check. An accepted call then runs the same envelope parsing and the same payload limits, which
   * is why the two paths cannot disagree about what a native message may carry.
   */
  public handleLegacyNativeMessage(
    rawData: unknown,
    sourceWindow: Window | null | undefined = getWindowRef()
  ): void {
    const shellWindow = getWindowRef();
    const sourceOrigin = readWindowOrigin(sourceWindow);
    if (
      !shellWindow ||
      sourceWindow !== shellWindow ||
      !sourceOrigin ||
      sourceOrigin !== this.getExpectedOrigin()
    ) {
      this.recordDiagnostic(
        'warn',
        'REJECTED_UNTRUSTED_SOURCE',
        'Ignored a legacy native message that did not come from the app document'
      );
      return;
    }

    this.deliverNativeEnvelope(rawData);
  }

  /** The one envelope validator both native entry paths go through. */
  private deliverNativeEnvelope(rawData: unknown): void {
    const envelope = parseEnvelope(rawData);
    if (!envelope) {
      this.recordDiagnostic(
        'warn',
        'MALFORMED_NATIVE_ENVELOPE',
        'Ignored a native envelope that carried no usable type'
      );
      return;
    }

    if (envelope.type === 'NATIVE_BACK') {
      void this.respondToNativeBack(envelope.requestId);
      return;
    }

    if (envelope.type === 'OPEN_EXTERNAL_FILE') {
      const file = this.normalizeIncomingFile(envelope.payload);
      if (!file) {
        this.recordDiagnostic('warn', 'INCOMING_FILE_REJECTED', 'Ignored an incomplete incoming file envelope');
        return;
      }
      this.incomingFileListeners.forEach((listener) => {
        try {
          listener(file);
        } catch (_err) {
          // One consumer must not block the others, but the failure is not invisible: the shell
          // delivered a file and a listener dropped it.
          this.recordDiagnostic(
            'warn',
            'INCOMING_FILE_LISTENER_FAILED',
            'An incoming-file listener threw; the remaining listeners still ran'
          );
        }
      });
      return;
    }

    if (envelope.type === 'SCHEDULE_REMINDERS_RESULT') {
      const payload = envelope.payload || {};
      const scheduled = typeof payload.scheduled === 'number' ? payload.scheduled : 0;
      const rejected = typeof payload.rejected === 'number' ? payload.rejected : 0;
      this.recordDiagnostic(
        rejected > 0 ? 'warn' : 'info',
        'NATIVE_REMINDERS_SCHEDULED',
        'Native reminders: ' + scheduled + ' scheduled, ' + rejected + ' rejected'
      );
      return;
    }

    if (envelope.type === 'CONTAINER_INFO_RESULT' && envelope.requestId) {
      const pending = this.pendingContainerInfo.get(envelope.requestId);
      if (pending) {
        clearTimeout(pending.timer);
        this.pendingContainerInfo.delete(envelope.requestId);
        pending.resolve(this.normalizeContainerInfo(envelope.payload));
      }
      return;
    }

    if (envelope.type === 'OAUTH_RESULT') {
      const result = this.normalizeOAuthRedirectResult(envelope.payload);
      if (!result) {
        this.recordDiagnostic(
          'warn',
          'OAUTH_RESULT_REJECTED',
          'Ignored an incomplete OAuth result envelope'
        );
        return;
      }
      this.recordDiagnostic(
        'info',
        'NATIVE_OAUTH_RESULT',
        'Native OAuth redirect result: ' + result.outcome
      );
      this.deliverOAuthRedirectResult(result);
      return;
    }

    this.recordDiagnostic(
      'warn',
      'UNKNOWN_NATIVE_ENVELOPE',
      'Ignored a native envelope of an unknown type: ' + envelope.type
    );
  }

  public destroy(): void {
    const win = getWindowRef();
    this.detachAndroidListener();
    if (win && win.__pedigreeBridgeReceive) {
      delete win.__pedigreeBridgeReceive;
    }
    this.pendingContainerInfo.forEach(function (entry) {
      clearTimeout(entry.timer);
      entry.resolve(null);
    });
    this.pendingContainerInfo.clear();
    this.pendingBlobRevokes.forEach(function (objectUrl, timer) {
      clearTimeout(timer);
      if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(objectUrl);
      }
    });
    this.pendingBlobRevokes.clear();
    this.incomingFileListeners.clear();
    this.oauthRedirectListeners.clear();
    this.pendingOAuthRedirectResult = null;
    this.backEntries = [];
    this.recentDiagnostics = [];
    this.diagnosticListeners.clear();
    this.listenerAttached = false;
  }

  private async respondToNativeBack(requestId?: string): Promise<void> {
    let handled = false;
    try {
      handled = await this.dispatchBackPress();
    } catch (_err) {
      // Best-effort cleanup/fallback: failing back-press handler yields handled=false.
      handled = false;
    }
    if (this.isNativeWrapper()) {
      this.postControlEnvelope({
        type: 'NATIVE_BACK_RESULT',
        requestId: requestId,
        payload: { handled: handled },
      });
    }
  }

  private normalizeOAuthRedirectResult(
    payload?: Record<string, unknown>
  ): NativeOAuthRedirectResult | null {
    const data = payload || {};
    const outcome = data.outcome;
    if (outcome !== 'code' && outcome !== 'cancelled' && outcome !== 'error') {
      return null;
    }
    const result: NativeOAuthRedirectResult = { outcome: outcome as NativeOAuthOutcome };
    if (typeof data.code === 'string' && data.code.length > 0) {
      if (data.code.length > 4096) return null;
      result.code = data.code;
    }
    if (typeof data.state === 'string' && data.state.length > 0) {
      if (data.state.length > 512) return null;
      result.state = data.state;
    }
    if (typeof data.error === 'string' && data.error.length > 0) {
      if (data.error.length > 256) return null;
      result.error = data.error;
    }
    if (result.outcome === 'code' && !result.code) {
      return null;
    }
    return result;
  }

  private deliverOAuthRedirectResult(result: NativeOAuthRedirectResult): void {
    if (this.oauthRedirectListeners.size === 0) {
      this.pendingOAuthRedirectResult = result;
      this.recordDiagnostic(
        'info',
        'NATIVE_OAUTH_RESULT_PARKED',
        'Parked an OAuth redirect result until the app listens'
      );
      return;
    }
    this.oauthRedirectListeners.forEach((listener) => {
      this.notifyOAuthRedirectListener(listener, result);
    });
  }

  private notifyOAuthRedirectListener(
    listener: (result: NativeOAuthRedirectResult) => void,
    result: NativeOAuthRedirectResult
  ): void {
    try {
      listener(result);
    } catch (_err) {
      this.recordDiagnostic(
        'warn',
        'OAUTH_RESULT_LISTENER_FAILED',
        'An OAuth result listener threw; the remaining listeners still ran'
      );
    }
  }

  private normalizeIncomingFile(payload?: Record<string, unknown>): IncomingExternalFile | null {
    const data = payload || {};
    const filename = typeof data.filename === 'string' ? data.filename.trim() : '';
    if (!filename) {
      return null;
    }
    // A declared size over the import ceiling is refused before anything is buffered or decoded: the
    // envelope is the shell's own claim, so it is not trusted to be honest about it.
    if (typeof data.sizeBytes === 'number' && data.sizeBytes > MAX_JSON_BACKUP_BYTES) {
      this.recordDiagnostic(
        'warn',
        'INCOMING_FILE_TOO_LARGE',
        'Refused an incoming file the shell declared larger than the import limit'
      );
      return null;
    }
    const file: IncomingExternalFile = {
      filename: filename,
      mimeType: typeof data.mimeType === 'string' && data.mimeType ? data.mimeType : 'application/octet-stream',
      source: data.source === 'view' ? 'view' : 'share',
    };
    if (typeof data.sizeBytes === 'number' && data.sizeBytes >= 0) {
      file.sizeBytes = data.sizeBytes;
    }
    if (typeof data.base64Data === 'string' && data.base64Data) {
      // Refused on the encoded length, before the page decodes it into a byte array: an oversized
      // payload must not be able to allocate its decoded buffer first and be judged afterwards.
      if (!isIncomingBase64WithinLimit(data.base64Data)) {
        this.recordDiagnostic(
          'warn',
          'INCOMING_FILE_TOO_LARGE',
          'Refused an incoming file whose encoded payload exceeds the import limit'
        );
        return null;
      }
      file.base64Data = data.base64Data;
    }
    return file;
  }

  private normalizeContainerInfo(payload?: Record<string, unknown>): NativeContainerInfo {
    const data = payload || {};
    const info: NativeContainerInfo = {
      platform:
        data.platform === 'android' || data.platform === 'ios' || data.platform === 'web'
          ? data.platform
          : this.getPlatform(),
    };
    if (typeof data.appVersion === 'string') info.appVersion = data.appVersion;
    if (typeof data.webViewPackage === 'string') info.webViewPackage = data.webViewPackage;
    if (typeof data.webViewVersion === 'string') info.webViewVersion = data.webViewVersion;
    if (typeof data.webViewMajorVersion === 'number') info.webViewMajorVersion = data.webViewMajorVersion;
    if (typeof data.opfsSupportedInWebView === 'boolean') info.opfsSupportedInWebView = data.opfsSupportedInWebView;
    if (typeof data.origin === 'string') info.origin = data.origin;
    if (typeof data.isDebugBuild === 'boolean') info.isDebugBuild = data.isDebugBuild;
    if (typeof data.vaultSnapshotCount === 'number') info.vaultSnapshotCount = data.vaultSnapshotCount;
    if (typeof data.vaultTotalBytes === 'number') info.vaultTotalBytes = data.vaultTotalBytes;
    if (typeof data.lastVaultBackupAt === 'string' || data.lastVaultBackupAt === null) {
      info.lastVaultBackupAt = data.lastVaultBackupAt;
    }
    if (typeof data.appWebViewBytes === 'number') info.appWebViewBytes = data.appWebViewBytes;
    return info;
  }

  private ensureListenersAttached(): void {
    const win = getWindowRef();
    if (!win) {
      return;
    }

    if (!this.listenerAttached) {
      // The origin-less fallback goes through its own validated entry point, not the listener's:
      // `handleIncomingNativeMessage` would accept a call that carries no origin at all.
      win.__pedigreeBridgeReceive = (message: unknown) => {
        this.handleLegacyNativeMessage(message);
      };
      this.listenerAttached = true;
    }

    const androidObj = this.getAndroidObject();
    if (androidObj && androidObj !== this.boundAndroidObject) {
      this.detachAndroidListener();
      const handler = (event: AndroidWebMessageEvent) => {
        this.handleIncomingNativeMessage(event ? event.data : undefined, event ? event.origin : undefined);
      };
      if (typeof androidObj.addEventListener === 'function') {
        androidObj.addEventListener('message', handler);
      } else {
        androidObj.onmessage = handler;
      }
      this.boundAndroidObject = androidObj;
      this.boundMessageHandler = handler;
    }
  }

  private detachAndroidListener(): void {
    if (this.boundAndroidObject && this.boundMessageHandler) {
      if (typeof this.boundAndroidObject.removeEventListener === 'function') {
        this.boundAndroidObject.removeEventListener('message', this.boundMessageHandler);
      } else if (this.boundAndroidObject.onmessage === this.boundMessageHandler) {
        this.boundAndroidObject.onmessage = null;
      }
    }
    this.boundAndroidObject = null;
    this.boundMessageHandler = null;
  }

  private getAndroidObject(): AndroidPedigreeNativeObject | null {
    const win = getWindowRef();
    if (win && win.pedigreeNative && typeof win.pedigreeNative.postMessage === 'function') {
      return win.pedigreeNative;
    }
    return null;
  }

  private getIosHandler(): IosScriptMessageHandler | null {
    const win = getWindowRef();
    if (
      win &&
      win.webkit &&
      win.webkit.messageHandlers &&
      win.webkit.messageHandlers.pedigreeNative &&
      typeof win.webkit.messageHandlers.pedigreeNative.postMessage === 'function'
    ) {
      return win.webkit.messageHandlers.pedigreeNative;
    }
    return null;
  }

  private postControlEnvelope(envelope: NativeEnvelope): boolean {
    const platform = this.getPlatform();
    if (platform === 'android') {
      const androidObj = this.getAndroidObject();
      if (!androidObj) {
        return false;
      }
      try {
        androidObj.postMessage(JSON.stringify(envelope));
        return true;
      } catch (err) {
        this.recordDiagnostic(
          'error',
          'ANDROID_POST_MESSAGE_FAILED',
          err instanceof Error ? err.message : 'Failed posting message to Android'
        );
        return false;
      }
    }

    if (platform === 'ios') {
      const iosHandler = this.getIosHandler();
      if (!iosHandler) {
        return false;
      }
      try {
        iosHandler.postMessage(envelope);
        return true;
      } catch (err) {
        this.recordDiagnostic(
          'error',
          'IOS_POST_MESSAGE_FAILED',
          err instanceof Error ? err.message : 'Failed posting message to iOS'
        );
        return false;
      }
    }

    return false;
  }

  private triggerBrowserDownload(
    buffer: ArrayBuffer,
    filename: string,
    mimeType: string
  ): BinaryExportResult {
    if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof Blob === 'undefined') {
      return { ok: false, handledBy: 'error', error: 'Browser download APIs unavailable' };
    }
    try {
      const blob = new Blob([buffer], { type: mimeType });
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = filename;
      anchor.style.display = 'none';
      if (document.body) {
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
      } else {
        anchor.click();
      }
      const self = this;
      const revokeTimer = setTimeout(function () {
        self.pendingBlobRevokes.delete(revokeTimer);
        URL.revokeObjectURL(objectUrl);
      }, 10000);
      this.pendingBlobRevokes.set(revokeTimer, objectUrl);
      return { ok: true, handledBy: 'web-download' };
    } catch (err) {
      // Returned { ok: false, error } surfaces web-download failure to caller.
      return {
        ok: false,
        handledBy: 'error',
        error: err instanceof Error ? err.message : 'Browser download failed',
      };
    }
  }

  private recordDiagnostic(
    level: 'info' | 'warn' | 'error',
    code: string,
    message: string
  ): void {
    const entry: BridgeDiagnosticEvent = {
      timestamp: new Date().toISOString(),
      level: level,
      code: code,
      message: message,
    };
    this.recentDiagnostics.push(entry);
    if (this.recentDiagnostics.length > 50) {
      this.recentDiagnostics.shift();
    }
    this.diagnosticListeners.forEach((listener) => {
      try {
        listener(entry);
      } catch (_err) {
        // A failing diagnostic listener must neither block the others nor recurse: reporting it
        // notifies the same set again, so the guard makes the second pass a no-op.
        if (!this.reportingDiagnosticListenerFailure) {
          this.reportingDiagnosticListenerFailure = true;
          try {
            this.recordDiagnostic(
              'warn',
              'DIAGNOSTIC_LISTENER_FAILED',
              'A diagnostics listener threw while receiving an event'
            );
          } finally {
            this.reportingDiagnosticListenerFailure = false;
          }
        }
      }
    });
  }
}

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

export function createPedigreeBridgePlatformAdapter(
  nativeBridge: PedigreeBridge = pedigreeBridge,
  baseBridge?: import('@engine/bridge').IPlatformBridge,
  isOnline?: () => boolean
): import('@engine/bridge').IPlatformBridge {
  const resolveShellType = (): import('@engine/bridge').PlatformShellType => {
    const platform = nativeBridge.getPlatform();
    if (platform === 'android') return 'android-webview';
    if (platform === 'ios') return 'ios-wkwebview';
    return baseBridge ? baseBridge.shellType : 'web-browser';
  };

  const mergeCapabilities = (
    base: import('@engine/bridge').PlatformCapabilities
  ): import('@engine/bridge').PlatformCapabilities => {
    const nativeWrapped = nativeBridge.isNativeWrapper();
    const shell = nativeWrapped ? resolveShellType() : base.shell;
    return {
      ...base,
      shell,
      hasNativeBridge: nativeWrapped || base.hasNativeBridge,
      hasPersistentStorage: nativeWrapped || base.hasPersistentStorage,
      requiresIosStorageBridge: shell === 'ios-wkwebview' || base.requiresIosStorageBridge,
      canPrintDirect: nativeWrapped || base.canPrintDirect,
      canShareBinary: nativeWrapped || base.canShareBinary,
      hasHardwareBackNavigation: shell === 'android-webview' || base.hasHardwareBackNavigation,
    };
  };

  const fallbackCapabilities = (): import('@engine/bridge').PlatformCapabilities => {
    const nativeWrapped = nativeBridge.isNativeWrapper();
    const shell = resolveShellType();
    return {
      shell,
      hasNativeBridge: nativeWrapped,
      hasPersistentStorage: nativeWrapped,
      requiresIosStorageBridge: shell === 'ios-wkwebview',
      supportsOpfs: false,
      supportsIndexedDb: typeof indexedDB !== 'undefined',
      supportsWebSqlite: typeof WebAssembly !== 'undefined',
      supportsWebWorkers: typeof Worker !== 'undefined',
      canPrintDirect: nativeWrapped || (typeof window !== 'undefined' && typeof window.print === 'function'),
      canShareBinary: nativeWrapped,
      canAccessFileSystem: false,
      hasHardwareBackNavigation: shell === 'android-webview',
      hasNfc: false,
    };
  };

  return {
    get shellType() {
      return resolveShellType();
    },
    async detectCapabilities() {
      if (baseBridge) {
        return mergeCapabilities(await baseBridge.detectCapabilities());
      }
      return fallbackCapabilities();
    },
    getCapabilities() {
      if (baseBridge) {
        return mergeCapabilities(baseBridge.getCapabilities());
      }
      return fallbackCapabilities();
    },
    async exportBinary(options) {
      if (nativeBridge.isNativeWrapper() || !baseBridge) {
        const res = await nativeBridge.exportOrShareBinary(options);
        const handledBy: import('@engine/bridge').PlatformExportResult['handledBy'] =
          res.handledBy === 'android'
            ? 'native-android'
            : res.handledBy === 'ios'
              ? 'native-ios'
              : res.handledBy;
        return { ok: res.ok, handledBy, error: res.error };
      }
      return baseBridge.exportBinary(options);
    },
    async printDocument(options) {
      if (nativeBridge.isNativeWrapper() || !baseBridge) {
        return nativeBridge.requestPrint(options);
      }
      return baseBridge.printDocument(options);
    },
    openExternalUrl(url, purpose) {
      if (isOnline && !isOnline()) {
        return false;
      }
      if (nativeBridge.isNativeWrapper() || !baseBridge?.openExternalUrl) {
        return nativeBridge.openExternalUrl(url, purpose);
      }
      return baseBridge.openExternalUrl(url, purpose);
    },
    registerBackHandler(handler, priority = 0) {
      if (nativeBridge.isNativeWrapper() || !baseBridge) {
        return nativeBridge.registerBackHandler(handler, priority);
      }
      return baseBridge.registerBackHandler(handler, priority);
    },
    async invokeStorageBridge(operation) {
      if (operation.action === 'vaultSnapshot' && nativeBridge.isNativeWrapper()) {
        const opts = operation.options || {};
        const rawData = operation.data;
        const bytes =
          rawData instanceof Uint8Array
            ? rawData
            : typeof rawData === 'string' && typeof TextEncoder !== 'undefined'
              ? new TextEncoder().encode(rawData)
              : new Uint8Array(0);
        const formatCandidate = opts.format;
        const format: 'json' | 'sqlite' | 'zip' =
          formatCandidate === 'sqlite' || formatCandidate === 'zip' ? formatCandidate : 'json';
        const ok = await nativeBridge.syncBackupSnapshotToNative({
          snapshotId:
            typeof opts.snapshotId === 'string'
              ? opts.snapshotId
              : operation.key || `snapshot_${Date.now()}`,
          createdAt:
            typeof opts.createdAt === 'string' ? opts.createdAt : new Date().toISOString(),
          format,
          bytes,
          metadata:
            opts.metadata && typeof opts.metadata === 'object'
              ? (opts.metadata as Record<string, unknown>)
              : undefined,
        });
        return { ok, requestId: operation.requestId };
      }
      if (baseBridge?.invokeStorageBridge) {
        return baseBridge.invokeStorageBridge(operation);
      }
      return {
        ok: false,
        error: 'Native storage bridge unavailable',
        requestId: operation.requestId,
      };
    },
    logDiagnostic(level, code, message, meta) {
      baseBridge?.logDiagnostic(level, code, message, meta);
    },
    getDiagnosticEvents() {
      const nativeEvents = nativeBridge.getDiagnosticEvents().map((ev) => ({
        timestamp: ev.timestamp,
        level: ev.level,
        code: ev.code,
        message: ev.message,
      }));
      const engineEvents = baseBridge?.getDiagnosticEvents?.() ?? [];
      // Two rings, one list: the native shell records what the WebView host did, the engine bridge
      // records what the app did inside it. A reader that sees only the native ring cannot tell a
      // missing capability from a failed call.
      return [...engineEvents, ...nativeEvents].sort((a, b) =>
        a.timestamp.localeCompare(b.timestamp)
      );
    },
    onDiagnostic(listener) {
      const unsubscribeNative = nativeBridge.onDiagnostic((ev) => {
        listener({
          timestamp: ev.timestamp,
          level: ev.level,
          code: ev.code,
          message: ev.message,
        });
      });
      const unsubscribeEngine = baseBridge?.onDiagnostic?.(listener) ?? (() => {});
      return () => {
        unsubscribeNative();
        unsubscribeEngine();
      };
    },
    openDevPanel() {
      return nativeBridge.openDevPanel();
    },
    async getContainerInfo(timeoutMs) {
      return nativeBridge.getNativeContainerInfo(timeoutMs);
    },
  };
}
