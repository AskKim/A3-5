/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared helpers for optional cloud app-folder sync: adds a request timeout, checks failed responses and tokens, reads file lists page by page and tracks uploaded operation ids.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * HTTP helpers for optional Cloud App-Folder Sync: `fetchWithTimeout`, `assertCloudResponseOk`, `requireCloudSyncToken`, `listPagedFiles`, `appendUploadedOpIds`, `CloudSyncTransportError` and the `CloudSyncTransport` interface.
 */

import {
  CloudHttpClassification,
  CloudRemoteFileEntry,
  CloudSyncPersistedState,
  CloudSyncProvider,
  MAX_PERSISTED_UPLOADED_OP_IDS,
  classifyCloudHttpResponse,
  recordAcceptedResponseDateSkew,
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

/** Follow a provider's paging past its 200-file page, bounded against a looping cursor. */
export async function listPagedFiles(
  provider: CloudSyncProvider,
  requireToken: () => string,
  firstUrl: string,
  parse: (data: Record<string, unknown>, url: string) => { entries: CloudRemoteFileEntry[]; next?: string }
): Promise<CloudRemoteFileEntry[]> {
  const out: CloudRemoteFileEntry[] = [];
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
    url = parsed.next && parsed.next !== url ? parsed.next : undefined;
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
  downloadFileText(file: CloudRemoteFileEntry): Promise<string>;
  uploadJsonFile(
    fileName: string,
    jsonText: string,
    existingFileId?: string
  ): Promise<CloudRemoteFileEntry>;
  deleteFile(file: CloudRemoteFileEntry): Promise<void>;
}
