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
 */

import {
  SHARE_INBOX_CACHE,
  SHARE_INBOX_NAME_HEADER,
  SHARE_INBOX_SLOTS,
  shareInboxKey,
} from './shareTargetInbox';

/** Caps for the share inbox; `src/sw.ts` passes its own copies so the pinned invariants hold. */
export const SHARE_INBOX_MAX_FILE_BYTES = 150 * 1024 * 1024;
export const SHARE_INBOX_MAX_TOTAL_BYTES = 300 * 1024 * 1024;

/**
 * Overhead a multipart body carries beside its files: boundaries, part headers and the form fields.
 * The declared `content-length` covers the whole body, so an early refusal has to leave room for it.
 */
const SHARE_BODY_HEADER_ALLOWANCE_BYTES = 64 * 1024;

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

export type ShareIntakeReason =
  | 'unreadable-body'
  | 'storage-failure'
  | 'too-large'
  | 'empty-payload'
  | 'text-only';

export type ShareIntakeResult =
  | { status: 'accepted'; fileCount: number; totalBytes: number; skippedCount: number }
  | { status: 'rejected'; reason: ShareIntakeReason };

export interface ShareIntakeCacheWriter {
  put(key: string, response: Response): Promise<void>;
}

/** Everything the intake touches, so a test can answer without a browser. */
export interface ShareIntakeDeps {
  openCache(name: string): Promise<ShareIntakeCacheWriter>;
  keyForSlot(slot: number): string;
  maxFileBytes?: number;
  maxTotalBytes?: number;
  slots?: number;
}

export interface ShareIntakeLogLine {
  level: 'info' | 'warn' | 'error';
  message: string;
}

const SHARE_INTAKE_REASONS: readonly ShareIntakeReason[] = [
  'unreadable-body',
  'storage-failure',
  'too-large',
  'empty-payload',
  'text-only',
];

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
    case 'text-only':
      return {
        level: 'warn',
        message: 'A shared link or text arrived; only files can be imported',
      };
    case 'empty-payload':
      return { level: 'warn', message: 'A share arrived with no file, link or text' };
    case 'unreadable-body':
      return { level: 'error', message: 'A shared payload could not be read' };
    case 'storage-failure':
      return { level: 'error', message: 'A shared file could not be stored for import' };
  }
}

/** True when the form carries any of the fields a text or link share uses. */
function carriesTextPayload(form: FormData): boolean {
  return ['title', 'text', 'url'].some((field) => {
    const value = form.get(field);
    return typeof value === 'string' && value.trim().length > 0;
  });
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
  if (isDeclaredShareBodyTooLarge(request.headers.get('content-length'), maxTotalBytes)) {
    return { status: 'rejected', reason: 'too-large' };
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return { status: 'rejected', reason: 'unreadable-body' };
  }

  const entries = form.getAll('files');
  const files =
    typeof File === 'undefined'
      ? []
      : entries.filter((entry): entry is File => entry instanceof File);
  if (files.length === 0) {
    return { status: 'rejected', reason: carriesTextPayload(form) ? 'text-only' : 'empty-payload' };
  }

  const maxFileBytes = deps.maxFileBytes ?? SHARE_INBOX_MAX_FILE_BYTES;
  const slots = deps.slots ?? SHARE_INBOX_SLOTS;

  let acceptedBytes = 0;
  const accepted: File[] = [];
  for (const file of files) {
    if (file.size > maxFileBytes) continue;
    if (acceptedBytes + file.size > maxTotalBytes) continue;
    acceptedBytes += file.size;
    accepted.push(file);
  }
  if (accepted.length === 0) {
    return { status: 'rejected', reason: 'too-large' };
  }

  const parked = accepted.slice(0, slots);
  try {
    const cache = await deps.openCache(SHARE_INBOX_CACHE);
    await Promise.all(
      parked.map((file, slot) =>
        cache.put(
          deps.keyForSlot(slot),
          new Response(file, {
            headers: {
              'content-type': file.type || 'application/octet-stream',
              [SHARE_INBOX_NAME_HEADER]: encodeURIComponent(file.name),
            },
          })
        )
      )
    );
  } catch {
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
export function inboxKeyForSlot(slot: number, baseUrl: string): string {
  return shareInboxKey(slot, baseUrl);
}
