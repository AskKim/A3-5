/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests the poll read list gate against the real page and a scratch copy. A
 * full list passes, and a page that lost a required read fails and names the missing read.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `checkPollList` from `scripts/verify-poll-list.ts`. The green case reads the real
 * `docs/agent/rules/POLL_LIST.md`; the failure case writes a scratch root holding a copy of the
 * page with one read removed and the A3-5 paths it names, so only the missing read can fail.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { checkPollList, RULE_PATH } from '../../../scripts/verify-poll-list';

const ROOT = process.cwd();
const scratchDirs: string[] = [];

afterEach(() => {
  for (const dir of scratchDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

const scratchRule = (text: string): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'poll-list-'));
  scratchDirs.push(dir);
  for (const relative of [
    'docs/agent/team/wire/INDEX.md',
    'docs/agent/team/ask/INDEX.md',
    'docs/agent/state/REMAINING_WORK.md',
  ]) {
    const file = path.join(dir, ...relative.split('/'));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '# placeholder\n');
  }
  const ruleFile = path.join(dir, 'POLL_LIST.md');
  fs.writeFileSync(ruleFile, text);
  return ruleFile;
};

describe('verify:poll-list', () => {
  it('passes the real poll read list with every remaining read listed', () => {
    const ruleFile = path.join(ROOT, ...RULE_PATH.split('/'));
    const result = checkPollList({ root: ROOT, ruleFile, ruleLabel: RULE_PATH });
    expect(result.problems).toEqual([]);
    expect(result.summary).toContain('[verify:poll-list] PASS');
    expect(result.summary).not.toContain('jogger');
  });

  it('fails when a required read is missing from the list', () => {
    const real = fs.readFileSync(path.join(ROOT, ...RULE_PATH.split('/')), 'utf8');
    const withoutPointerSheet = real
      .split('\n')
      .filter((line) => !line.includes('WT_POINTERS.md'))
      .join('\n');
    expect(withoutPointerSheet).not.toBe(real);
    const ruleFile = scratchRule(withoutPointerSheet);
    const result = checkPollList({ root: path.dirname(ruleFile), ruleFile, ruleLabel: 'POLL_LIST.md' });
    expect(result.problems.length).toBeGreaterThan(0);
    expect(result.problems.join('\n')).toContain('has no entry for the working-together pointer sheet');
  });
});
