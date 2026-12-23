// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: These tests prove the staging claim reader: one claim covers one whole plan,
 * two chats on different plans pass, a row-only hold is rejected, two live files on the same plan
 * fail and name both files, and a claim past its own hold becomes takeable — 8 hours for a work
 * chat, 1 hour for Buffy, neither shorter nor longer.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `scripts/lib/stagingClaims.ts` over throwaway claims folders in the OS temp folder, with a
 * fixed clock passed as `nowMs`. No module mock, no network and no writes outside the temp folder.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  BUFFY_HOLD_HOURS,
  WORK_CHAT_HOLD_HOURS,
  checkStagingClaims,
  chatClaimFileName,
} from '../stagingClaims';

const dirs: string[] = [];
const NOW = Date.parse('2026-12-21T12:00:00Z');
const HOUR_MS = 60 * 60 * 1000;
const ROW_ONLY_PROBLEM = 'must use row: * — rows are not claimed one at a time';

function claimsDir(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'staging-claims-'));
  dirs.push(dir);
  for (const [name, body] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), body);
  }
  return dir;
}

function stamp(offsetMs: number): string {
  return new Date(NOW + offsetMs).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function claim(options: {
  who?: string;
  chat: string;
  holder: 'work-chat' | 'buffy';
  heartbeatOffsetMs?: number;
  holds: Array<{ plan: string; row: string }>;
}): string {
  const heartbeat = stamp(options.heartbeatOffsetMs ?? 0);
  return [
    `who: ${options.who ?? (options.holder === 'buffy' ? 'buffy' : 'work-chat')}`,
    `chat: ${options.chat}`,
    `holder: ${options.holder}`,
    `claimed: ${stamp(-2 * HOUR_MS)}`,
    `heartbeat: ${heartbeat}`,
    'holds:',
    ...options.holds.flatMap((hold) => [`  - plan: ${hold.plan}`, `    row: ${hold.row}`]),
    '',
  ].join('\n');
}

afterEach(() => {
  for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('staging per-chat claims', () => {
  it('passes two chats claiming different whole plans', () => {
    const chatA = 'freebuff/aaaaaaaaaaaaaaaaaaaaaaaa';
    const chatB = 'freebuff/bbbbbbbbbbbbbbbbbbbbbbbb';
    const dir = claimsDir({
      [chatClaimFileName(chatA)]: claim({
        chat: chatA,
        holder: 'work-chat',
        holds: [{ plan: 'workorder-one.yaml', row: '*' }],
      }),
      [chatClaimFileName(chatB)]: claim({
        chat: chatB,
        holder: 'work-chat',
        holds: [{ plan: 'workorder-two.yaml', row: '*' }],
      }),
    });
    const result = checkStagingClaims(dir, NOW);
    expect(result.problems).toEqual([]);
    expect(result.live).toHaveLength(2);
    expect(result.takeable).toEqual([]);
    expect(result.summary.endsWith('no two live files hold the same plan.')).toBe(true);
  });

  it('fails two live files for the same plan and names both files', () => {
    const chatA = 'freebuff/aaaaaaaaaaaaaaaaaaaaaaaa';
    const chatB = 'freebuff/bbbbbbbbbbbbbbbbbbbbbbbb';
    const fileA = chatClaimFileName(chatA);
    const fileB = chatClaimFileName(chatB);
    const dir = claimsDir({
      [fileA]: claim({
        chat: chatA,
        holder: 'work-chat',
        holds: [{ plan: 'workorder-one.yaml', row: '*' }],
      }),
      [fileB]: claim({
        chat: chatB,
        holder: 'buffy',
        holds: [{ plan: 'workorder-one.yaml', row: '*' }],
      }),
    });
    const result = checkStagingClaims(dir, NOW);
    expect(result.problems).toHaveLength(1);
    expect(result.problems[0]).toContain(`claims/${fileA}`);
    expect(result.problems[0]).toContain(`claims/${fileB}`);
    expect(result.problems[0]).toContain('workorder-one.yaml');
    expect(result.problems[0]).toContain('one chat must take another plan');
  });

  it('rejects a row-only hold and asks for row: *', () => {
    const chat = 'freebuff/aaaaaaaaaaaaaaaaaaaaaaaa';
    const file = chatClaimFileName(chat);
    const dir = claimsDir({
      [file]: claim({
        chat,
        holder: 'work-chat',
        holds: [{ plan: 'workorder-one.yaml', row: 'ROW-ONE' }],
      }),
    });
    const result = checkStagingClaims(dir, NOW);
    expect(result.problems).toHaveLength(1);
    expect(result.problems[0]).toContain(`claims/${file}: hold 1 ${ROW_ONLY_PROBLEM}`);
    expect(result.live).toEqual([]);
  });

  it('rejects two old row ids on the same plan across two live files', () => {
    const chatA = 'freebuff/aaaaaaaaaaaaaaaaaaaaaaaa';
    const chatB = 'freebuff/bbbbbbbbbbbbbbbbbbbbbbbb';
    const dir = claimsDir({
      [chatClaimFileName(chatA)]: claim({
        chat: chatA,
        holder: 'work-chat',
        holds: [{ plan: 'workorder-one.yaml', row: 'ROW-ONE' }],
      }),
      [chatClaimFileName(chatB)]: claim({
        chat: chatB,
        holder: 'work-chat',
        holds: [{ plan: 'workorder-one.yaml', row: 'ROW-TWO' }],
      }),
    });
    const result = checkStagingClaims(dir, NOW);
    expect(result.problems).toHaveLength(2);
    expect(result.problems.every((problem) => problem.includes(ROW_ONLY_PROBLEM))).toBe(true);
    expect(result.live).toEqual([]);
  });

  it('keeps the work-chat hold at exactly 8 hours', () => {
    expect(WORK_CHAT_HOLD_HOURS).toBe(8);
    const chat = 'freebuff/aaaaaaaaaaaaaaaaaaaaaaaa';
    const file = chatClaimFileName(chat);
    const justLive = checkStagingClaims(
      claimsDir({
        [file]: claim({
          chat,
          holder: 'work-chat',
          heartbeatOffsetMs: -8 * HOUR_MS + 1000,
          holds: [{ plan: 'workorder-one.yaml', row: '*' }],
        }),
      }),
      NOW
    );
    expect(justLive.problems).toEqual([]);
    expect(justLive.live).toHaveLength(1);
    expect(justLive.takeable).toEqual([]);

    const expiredDir = claimsDir({
      [file]: claim({
        chat,
        holder: 'work-chat',
        heartbeatOffsetMs: -8 * HOUR_MS,
        holds: [{ plan: 'workorder-one.yaml', row: '*' }],
      }),
    });
    const expired = checkStagingClaims(expiredDir, NOW);
    expect(expired.problems).toEqual([]);
    expect(expired.live).toEqual([]);
    expect(expired.takeable).toHaveLength(1);
    expect(expired.takeable[0].file).toBe(file);
  });

  it('keeps the Buffy hold at exactly 1 hour', () => {
    expect(BUFFY_HOLD_HOURS).toBe(1);
    const chat = 'freebuff/bbbbbbbbbbbbbbbbbbbbbbbb';
    const file = chatClaimFileName(chat);
    const justLive = checkStagingClaims(
      claimsDir({
        [file]: claim({
          chat,
          holder: 'buffy',
          heartbeatOffsetMs: -HOUR_MS + 1000,
          holds: [{ plan: 'workorder-one.yaml', row: '*' }],
        }),
      }),
      NOW
    );
    expect(justLive.problems).toEqual([]);
    expect(justLive.live).toHaveLength(1);
    expect(justLive.takeable).toEqual([]);

    const expiredDir = claimsDir({
      [file]: claim({
        chat,
        holder: 'buffy',
        heartbeatOffsetMs: -HOUR_MS,
        holds: [{ plan: 'workorder-one.yaml', row: '*' }],
      }),
    });
    const expired = checkStagingClaims(expiredDir, NOW);
    expect(expired.problems).toEqual([]);
    expect(expired.live).toEqual([]);
    expect(expired.takeable).toHaveLength(1);
    expect(expired.takeable[0].holder).toBe('buffy');
  });

  it('lets a stale file stop conflicting so its plan is takeable', () => {
    const chatA = 'freebuff/aaaaaaaaaaaaaaaaaaaaaaaa';
    const chatB = 'freebuff/bbbbbbbbbbbbbbbbbbbbbbbb';
    const fileA = chatClaimFileName(chatA);
    const fileB = chatClaimFileName(chatB);
    const dir = claimsDir({
      [fileA]: claim({
        chat: chatA,
        holder: 'buffy',
        heartbeatOffsetMs: -2 * HOUR_MS,
        holds: [{ plan: 'workorder-one.yaml', row: '*' }],
      }),
      [fileB]: claim({
        chat: chatB,
        holder: 'work-chat',
        holds: [{ plan: 'workorder-one.yaml', row: '*' }],
      }),
    });
    const result = checkStagingClaims(dir, NOW);
    expect(result.problems).toEqual([]);
    expect(result.live.map((hold) => hold.file)).toEqual([fileB]);
    expect(result.takeable.map((hold) => hold.file)).toEqual([fileA]);
  });

  it('fails a per-chat file whose name does not match its chat', () => {
    const chat = 'freebuff/aaaaaaaaaaaaaaaaaaaaaaaa';
    const dir = claimsDir({
      'freebuff-wrong-name.md': claim({
        chat,
        holder: 'work-chat',
        holds: [{ plan: 'workorder-one.yaml', row: '*' }],
      }),
    });
    const result = checkStagingClaims(dir, NOW);
    expect(result.problems.some((problem) => problem.includes(`claims/${chatClaimFileName(chat)}`))).toBe(true);
  });

  it('reads a legacy plan-named claim as a whole-plan hold, with Buffy at 1 hour', () => {
    const chat = 'freebuff/cccccccccccccccccccccccc';
    const dir = claimsDir({
      'workorder-legacy.yaml.md': [
        'who: buffy',
        `chat: ${chat}`,
        `claimed: ${stamp(-2 * HOUR_MS)}`,
        `heartbeat: ${stamp(-2 * HOUR_MS)}`,
        '',
      ].join('\n'),
    });
    const result = checkStagingClaims(dir, NOW);
    expect(result.problems).toEqual([]);
    expect(result.takeable).toHaveLength(1);
    expect(result.takeable[0].plan).toBe('workorder-legacy.yaml');
    expect(result.takeable[0].row).toBe('*');
    expect(result.takeable[0].holder).toBe('buffy');
  });
});
