#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lesson 11 says a chat must read the short list of stale pages at every poll,
 * not once from memory. This check reads the memory jogger and the archived lesson 11 text, and
 * fails when one of those poll reads goes missing or when an A3-5 path the jogger names is gone.
 * Run it with `npm run verify:poll-list`.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Poll-list gate (`scripts/verify-poll-list.ts`). It enforces lesson 11 of
 * `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`: "At the start of every polling cycle or wake,
 * before deciding what to do, read the short list". Briefs are not stored in the repo, so the
 * enforceable part is the poll list and the paths it names:
 *
 *   1. `docs/agent/MEMORY_JOGGER.md` carries a line for each poll read: the jogger first, the four
 *      per-assistant files (`memory.md`, `tasks.md`, `scratch.md`, `self.md`), the wake card, the
 *      wire index, the reader's own wire file, the ask index, `STATE_OF_PLAY.md`, the newest
 *      `RULINGS_*.md`, `REMAINING_WORK.md`, `IDLE_WORK_SHAPES.md` and `FRIEND_READY_FLOOR.md`;
 *   2. every backticked A3-5 path in the jogger exists on disk (`AskKim/buffy` paths are external
 *      and skipped, as in `verify-reading-cycle`);
 *   3. `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md` still holds the `### 11.` block and its
 *      rule text still names every item of the poll list.
 *
 * `--jogger <path>` and `--lessons <path>` read scratch copies for a deliberate-failure proof.
 */
import fs from 'node:fs';
import path from 'node:path';

/** The standing memory every poll reads first; it carries the poll list. */
export const JOGGER_PATH = 'docs/agent/MEMORY_JOGGER.md';
/** The archived lessons log that holds lesson 11's rule text. */
export const LESSONS_PATH = 'docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md';

const REPO_PREFIXES = ['docs/', 'scripts/', 'src/', 'prompts/', 'public/', 'agent/', 'ideas/'];
const PATH_TOKEN = /`([^`]+)`/g;

export interface PollListOptions {
  root: string;
  joggerFile: string;
  joggerLabel: string;
  lessonsFile: string;
  lessonsLabel: string;
}

export interface PollListResult {
  problems: string[];
  pathsChecked: number;
  summary: string;
}

interface LineRule {
  name: string;
  test: (line: string) => boolean;
}

/** Each poll read the jogger must name, matched against a single line of the jogger. */
const JOGGER_READS: readonly LineRule[] = [
  {
    name: 'the memory jogger read first on every poll',
    test: (line) => /read this first on every poll/i.test(line),
  },
  {
    name: 'the four per-assistant files (memory.md, tasks.md, scratch.md, self.md)',
    test: (line) =>
      /per-assistant/i.test(line) &&
      ['memory.md', 'tasks.md', 'scratch.md', 'self.md'].every((name) => line.includes(name)),
  },
  {
    name: 'your own wake card under docs/agent/team/wake/',
    test: (line) => /wake card/i.test(line) && /docs\/agent\/team\/wake\//.test(line),
  },
  {
    name: 'the wire index (docs/agent/team/wire/INDEX.md)',
    test: (line) => /every poll/i.test(line) && line.includes('docs/agent/team/wire/INDEX.md'),
  },
  {
    name: 'your own wire file (docs/agent/team/wire/<author>.md)',
    test: (line) => /own wire file/i.test(line) && line.includes('docs/agent/team/wire/<author>.md'),
  },
  {
    name: 'the ask index (docs/agent/team/ask/INDEX.md)',
    test: (line) => line.includes('docs/agent/team/ask/INDEX.md'),
  },
  {
    name: 'the state-of-play page (STATE_OF_PLAY.md) in the poll list',
    test: (line) => /every poll/i.test(line) && line.includes('STATE_OF_PLAY.md'),
  },
  {
    name: 'the newest rulings page (RULINGS_*.md)',
    test: (line) => line.includes('RULINGS_'),
  },
  {
    name: 'the remaining-work page (docs/agent/state/REMAINING_WORK.md)',
    test: (line) => /every poll/i.test(line) && line.includes('docs/agent/state/REMAINING_WORK.md'),
  },
  {
    name: 'the idle-work shapes page (IDLE_WORK_SHAPES.md)',
    test: (line) => /every poll/i.test(line) && line.includes('IDLE_WORK_SHAPES.md'),
  },
  {
    name: 'the friend-ready floor page (docs/agent/state/FRIEND_READY_FLOOR.md)',
    test: (line) => /when closing a row/i.test(line) && line.includes('docs/agent/state/FRIEND_READY_FLOOR.md'),
  },
];

/** Each item lesson 11's own rule text must still name inside its `### 11.` block. */
const LESSON_11_ITEMS: readonly { name: string; test: (block: string) => boolean }[] = [
  { name: 'MEMORY_JOGGER.md', test: (block) => block.includes('MEMORY_JOGGER.md') },
  {
    name: 'the four per-assistant files',
    test: (block) =>
      block.includes('per-assistant') &&
      ['memory.md', 'tasks.md', 'scratch.md', 'self.md'].every((name) => block.includes(name)),
  },
  { name: 'the wake card', test: (block) => /wake card/i.test(block) },
  {
    name: 'the wire index and own wire file',
    test: (block) => block.includes('wire/INDEX.md') && /own wire file/i.test(block),
  },
  { name: 'the ask index', test: (block) => block.includes('ask/INDEX.md') },
  { name: 'the state-of-play page', test: (block) => block.includes('STATE_OF_PLAY.md') },
  { name: 'the newest rulings page', test: (block) => block.includes('RULINGS_') },
  { name: 'REMAINING_WORK.md', test: (block) => block.includes('REMAINING_WORK.md') },
  { name: 'IDLE_WORK_SHAPES.md', test: (block) => block.includes('IDLE_WORK_SHAPES.md') },
  { name: 'FRIEND_READY_FLOOR.md', test: (block) => block.includes('FRIEND_READY_FLOOR.md') },
];

