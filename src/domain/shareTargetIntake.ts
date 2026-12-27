/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The settle-and-report half of a browser share into Pedigree: it decides what
 * to keep, what to refuse, and it always ends with a sentence someone can read.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Share-target intake (`src/domain/shareTargetIntake.ts`).
 *
 * A `share_target` POST is answered by `src/sw.ts` before any page code runs, so the worker is the
 * only place that can decide what a share body means. The key layout it writes is owned by
 * `./shareTargetInbox`; this module owns the *decision* and the *words*, and takes storage through a
 * dependency so the whole matrix — accepted, too large, unreadable, text-only, empty, unwritable —
 * runs in a unit test instead of only in a real browser.
 *
 * Nothing here throws: the caller still owns the 303 redirect, so a refusal must be a value it can
 * report, never an exception that would strand the user. Messages carry counts and reasons only —
 * never a file name, a path or the shared text, all of which end up in diagnostics and in
 * `postMessage` payloads the page logs.
 *
 * Two gates run before anything is parsed, because a share body arrives from the network and the
 * worker is the only code standing in front of it:
 *
 * 1. **Origin.** The manifest's share target is a POST to the app root, which any site can also send
 *    (`multipart/form-data` is CORS-safelisted, so a `no-cors` cross-site POST needs no preflight).
 *    Only the browser's own share sheet — which sends no `Origin` and `Sec-Fetch-Site: none` — and
 *    this app's own pages are allowed to park a file; a `cross-site`/`same-site` request or a foreign
 *    `Origin` is refused with `foreign-origin`, so a drive-by page cannot make the restore prompt
 *    appear in an open tab.
 * 2. **Size before parse.** A declared `content-length` is refused early, and the body is then read
 *    through a bounded reader, so a chunked body that declares nothing stops at the cap instead of
 *    being buffered whole by `request.formData()`.
 */

import {
  SHARE_INBOX_CACHE,
  SHARE_INBOX_NAME_HEADER,
  SHARE_INBOX_SLOTS,
} from './shareTargetInbox';

/** Caps for the share inbox; `src/sw.ts` passes its own copies so the pinned invariants hold. */
const SHARE_INBOX_MAX_FILE_BYTES = 150 * 1024 * 1024;
const SHARE_INBOX_MAX_TOTAL_BYTES = 300 * 1024 * 1024;

/**
 * Overhead a multipart body carries beside its files: boundaries, part headers and the form fields.
 * The declared `content-length` covers the whole body, so an early refusal has to leave room for it.
 */
const SHARE_BODY_HEADER_ALLOWANCE_BYTES = 64 * 1024;

/**
 * Share text is a title, link and short note; 16,000 characters leaves room for a long note while
 * refusing a text bomb before any attached file is read or parked.
 */
export const SHARE_TEXT_MAX_CHARS = 16_000;

/**
 * True when a share POST declares a body larger than every file it is allowed to park.
 *
 * `request.formData()` buffers the whole body before the per-file caps can look at `file.size`, so a
 * body whose declared length already exceeds the total is refused before it is parsed. A missing or
 * unparsable `content-length` is not evidence of size: the per-file and total caps still run after
 * the parse, and a chunked body reaches them with its real byte counts.
 */
export function isDeclaredShareBodyTooLarge(
  declaredLength: string | null,
  maxTotalBytes: number = SHARE_INBOX_MAX_TOTAL_BYTES
): boolean {
  if (declaredLength === null) return false;
  const declared = Number(declaredLength);
  if (!Number.isFinite(declared) || declared <= 0) return false;
  return declared > maxTotalBytes + SHARE_BODY_HEADER_ALLOWANCE_BYTES;
}

/** Message type the worker posts to open clients after every share-target POST. */
export const SHARE_INTAKE_MESSAGE_TYPE = 'PEDIGREE_SHARE_INTAKE';

type ShareIntakeReason =
  | 'unreadable-body'
  | 'storage-failure'
  | 'too-large'
  | 'empty-file'
  | 'empty-payload'
  | 'text-only'
  | 'text-too-long'
  | 'foreign-origin';

export type ShareIntakeResult =
  | { status: 'accepted'; fileCount: number; totalBytes: number; skippedCount: number }
  | { status: 'rejected'; reason: ShareIntakeReason };

interface ShareIntakeCacheWriter {
  put(key: string, response: Response): Promise<void>;
  delete?(key: string): Promise<boolean | void>;
}

/** Everything the intake touches, so a test can answer without a browser. */
export interface ShareIntakeDeps {
  openCache(name: string): Promise<ShareIntakeCacheWriter>;
  keyForSlot(slot: number): string;
  maxFileBytes?: number;
  maxTotalBytes?: number;
  slots?: number;
  /**
   * The origin this worker serves. Required to judge a request that carries an `Origin` header: with
   * no origin to compare against, such a request is refused rather than trusted.
   */
  selfOrigin?: string;
}

