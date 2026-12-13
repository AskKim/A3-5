/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A running total of the bytes this app has written to disk since the last
 * reset. The Storage Stress page resets it before a run and shows what the run wrote, so the keeper
 * can see the cost of a set instead of the whole site's footprint.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One module-level counter, fed by the one place every database write passes through
 * (`persistToDiskLocked` → the SQLite image bytes). It is memory-only on purpose: a total that
 * survived a reload would mix two runs, and the page only ever asks about the run it just started.
 */

let bytesWritten = 0;

/** Adds one persisted database image. Called from the adapter's single persistence seam. */
export function recordDatabaseBytesWritten(bytes: number): void {
  if (Number.isFinite(bytes) && bytes > 0) bytesWritten += bytes;
}

/** Starts a new run's total. */
export function resetDatabaseBytesWritten(): void {
  bytesWritten = 0;
}

/** Bytes written since the last reset. */
export function readDatabaseBytesWritten(): number {
  return bytesWritten;
}
