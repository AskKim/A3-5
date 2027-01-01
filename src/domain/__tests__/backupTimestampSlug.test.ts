/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Backup and error-log file names use UTC with a Z, so a file sorts and travels
 * the same way on every device.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Locale rule: anything a machine writes uses UTC. `formatTimestampedBackupSlug` formats the
 * skew-adjusted instant with UTC getters and marks it with `Z` in `YYYY-MM-DD-HHmmssZ-xxxx` order.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { formatTimestampedBackupSlug } from '../backupTimestampSlug';

const ORIGINAL_TZ = process.env.TZ;

beforeAll(() => {
  process.env.TZ = 'America/Chicago';
});

afterAll(() => {
  if (ORIGINAL_TZ === undefined) delete process.env.TZ;
  else process.env.TZ = ORIGINAL_TZ;
});

describe('backup timestamp slug — UTC with a Z', () => {
  it('names a file 2026-12-15-020000Z at 20:00 Central, not the local 2026-12-14-200000', () => {
    const slug = formatTimestampedBackupSlug(new Date('2026-12-15T02:00:00.000Z'));
    expect(slug).toMatch(/^2026-12-15-020000Z-[0-9a-z]{4}$/);
    expect(slug).not.toContain('2026-12-14');
    expect(slug).not.toContain('-200000');
  });

  it('keeps the same UTC timestamp for two files made in the same second', () => {
    const date = new Date('2026-12-26T14:30:12.000Z');
    expect(formatTimestampedBackupSlug(date)).toMatch(/^2026-12-26-143012Z-[0-9a-z]{4}$/);
  });
});
