/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared helpers for optional cloud app-folder sync: adds a request timeout, checks failed responses and tokens, reads file lists page by page and tracks uploaded operation ids.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * HTTP helpers for optional Cloud App-Folder Sync: `fetchWithTimeout`, `assertCloudResponseOk`, `requireCloudSyncToken`, `listPagedFiles`, `readBoundedResponseText`, `appendUploadedOpIds`, `CloudSyncTransportError`, `CloudSyncDownloadTooLargeError` and the `CloudSyncTransport` interface.
 */

import {
  CloudHttpClassification,
  CloudRemoteFileEntry,
  CloudSyncPersistedState,
  CloudSyncProvider,
  MAX_PERSISTED_UPLOADED_OP_IDS,
  classifyCloudHttpResponse,
  recordAcceptedResponseDateSkew,
  utf8ByteLength,
} from './shared';

export const CLOUD_REQUEST_TIMEOUT_MS = 20_000;

export function appendUploadedOpIds(
  state: CloudSyncPersistedState,
  provider: CloudSyncProvider,
  newOpIds: string[]
): CloudSyncPersistedState {
  if (newOpIds.length === 0) return state;
  const existing = state.uploadedOpIdsByProvider[provider] ?? [];
  const seen = new Set(existing);
  const merged = [...existing];
  for (const id of newOpIds) {
    if (id && !seen.has(id)) {
      seen.add(id);
      merged.push(id);
    }
  }
  const capped =
    merged.length > MAX_PERSISTED_UPLOADED_OP_IDS
      ? merged.slice(merged.length - MAX_PERSISTED_UPLOADED_OP_IDS)
      : merged;
  return {
    ...state,
    uploadedOpIdsByProvider: {
      ...state.uploadedOpIdsByProvider,
      [provider]: capped,
    },
  };
}

export async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = CLOUD_REQUEST_TIMEOUT_MS
): Promise<Response> {
  if (typeof fetch !== 'function') {
    throw new Error('Fetch API is unavailable in this runtime.');
  }
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer =
    controller !== null
      ? setTimeout(() => {
          try {
            controller.abort();
          } catch {
            // Ignore abort error
          }
        }, timeoutMs)
      : null;

  try {
    const res = await fetch(url, {
      ...init,
      signal: controller?.signal,
    });
    return res;
  } finally {
    if (timer !== null) {
      clearTimeout(timer);
    }
  }
}

export async function assertCloudResponseOk(
  provider: CloudSyncProvider,
  res: Response,
  isWriteOperation: boolean
): Promise<void> {
  if (res.ok) return;
  let bodyText = '';
  try {
    bodyText = await res.text();
  } catch {
    // Deliberately silent: the status code still classifies the failure; an unreadable body
    // only costs the message detail.
    bodyText = '';
  }
  const classification = classifyCloudHttpResponse({
    status: res.status,
    bodyText,
    isWriteOperation,
  });
  throw new CloudSyncTransportError(provider, classification);
}

export function requireCloudSyncToken(
  provider: CloudSyncProvider,
  getAccessToken: () => string | null,
  reason: string
): string {
  const token = getAccessToken();
  if (!token) {
    throw new CloudSyncTransportError(provider, {
      status: 401,
      kind: 'auth_expired_401',
      isQuotaBreakerTrigger: false,
      isAuthExpired: true,
      breakerStatusCode: null,
      reason,
    });
  }
  return token;
}

/** Thrown when a cloud download exceeds the caller's byte cap before or while buffering. */
export class CloudSyncDownloadTooLargeError extends Error {
  readonly provider: CloudSyncProvider;
  readonly maxBytes: number;

  constructor(provider: CloudSyncProvider, maxBytes: number) {
    super(`${provider} download exceeds the ${maxBytes}-byte cap.`);
    this.name = 'CloudSyncDownloadTooLargeError';
    this.provider = provider;
    this.maxBytes = maxBytes;
  }
}

/** Reads response text, refusing an oversized body from Content-Length or the stream before buffering it all. */
export async function readBoundedResponseText(
  provider: CloudSyncProvider,
  res: Response,
  maxBytes: number
): Promise<string> {
  const declaredLength = res.headers?.get?.('content-length');
  if (declaredLength != null && Number(declaredLength) > maxBytes) {
    try {
      await res.body?.cancel?.();
    } catch {
      // Ignore cancel failures; the size refusal still stands.
    }
    throw new CloudSyncDownloadTooLargeError(provider, maxBytes);
  }
  const body = res.body;
  if (!body || typeof body.getReader !== 'function') {
    const text = await res.text();
    if (utf8ByteLength(text) > maxBytes) {
      throw new CloudSyncDownloadTooLargeError(provider, maxBytes);
    }
    return text;
  }
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        try {
          await reader.cancel();
        } catch {
          // Ignore cancel failures; the size refusal still stands.
        }
        throw new CloudSyncDownloadTooLargeError(provider, maxBytes);
      }
      chunks.push(value);
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // Ignore a lock that was already released by cancel.
    }
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(merged);
}

/** Follow a provider's paging past its 200-file page, bounded against a looping cursor. */
export async function listPagedFiles(
  provider: CloudSyncProvider,
  requireToken: () => string,
  firstUrl: string,
  parse: (data: Record<string, unknown>, url: string) => { entries: CloudRemoteFileEntry[]; next?: string }
): Promise<CloudRemoteFileEntry[]> {
  const out: CloudRemoteFileEntry[] = [];
  const firstOrigin = new URL(firstUrl).origin;
  let url: string | undefined = firstUrl;
  for (let page = 0; page < 50 && url; page += 1) {
    const res = await fetchWithTimeout(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${requireToken()}` },
    });
    await assertCloudResponseOk(provider, res, false);
    const parsed = parse((await res.json()) as Record<string, unknown>, url);
    recordAcceptedResponseDateSkew(res);
    out.push(...parsed.entries);
    if (!parsed.next || parsed.next === url) {
      url = undefined;
      continue;
    }
    let nextOrigin: string;
    try {
      nextOrigin = new URL(parsed.next, url).origin;
    } catch {
      // A malformed next link cannot be trusted with the token; stop paging.
      url = undefined;
      continue;
    }
    // Never send the Bearer token to a next page on another origin.
    url = nextOrigin === firstOrigin ? parsed.next : undefined;
  }
  return out;
}

export class CloudSyncTransportError extends Error {
  readonly classification: CloudHttpClassification;
  readonly provider: CloudSyncProvider;

  constructor(provider: CloudSyncProvider, classification: CloudHttpClassification) {
    super(classification.reason);
    this.name = 'CloudSyncTransportError';
    this.provider = provider;
    this.classification = classification;
  }
}

export interface CloudSyncTransport {
  readonly provider: CloudSyncProvider;
  listFiles(): Promise<CloudRemoteFileEntry[]>;
  downloadFileText(file: CloudRemoteFileEntry, maxBytes?: number): Promise<string>;
  uploadJsonFile(
    fileName: string,
    jsonText: string,
    existingFileId?: string
  ): Promise<CloudRemoteFileEntry>;
  deleteFile(file: CloudRemoteFileEntry): Promise<void>;
}