function looksLikePath(token: string): boolean {
  if (token.includes('*') || token.includes('<') || token.includes(' ') || token.includes('…')) return false;
  return REPO_PREFIXES.some((prefix) => token.startsWith(prefix));
}

/** Pure check over the jogger and the lessons log at the paths given. */
export function checkPollList(options: PollListOptions): PollListResult {
  const problems: string[] = [];
  const { root, joggerFile, joggerLabel, lessonsFile, lessonsLabel } = options;
  let pathsChecked = 0;

  if (!fs.existsSync(joggerFile)) {
    problems.push(`${joggerLabel} is missing — it carries the poll list every chat reads`);
  } else {
    const lines = fs.readFileSync(joggerFile, 'utf8').replace(/\r\n/g, '\n').split('\n');
    for (const read of JOGGER_READS) {
      if (!lines.some((line) => read.test(line))) {
        problems.push(`${joggerLabel} has no line for ${read.name} — every poll must name it (lesson 11)`);
      }
    }
    for (let index = 0; index < lines.length; index += 1) {
      const tokens = [...lines[index].matchAll(PATH_TOKEN)].map((match) => match[1]);
      let owner = '';
      for (const token of tokens) {
        if (token === 'AskKim/buffy' || token === 'AskKim/staging' || token === 'AskKim/A3-5') {
          owner = token;
          continue;
        }
        if (!looksLikePath(token)) continue;
        if (owner === 'AskKim/buffy' || owner === 'AskKim/staging') {
          owner = '';
          continue;
        }
        owner = '';
        pathsChecked += 1;
        if (!fs.existsSync(path.join(root, token))) {
          problems.push(
            `${joggerLabel}:${index + 1} names the poll page \`${token}\`, which does not exist on disk — fix the pointer or the page`
          );
        }
      }
    }
  }

  if (!fs.existsSync(lessonsFile)) {
    problems.push(`${lessonsLabel} is missing — lesson 11's poll-list rule text lives there`);
  } else {
    const lines = fs.readFileSync(lessonsFile, 'utf8').replace(/\r\n/g, '\n').split('\n');
    const start = lines.findIndex((line) => /^### 11\.\s/.test(line));
    if (start === -1) {
      problems.push(
        `${lessonsLabel} has no "### 11." lesson block — the poll-list rule text is gone (read stale pages at every poll)`
      );
    } else {
      let end = lines.length;
      for (let index = start + 1; index < lines.length; index += 1) {
        if (/^#{2,3}\s/.test(lines[index])) {
          end = index;
          break;
        }
      }
      const block = lines.slice(start, end).join('\n');
      for (const item of LESSON_11_ITEMS) {
        if (!item.test(block)) {
          problems.push(
            `${lessonsLabel}:${start + 1} lesson 11 no longer names ${item.name} — the poll list's rule text must keep it`
          );
        }
      }
    }
  }

  const summary =
    `[verify:poll-list] PASS — ${joggerLabel} names all ${JOGGER_READS.length} poll reads ` +
    `(jogger, four per-assistant files, wake card, wire index and own wire file, ask index, state of play, ` +
    `newest rulings, remaining work, idle shapes, friend-ready floor), ${pathsChecked} A3-5 path(s) exist, ` +
    `and ${lessonsLabel} lesson 11 keeps the list.`;
  return { problems, pathsChecked, summary };
}

/** The value after one flag, or `null` when the flag is absent or carries no value. */
function flagValue(name: string): string | null {
  const index = process.argv.indexOf(name);
  if (index === -1) return null;
  const value = process.argv[index + 1];
  return value === undefined || value.startsWith('--') ? null : value;
}

function main(): void {
  const root = process.cwd();
  const joggerArgument = flagValue('--jogger');
  const lessonsArgument = flagValue('--lessons');
  const joggerFile =
    joggerArgument === null ? path.resolve(root, JOGGER_PATH) : path.resolve(root, joggerArgument);
  const lessonsFile =
    lessonsArgument === null ? path.resolve(root, LESSONS_PATH) : path.resolve(root, lessonsArgument);

  const result = checkPollList({
    root,
    joggerFile,
    joggerLabel: joggerArgument === null ? JOGGER_PATH : joggerArgument,
    lessonsFile,
    lessonsLabel: lessonsArgument === null ? LESSONS_PATH : lessonsArgument,
  });
  if (result.problems.length > 0) {
    console.error(`[verify:poll-list] FAIL — ${result.problems.length} problem(s):`);
    for (const problem of result.problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  console.log(result.summary);
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  main();
}