interface ShareIntakeLogLine {
  level: 'info' | 'warn' | 'error';
  message: string;
}

const SHARE_INTAKE_REASONS: readonly ShareIntakeReason[] = [
  'unreadable-body',
  'storage-failure',
  'too-large',
  'empty-file',
  'empty-payload',
  'text-only',
  'text-too-long',
  'foreign-origin',
];

/**
 * True when a share POST did not come from this app's own origin.
 *
 * `Sec-Fetch-Site` is the deciding header: `cross-site` and `same-site` are somebody else's page, so
 * they are refused whatever else the request claims. The browser's own share-target POST carries
 * `none` (or no `Sec-Fetch-Site` at all in older engines), which is accepted as long as it brings no
 * foreign `Origin`. An explicit `Origin` — including the `null` a sandboxed frame sends — must equal
 * `selfOrigin`; when the caller supplies none, an `Origin` cannot be verified and is refused.
 */
export function isForeignShareRequest(
  headers: { get(name: string): string | null },
  selfOrigin?: string
): boolean {
  const site = headers.get('sec-fetch-site')?.trim().toLowerCase();
  if (site === 'cross-site' || site === 'same-site') return true;
  const origin = headers.get('origin')?.trim();
  if (!origin) return false;
  if (!selfOrigin) return true;
  return origin.toLowerCase() !== selfOrigin.trim().toLowerCase();
}

type BoundedShareBody =
  | { status: 'read'; bytes: ArrayBuffer }
  | { status: 'too-large' }
  | { status: 'unreadable' }
  | { status: 'no-stream' };

/**
 * Reads a request body up to `maxBytes`, cancelling the stream the moment the cap is crossed.
 *
 * `request.formData()` buffers whatever it is given, so a chunked share that declares no
 * `content-length` would be held in memory in full before the per-file caps could look at it. This
 * reader pulls the stream chunk by chunk and stops one chunk past the cap, which is the most a
 * multipart body can need beyond the files it carries. A request with no body stream (a test double,
 * or an engine that exposes none) reports `no-stream` so the caller keeps its old path.
 */
async function readBoundedShareBody(request: Request, maxBytes: number): Promise<BoundedShareBody> {
  const body = request.body;
  if (!body || typeof body.getReader !== 'function') return { status: 'no-stream' };
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { status: 'too-large' };
      }
      chunks.push(value);
    }
  } catch {
    // Returned { status: 'unreadable' } signals stream failure to caller.
    await reader.cancel().catch(() => undefined);
    return { status: 'unreadable' };
  }
  const buffer = new ArrayBuffer(total);
  const bytes = new Uint8Array(buffer);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { status: 'read', bytes: buffer };
}

/**
 * Narrows a `postMessage` payload back to a result. The page must not trust a message it did not
 * build itself, and an unknown reason would make `describeShareIntake` return nothing at all.
 */
export function isShareIntakeResult(value: unknown): value is ShareIntakeResult {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as { status?: unknown; reason?: unknown; fileCount?: unknown };
  if (candidate.status === 'accepted') return typeof candidate.fileCount === 'number';
  if (candidate.status !== 'rejected') return false;
  return SHARE_INTAKE_REASONS.includes(candidate.reason as ShareIntakeReason);
}

/** The one sentence the worker logs and the page records for a given outcome. */
export function describeShareIntake(result: ShareIntakeResult): ShareIntakeLogLine {
  if (result.status === 'accepted') {
    const files = `${result.fileCount} shared file${result.fileCount === 1 ? '' : 's'}`;
    const skipped =
      result.skippedCount > 0
        ? `; ${result.skippedCount} more were not stored (size limit or inbox slots)`
        : '';
    return { level: 'info', message: `${files} parked for import${skipped}` };
  }
  switch (result.reason) {
    case 'too-large':
      return {
        level: 'warn',
        message: 'A shared file was refused: it exceeds the import size limit',
      };
    case 'empty-file':
      return { level: 'warn', message: 'A shared file was refused: it is empty (0 bytes)' };
    case 'text-only':
      return {
        level: 'warn',
        message: 'A shared link or text arrived; only files can be imported',
      };
    case 'text-too-long':
      return { level: 'warn', message: 'A shared link or text was refused: it is too long' };
    case 'empty-payload':
      return { level: 'warn', message: 'A share arrived with no file, link or text' };
    case 'unreadable-body':
      return { level: 'error', message: 'A shared payload could not be read' };
    case 'storage-failure':
      return { level: 'error', message: 'A shared file could not be stored for import' };
    case 'foreign-origin':
      return {
        level: 'warn',
        message: 'A share from another site was refused; only this device and app can share files',
      };
  }
}

