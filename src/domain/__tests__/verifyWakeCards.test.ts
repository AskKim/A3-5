/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests the wake-card gate. The real card home passes with no jogger check,
 * and a scratch card with a fourth field fails.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `checkWakeCards` from `scripts/lib/teamWake.ts`. The gate no longer reads a jogger; the
 * green case passes only the wake folder, and the failure case copies the real `README.md` and
 * `TEMPLATE.md` plus one invalid card into a scratch folder.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { checkWakeCards, WAKE_DIR } from '../../../scripts/lib/teamWake';

const ROOT = process.cwd();
const scratchDirs: string[] = [];

afterEach(() => {
  for (const dir of scratchDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('verify:wake-cards', () => {
  it('passes the real card home without reading a jogger', () => {
    const wakeDir = path.resolve(ROOT, ...WAKE_DIR.split('/'));
    const result = checkWakeCards({ root: ROOT, wakeDir, wakeLabel: WAKE_DIR });
    expect(result.problems).toEqual([]);
    expect(result.cards).toEqual([]);
    expect(result.summary).toContain('[verify:wake-cards] PASS');
    expect(result.summary).not.toContain('jogger');
  });

  it('fails a scratch card with a field outside the three', () => {
    const wakeDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wake-cards-'));
    scratchDirs.push(wakeDir);
    for (const name of ['README.md', 'TEMPLATE.md']) {
      fs.copyFileSync(path.join(ROOT, ...WAKE_DIR.split('/'), name), path.join(wakeDir, name));
    }
    fs.writeFileSync(
      path.join(wakeDir, 'bad-chat.md'),
      [
        '# Wake card — bad-chat',
        '',
        '- Wire mark: main `abcdef1234567890abcdef1234567890abcdef12` 2026-12-22 08:00 CST',
        '- Next step: do the work.',
        '- Proof line: npm run verify:wake-cards PASS.',
        '- Extra: not allowed.',
        '',
      ].join('\n')
    );
    const result = checkWakeCards({ root: wakeDir, wakeDir, wakeLabel: 'scratch/wake' });
    expect(result.problems.join('\n')).toContain('outside the three');
  });
});
