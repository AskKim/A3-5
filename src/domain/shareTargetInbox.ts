/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The mailbox where a shared file waits for the app to pick it up.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * A manifest `share_target` with `method: POST` is answered by the service worker, which cannot touch
 * the page's IndexedDB/SQLite. Both sides can open the same Cache API storage, so the worker parks the
 * shared file under these keys and the incoming-file port collects it on the next launch.
 *
 * Kept in `@domain` because the two consumers live in different layers — `src/sw.ts` (worker entry)
 * and `src/app/ports/incomingFile.tsx` — and the key layout has to agree byte for byte. There is no
 * animal or pedigree vocabulary here; it is generic hand-off plumbing.
 */

export { SHARE_INBOX_CACHE } from './runtimeCacheNames';
/** Key prefix; a suffix of 0..SHARE_INBOX_SLOTS-1 addresses one shared file. */
export const SHARE_INBOX_PREFIX = '__shared-file-';
/** A share sheet can hand over several files; more than this is truncated rather than rejected. */
export const SHARE_INBOX_SLOTS = 3;
/** Header carrying the percent-encoded original file name (a Cache key cannot hold it). */
export const SHARE_INBOX_NAME_HEADER = 'x-shared-file-name';
/** Caps for the share inbox, shared by the worker handler and the intake parser. */
export const SHARE_INBOX_MAX_FILE_BYTES = 150 * 1024 * 1024;
export const SHARE_INBOX_MAX_TOTAL_BYTES = 300 * 1024 * 1024;

/** Absolute cache key for one slot; both sides must resolve it against the same base URL. */
export function shareInboxKey(slot: number, baseUrl: string): string {
  return new URL(`${SHARE_INBOX_PREFIX}${slot}`, baseUrl).toString();
}
