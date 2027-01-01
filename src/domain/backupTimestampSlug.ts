/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Makes the date-and-random stamp used in download file names.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Timestamped backup slug helper (`src/domain/backupTimestampSlug.ts`), split out of
 * `syncAndExports.ts` so `supportBundle.ts` can name its file without loading the backup modules.
 */

import { nowEpochMs } from './models/helpers';

/** One two-digit number field, zero-padded for dates and times. */
export const padTwoDigits = (n: number): string => `${n}`.padStart(2, '0');

export function formatTimestampedBackupSlug(date: Date = new Date(nowEpochMs())): string {
  let suffix = '';
  try {
    const bytes = new Uint8Array(4);
    crypto.getRandomValues(bytes);
    const alphabet = '0123456789abcdefghijklmnopqrstuvwxyz';
    suffix = Array.from(bytes, (byte) => alphabet[byte % 36]).join('');
  } catch {
    // Older environments without Web Crypto still need a readable unique suffix.
    suffix = Math.floor(Math.random() * 36 ** 4)
      .toString(36)
      .padStart(4, '0');
  }
  // Machine file names use UTC with a Z so they sort and travel the same way on every device.
  return `${date.getUTCFullYear()}-${padTwoDigits(date.getUTCMonth() + 1)}-${padTwoDigits(date.getUTCDate())}-${padTwoDigits(date.getUTCHours())}${padTwoDigits(date.getUTCMinutes())}${padTwoDigits(date.getUTCSeconds())}Z-${suffix}`;
}
