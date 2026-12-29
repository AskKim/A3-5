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

import { toUint8Array, bytesToBase64Pure } from '@engine/binaryEncoding';
import { randomHexToken } from '@engine/primitives/randomToken';
import { MAX_JSON_BACKUP_BYTES } from '@engine/primitives/sanitization';
import type {
  NativeOAuthOutcome,
  NativeOAuthRedirectResult,
} from '@engine/bridge/nativeOAuth';

export type { NativeOAuthRedirectResult } from '@engine/bridge/nativeOAuth';

export type NativePlatform = 'android' | 'ios' | 'web';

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

export interface NativeEnvelope<TPayload extends Record<string, unknown> = Record<string, unknown>> {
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

export interface BinaryExportOptions {
  filename: string;
  mimeType: string;
  mode: 'save' | 'share';
  bytes: Uint8Array | ArrayBuffer;
}

export interface BinaryExportResult {
  ok: boolean;
  handledBy: 'android' | 'ios' | 'web-share' | 'web-download' | 'error';
  error?: string;
}

export interface NativePrintOptions {
  title?: string;
  orientation?: 'landscape' | 'portrait';
  htmlContent?: string;
}

export interface BackupSnapshotInput {
  snapshotId: string;
  createdAt: string;
  format: 'json' | 'sqlite' | 'zip';
  bytes: Uint8Array | ArrayBuffer;
  metadata?: Record<string, unknown>;
}

export interface NativeReminderEntry {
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

export interface BridgeDiagnosticEvent {
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  code: string;
  message: string;
}

export type BackHandler = () => boolean | Promise<boolean>;
export type DiagnosticEventListener = (event: BridgeDiagnosticEvent) => void;

export interface AndroidWebMessageEvent {
  data: unknown;
  origin?: string;
}

export interface AndroidPedigreeNativeObject {
  postMessage: (message: string | ArrayBuffer) => void;
  onmessage?: ((event: AndroidWebMessageEvent) => void) | null;
  addEventListener?: (type: 'message', listener: (event: AndroidWebMessageEvent) => void) => void;
  removeEventListener?: (type: 'message', listener: (event: AndroidWebMessageEvent) => void) => void;
}

export interface IosScriptMessageHandler {
  postMessage: (message: unknown) => void;
}

export interface WindowWithNativeBridge extends Window {
  pedigreeNative?: AndroidPedigreeNativeObject;
  webkit?: {
    messageHandlers?: {
      pedigreeNative?: IosScriptMessageHandler;
      [key: string]: IosScriptMessageHandler | undefined;
    };
  };
  __pedigreeBridgeReceive?: (message: unknown) => void;
}

export interface RegisteredBackEntry {
  id: number;
  priority: number;
  handler: BackHandler;
}

export interface PendingRequest<T> {
  resolve: (value: T) => void;
  timer: ReturnType<typeof setTimeout>;
}

export const ANDROID_ASSET_ORIGIN = 'https://appassets.androidplatform.net';

export function getWindowRef(): WindowWithNativeBridge | undefined {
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
export function readWindowOrigin(win: Window | null | undefined): string {
  if (!win || typeof win !== 'object') {
    return '';
  }
  const location = (win as { location?: { origin?: unknown } }).location;
  const origin = location && typeof location.origin === 'string' ? location.origin.trim() : '';
  return origin && origin !== 'null' ? origin : '';
}

export function toSlicedArrayBuffer(bytes: Uint8Array): ArrayBuffer {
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

export function createRequestId(prefix: string): string {
  return prefix + '_' + randomHexToken(6);
}

export function parseEnvelope(raw: unknown): NativeEnvelope | null {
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

