/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turns a set-aside copy's raw details (date, size and reason) into plain words a keeper can read, and adds up the space it takes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure formatter for the Quarantine Viewer (WO-59). Zero browser DOM and zero storage imports so
 * tests and the Developer console can both use it. The storage quarantine store was not found in
 * this build (see `QUARANTINE_LISTING_UNAVAILABLE_MESSAGE`), so this module formats the facts the
 * viewer will show and states the missing store honestly until one exists.
 */

import { formatByteSizePure } from './imageOptimizationSpec';

/** One corrupt or set-aside copy that a storage quarantine store preserved. */
export interface QuarantinedCopy {
  /** Stable key of the stored copy. */
  readonly id: string;
  /** Name the copy had before it was set aside. */
  readonly fileName: string;
  /** ISO-8601 date and time the copy was set aside. */
  readonly quarantinedAtIso: string;
  /** Size of the stored copy in bytes. */
  readonly byteSize: number;
  /** Short machine reason code recorded by storage when the copy was set aside. */
  readonly reason: string;
}

/** Shown by the viewer when no storage quarantine store can list set-aside copies. */
export const QUARANTINE_LISTING_UNAVAILABLE_MESSAGE =
  'Quarantine copies cannot be listed in this build: no storage quarantine store exists in the app or the engine yet, so there are no set-aside copies to show, download or delete.';

/** Count and total size of a quarantine listing. */
export interface QuarantineSummary {
  /** Number of stored copies. */
  readonly count: number;
  /** Total bytes the copies hold. */
  readonly totalBytes: number;
  /** Total bytes as readable text. */
  readonly totalLabel: string;
}

const REASON_LABELS: Readonly<Record<string, string>> = {
  corrupt_database: 'Database copy was damaged or could not be opened',
  corrupt_image: 'Image copy was damaged or could not be read',
  checksum_mismatch: 'Copy did not match its saved checksum',
  failed_integrity_check: 'Copy failed the integrity check',
  restore_failed: 'Copy was set aside after a failed restore',
};

/** Readable size of one stored copy; a missing or invalid size reads as `0 B`. */
export function formatQuarantineSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  return formatByteSizePure(bytes);
}

/** Readable date of an ISO-8601 stamp in UTC; anything unreadable reads as `Unknown date`. */
export function formatQuarantineDate(iso: string): string {
  const trimmed = typeof iso === 'string' ? iso.trim() : '';
  if (!trimmed) return 'Unknown date';
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return 'Unknown date';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

/** Plain-English label for a reason code; an unknown code names itself so nothing is guessed. */
export function quarantineReasonLabel(reason: string): string {
  const trimmed = typeof reason === 'string' ? reason.trim() : '';
  if (!trimmed) return 'No reason was recorded';
  const known = REASON_LABELS[trimmed.toLowerCase()];
  return known ?? `Set aside for another reason (${trimmed})`;
}

/** Total bytes a listing holds; invalid or negative sizes count as zero. */
export function estimateReclaimedBytes(entries: readonly QuarantinedCopy[]): number {
  return entries.reduce(
    (sum, entry) =>
      Number.isFinite(entry.byteSize) && entry.byteSize > 0 ? sum + entry.byteSize : sum,
    0
  );
}

/** Count and readable total size of a quarantine listing. */
export function summarizeQuarantine(entries: readonly QuarantinedCopy[]): QuarantineSummary {
  const totalBytes = estimateReclaimedBytes(entries);
  return {
    count: entries.length,
    totalBytes,
    totalLabel: formatQuarantineSize(totalBytes),
  };
}
