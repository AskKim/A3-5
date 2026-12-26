/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When this device's clock is far from the server's time, the app shows a small
 * warning under the owner header. A keeper needs three things from it: the clock is off, the work
 * is safe, and fixing this device's date and time keeps due-date alerts on time. This test holds the
 * banner to those keeper words and keeps out the machine words it used to show.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The banner lives in `src/App.tsx`, which is boot-locked, so this reads the banner's source block
 * between its comment anchors and checks the words plus the `formatClockSkewHuman` call. The real
 * number formatting is checked through `formatClockSkewHuman(26 * 60_000)` and the two storage
 * formatter tests.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatClockSkewHuman } from '../../storage/storageProtection';

const ROOT_DIR = process.cwd();
const source = fs.readFileSync(path.join(ROOT_DIR, 'src/App.tsx'), 'utf8');
const start = source.indexOf('Clock Skew / Drift Nudge Banner');
const end = source.indexOf('Polite WebAssembly-Unavailable', start);
const banner = source.slice(start, end).replace(/&apos;/g, "'");

describe('the clock warning banner uses keeper words', () => {
  it('finds the clock warning block between its two comment anchors', () => {
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
  });

  it('keeps machine words out of the banner and keeps Dismiss', () => {
    for (const word of ['worker', 'sync', 'timestamp', 'compensated']) {
      expect(banner.toLowerCase()).not.toContain(word);
    }
    expect(banner).toContain('Dismiss');
  });

  it('names the real skew number in the title and says the device clock looks wrong', () => {
    expect(formatClockSkewHuman(26 * 60_000)).toBe('26 minutes off');
    expect(banner).toContain("This device's clock looks wrong");
    expect(banner).toContain('formatClockSkewHuman(connectivity.clockSkewMs)');
  });

  it('says dates saved now may be wrong, the edits are safe and points at this device date and time setting', () => {
    const flat = banner.replace(/\s+/g, ' ');
    expect(flat).toContain('Dates saved now may be wrong.');
    expect(flat).toContain('Your edits are still saved in the right order.');
    expect(flat).toContain(
      "Set this device's date and time to automatic so due-date alerts ring on time."
    );
  });
});
