#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lesson 11 says the pages that go stale while a chat sleeps are read at every
 * poll, not once from memory. This check reads the poll read list and fails when the list loses a
 * read or when an A3-5 path it names is gone. Run it with `npm run verify:poll-list`.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Poll-list gate (`scripts/verify-poll-list.ts`, `npm run verify:poll-list`).
 *
 * Lesson 11 of `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md` is a list of pages to read at the
 * start of every poll or wake. The list lives at `docs/agent/rules/POLL_LIST.md`, so the enforceable
 * shape is:
 *   1. the rule page still names each poll read in REQUIRED_READS;
 *   2. every backticked A3-5 path in the rule page exists on disk (`AskKim/buffy` paths are
 *      external and skipped).
 *
 * It checks the written list and its paths only; it cannot see whether a chat read them.
 * `--rule <path>` reads a scratch copy for a deliberate-failure proof.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** The rule page that holds lesson 11's poll read list. */
export const RULE_PATH = 'docs/agent/rules/POLL_LIST.md';

/** Only paths inside this repo can be checked; `AskKim/buffy` paths are in another repository. */
const REPO_PREFIXES = ['docs/', 'scripts/', 'src/', 'prompts/', 'public/'];
const BACKTICK_TOKEN = /`([^`]+)`/g;

export interface PollListOptions {
  root: string;
  ruleFile: string;
  ruleLabel: string;
}

export interface PollListResult {
  problems: string[];
  pathsChecked: number;
  summary: string;
}

interface RequiredRead {
  name: string;
  /** Strings that must all appear in the rule page for this read to count as listed. */
  tokens: string[];
}

/** The poll reads lesson 11 names. Each must still be present in the rule page. */
const REQUIRED_READS: readonly RequiredRead[] = [
  {
    name: 'the four per-assistant files (memory.md, tasks.md, scratch.md, self.md)',
    tokens: ['per-assistant', 'memory.md', 'tasks.md', 'scratch.md', 'self.md'],
  },
  { name: 'your own wake file under AskKim/buffy agent/team/wake/', tokens: ['agent/team/wake/<your seat>.md'] },
  {
    name: 'the working-together pointer sheet (WT_POINTERS.md)',
    tokens: ['WT_POINTERS.md'],
  },
  { name: 'the wire index (docs/agent/team/wire/INDEX.md)', tokens: ['docs/agent/team/wire/INDEX.md'] },
  {
    name: 'your own wire file (docs/agent/team/wire/<author>.md)',
    tokens: ['docs/agent/team/wire/<author>.md'],
  },
  { name: 'the ask index (docs/agent/team/ask/INDEX.md)', tokens: ['docs/agent/team/ask/INDEX.md'] },
  { name: 'the state-of-play page (STATE_OF_PLAY.md)', tokens: ['STATE_OF_PLAY.md'] },
  { name: 'the newest rulings page (RULINGS_*.md)', tokens: ['RULINGS_'] },
  {
    name: 'the Dev chat box artifact for lines newer than the watermark',
    tokens: ['agent/team/CHAT.md', 'marker'],
  },
  {
    name: 'the remaining-work page (docs/agent/state/REMAINING_WORK.md)',
    tokens: ['docs/agent/state/REMAINING_WORK.md'],
  },
  {
    name: 'the idle-work shapes page (IDLE_WORK_SHAPES.md)',
    tokens: ['IDLE_WORK_SHAPES.md'],
  },
  {
    name: 'the friend-ready floor page (FRIEND_READY_FLOOR.md)',
    tokens: ['FRIEND_READY_FLOOR.md'],
  },
];

function looksLikeRepoPath(token: string): boolean {
  if (token.includes('*') || token.includes('<') || token.includes(' ') || token.includes('…')) return false;
  if (token.includes('AskKim/')) return false;
  return REPO_PREFIXES.some((prefix) => token.startsWith(prefix));
}

/** Pure check over the rule page at the path given. */
export function checkPollList(options: PollListOptions): PollListResult {
  const problems: string[] = [];
  const { root, ruleFile, ruleLabel } = options;
  let pathsChecked = 0;

  if (!fs.existsSync(ruleFile)) {
    problems.push(`${ruleLabel} is missing — lesson 11's poll read list lives there`);
  } else {
    const ruleText = fs.readFileSync(ruleFile, 'utf8');
    for (const read of REQUIRED_READS) {
      const missing = read.tokens.filter((token) => !ruleText.includes(token));
      if (missing.length > 0) {
        problems.push(
          `${ruleLabel} has no entry for ${read.name} — every poll read must stay listed (missing: ${missing.join(', ')})`
        );
      }
    }
    for (const match of ruleText.matchAll(BACKTICK_TOKEN)) {
      const token = match[1].trim();
      if (!looksLikeRepoPath(token)) continue;
      pathsChecked += 1;
      const cleaned = token.replace(/\/$/, '');
      if (!fs.existsSync(path.join(root, ...cleaned.split('/')))) {
        problems.push(`${ruleLabel} names ${token}, which does not exist on disk`);
      }
    }
  }

  const summary =
    `[verify:poll-list] PASS — ${ruleLabel} names all ${REQUIRED_READS.length} poll reads and ${pathsChecked} A3-5 path(s) exist.`;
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
  const ruleArgument = flagValue('--rule');
  const ruleFile =
    ruleArgument === null ? path.resolve(root, RULE_PATH) : path.resolve(root, ruleArgument);

  const result = checkPollList({
    root,
    ruleFile,
    ruleLabel: ruleArgument === null ? RULE_PATH : ruleArgument,
  });
  if (result.problems.length > 0) {
    console.error(`[verify:poll-list] FAIL — ${result.problems.length} problem(s):`);
    for (const problem of result.problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  console.log(result.summary);
}

if (
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
) {
  main();
}