/** Reports whether the form carries a text/link payload, and whether any field is over the cap. */
function inspectTextPayload(form: FormData): { present: boolean; overLimit: boolean } {
  let present = false;
  let overLimit = false;
  for (const field of ['title', 'text', 'url']) {
    const value = form.get(field);
    if (typeof value !== 'string') continue;
    if (value.trim().length > 0) present = true;
    if (value.length > SHARE_TEXT_MAX_CHARS) overLimit = true;
  }
  return { present, overLimit };
}

/**
 * Reads the share body, parks the files it accepts in the inbox cache, and reports what happened.
 * Never throws and never leaves a partial write behind that the page would read as a whole file.
 */
export async function intakeSharedFiles(
  request: Request,
  deps: ShareIntakeDeps
): Promise<ShareIntakeResult> {
  const maxTotalBytes = deps.maxTotalBytes ?? SHARE_INBOX_MAX_TOTAL_BYTES;
  if (isForeignShareRequest(request.headers, deps.selfOrigin)) {
    return { status: 'rejected', reason: 'foreign-origin' };
  }
  if (isDeclaredShareBodyTooLarge(request.headers.get('content-length'), maxTotalBytes)) {
    return { status: 'rejected', reason: 'too-large' };
  }

  const body = await readBoundedShareBody(
    request,
    maxTotalBytes + SHARE_BODY_HEADER_ALLOWANCE_BYTES
  );
  if (body.status === 'too-large') return { status: 'rejected', reason: 'too-large' };
  if (body.status === 'unreadable') return { status: 'rejected', reason: 'unreadable-body' };

  let form: FormData;
  try {
    // A bounded read is handed back as a response with the original headers, so `FormData` still
    // sees the multipart boundary it needs — without ever holding more than the cap in memory.
    form =
      body.status === 'read'
        ? await new Response(body.bytes, { headers: request.headers }).formData()
        : await request.formData();
  } catch {
    // Returned { status: 'rejected' } signals unreadable share body to caller.
    return { status: 'rejected', reason: 'unreadable-body' };
  }

  const entries = form.getAll('files');
  const files =
    typeof File === 'undefined'
      ? []
      : entries.filter((entry): entry is File => entry instanceof File);
  const textPayload = inspectTextPayload(form);
  if (files.length === 0) {
    return { status: 'rejected', reason: textPayload.present ? 'text-only' : 'empty-payload' };
  }
  if (textPayload.overLimit) return { status: 'rejected', reason: 'text-too-long' };

  const maxFileBytes = deps.maxFileBytes ?? SHARE_INBOX_MAX_FILE_BYTES;
  const slots = deps.slots ?? SHARE_INBOX_SLOTS;

  let acceptedBytes = 0;
  const accepted: File[] = [];
  let sawEmptyFile = false;
  let sawOverLimitFile = false;
  for (const file of files) {
    if (file.size === 0) {
      sawEmptyFile = true;
      continue;
    }
    if (file.size > maxFileBytes || acceptedBytes + file.size > maxTotalBytes) {
      sawOverLimitFile = true;
      continue;
    }
    acceptedBytes += file.size;
    accepted.push(file);
  }
  if (accepted.length === 0) {
    return {
      status: 'rejected',
      reason: sawEmptyFile && !sawOverLimitFile ? 'empty-file' : 'too-large',
    };
  }

  const parked = accepted.slice(0, slots);
  try {
    const cache = await deps.openCache(SHARE_INBOX_CACHE);
    const writtenKeys: string[] = [];
    try {
      for (let slot = 0; slot < parked.length; slot += 1) {
        const file = parked[slot];
        const key = deps.keyForSlot(slot);
        await cache.put(
          key,
          // Read the bytes rather than handing the `File` to `Response`: a worker in a real browser
          // can pass it straight through, but a `File` from another realm (Node 22's undici against
          // jsdom's `File` under test) is rejected as a body, which parked nothing at all.
          new Response(await file.arrayBuffer(), {
            headers: {
              'content-type': file.type || 'application/octet-stream',
              [SHARE_INBOX_NAME_HEADER]: encodeURIComponent(file.name),
            },
          })
        );
        writtenKeys.push(key);
      }
    } catch (err) {
      for (const key of writtenKeys) {
        try {
          await cache.delete?.(key);
        } catch {
          // Best-effort rollback; the share is still reported as a storage failure.
        }
      }
      throw err;
    }
  } catch {
    // A cache write that fails mid-share (quota, eviction) is reported to the worker as a rejected
    // share: earlier slots are rolled back and the caller logs `storage-failure`.
    return { status: 'rejected', reason: 'storage-failure' };
  }

  return {
    status: 'accepted',
    fileCount: parked.length,
    totalBytes: parked.reduce((sum, file) => sum + file.size, 0),
    skippedCount: files.length - parked.length,
  };
}

/** Convenience for a worker that keys slots against its own registration scope. */
