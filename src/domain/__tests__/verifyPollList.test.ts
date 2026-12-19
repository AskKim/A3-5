import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

/**
 * `verify:poll-list` enforces lesson 11: the memory jogger names every per-poll read, every A3-5 path
 * it names exists, and the archived lesson 11 rule text keeps the list. It reads `process.cwd()` and
 * takes `--jogger` / `--lessons` for scratch copies, so a scratch tree proves it fails closed.
 */
const REPO = process.cwd();
const TSX_BIN = path.join(REPO, 'node_modules', '.bin', 'tsx');
const scratchDirs: string[] = [];

const scratchTree = (files: Record<string, string>): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'poll-list-'));
  scratchDirs.push(dir);
  for (const [relative, body] of Object.entries(files)) {
    const file = path.join(dir, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body);
  }
  return dir;
};

const runGate = (cwd: string, args: string[] = []): { code: number; output: string } => {
  try {
    const output = execFileSync(TSX_BIN, [path.join(REPO, 'scripts', 'verify-poll-list.ts'), ...args], {
      cwd,
      encoding: 'utf8',
      stdio: 'pipe',
    });
    return { code: 0, output };
  } catch (error) {
    const failure = error as { status?: number; stdout?: string; stderr?: string };
    return { code: failure.status ?? 1, output: `${failure.stdout ?? ''}${failure.stderr ?? ''}` };
  }
};

const GOOD_JOGGER = [
  '# Jogger',
  'Read this first on every poll, then the per-assistant files.',
  '- Your per-assistant files are `agent/per-assistant/<name>/memory.md`, `tasks.md`, `scratch.md` and `self.md`.',
  '- Your per-chat wake card: `docs/agent/team/wake/`, one file per chat.',
  '- Every poll also reads the wire index `docs/agent/team/wire/INDEX.md` and your own wire file `docs/agent/team/wire/<author>.md`; the ask index `docs/agent/team/ask/INDEX.md`; `AskKim/buffy` `agent/team/STATE_OF_PLAY.md`; and the newest `AskKim/buffy` `agent/team/RULINGS_*.md` page.',
  '- The two free-time pages are `docs/agent/state/REMAINING_WORK.md` and `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`; every poll checks both.',
  '- When closing a row, read `docs/agent/state/FRIEND_READY_FLOOR.md`.',
].join('\n');

const GOOD_LESSON = [
  '### 11. Stale files',
  '**The rule.** Read `docs/agent/MEMORY_JOGGER.md`, the per-assistant files (`memory.md`, `tasks.md`, `scratch.md`, `self.md`), your wake card, `docs/agent/team/wire/INDEX.md` and your own wire file, `docs/agent/team/ask/INDEX.md`, `STATE_OF_PLAY.md`, the newest `RULINGS_*.md` page, `docs/agent/state/REMAINING_WORK.md`, `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`) and `docs/agent/state/FRIEND_READY_FLOOR.md`.',
].join('\n');

afterEach(() => {
  for (const dir of scratchDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('verify:poll-list', () => {
  it('passes when the jogger and lesson 11 name the full poll list and its paths exist', () => {
    const dir = scratchTree({
      'docs/agent/MEMORY_JOGGER.md': GOOD_JOGGER,
      'docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md': GOOD_LESSON,
      'docs/agent/team/wake/README.md': '# wake\n',
      'docs/agent/team/wire/INDEX.md': '# wire\n',
      'docs/agent/team/ask/INDEX.md': '# ask\n',
      'docs/agent/state/REMAINING_WORK.md': '# queue\n',
      'docs/agent/state/FRIEND_READY_FLOOR.md': '# floor\n',
    });
    const result = runGate(dir);
    expect(result.output).toContain('PASS');
    expect(result.code).toBe(0);
  });

  it('fails when the rule text disappears from the lesson 11 block', () => {
    const dir = scratchTree({
      'docs/agent/MEMORY_JOGGER.md': GOOD_JOGGER,
      'docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md': '# Lessons\n\n### 10. Other\n\nNothing here.\n',
      'docs/agent/team/wake/README.md': '',
      'docs/agent/team/wire/INDEX.md': '',
      'docs/agent/team/ask/INDEX.md': '',
      'docs/agent/state/REMAINING_WORK.md': '',
      'docs/agent/state/FRIEND_READY_FLOOR.md': '',
    });
    const result = runGate(dir);
    expect(result.code).toBe(1);
    expect(result.output).toContain('has no "### 11." lesson block');
  });

  it('fails when the jogger drops a poll read or names a page that is gone', () => {
    const dir = scratchTree({
      'docs/agent/MEMORY_JOGGER.md': (
        GOOD_JOGGER +
        '\n- Read `docs/agent/state/GONE_PAGE.md`.\n'
      ).replace(
        'Every poll also reads the wire index `docs/agent/team/wire/INDEX.md` and your own wire file `docs/agent/team/wire/<author>.md`; ',
        ''
      ),
      'docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md': GOOD_LESSON,
      'docs/agent/team/wake/README.md': '',
      'docs/agent/team/ask/INDEX.md': '',
      'docs/agent/state/REMAINING_WORK.md': '',
      'docs/agent/state/FRIEND_READY_FLOOR.md': '',
    });
    const result = runGate(dir);
    expect(result.code).toBe(1);
    expect(result.output).toContain('the wire index');
    expect(result.output).toContain('GONE_PAGE.md');
  });
});
