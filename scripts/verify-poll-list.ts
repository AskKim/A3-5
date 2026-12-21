#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lesson 11 says the pages that go stale while a chat sleeps are read at every
 * poll, not once from memory. This check reads the poll read list and the memory jogger, and fails
 * when the list loses a read, when an A3-5 path it names is gone, or when the jogger loses its
 * pointer to the list. Run it with `npm run verify:poll-list`.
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
 *      external and skipped);
 *   3. `docs/agent/MEMORY_JOGGER.md` carries a pointer line to the rule page.
 *
 * It checks the written list and its paths only; it cannot see whether a chat read them.
 * `--rule <path>` and `--jogger <path>` read scratch copies for a deliberate-failure proof.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** The rule page that holds lesson 11's poll read list. */
export const RULE_PATH = 'docs/agent/rules/POLL_LIST.md';
/** The standing memory every poll reads first; it carries the pointer to the list. */
export const JOGGER_PATH = 'docs/agent/MEMORY_JOGGER.md';

/** Only paths inside this repo can be checked; `AskKim/buffy` paths are in another repository. */
const REPO_PREFIXES = ['docs/', 'scripts/', 'src/', 'prompts/', 'public/'];
const BACKTICK_TOKEN = /`([^`]+)`/g;

export interface PollListOptions {
  root: string;
  ruleFile: string;
  ruleLabel: string;
  joggerFile: string;
  joggerLabel: string;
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
  { name: 'the memory jogger read first on every poll', tokens: ['docs/agent/MEMORY_JOGGER.md'] },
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
    tokens: ['Dev chat box artifact', 'watermark'],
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

/** Pure check over the rule page and the memory jogger at the paths given. */
export function checkPollList(options: PollListOptions): PollListResult {
  const problems: string[] = [];
  const { root, ruleFile, ruleLabel, joggerFile, joggerLabel } = options;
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

  if (!fs.existsSync(joggerFile)) {
    problems.push(`${joggerLabel} is missing — every poll reads it first`);
  } else {
    const joggerText = fs.readFileSync(joggerFile, 'utf8');
    if (!joggerText.includes(RULE_PATH)) {
      problems.push(
        `${joggerLabel} has no pointer line to ${RULE_PATH} — every poll reads the jogger first, so it must name the poll read list`
      );
    }
  }

  const summary =
    `[verify:poll-list] PASS — ${ruleLabel} names all ${REQUIRED_READS.length} poll reads, ${pathsChecked} A3-5 path(s) exist, ` +
    `and ${joggerLabel} points to ${RULE_PATH}.`;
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
  const joggerArgument = flagValue('--jogger');
  const ruleFile =
    ruleArgument === null ? path.resolve(root, RULE_PATH) : path.resolve(root, ruleArgument);
  const joggerFile =
    joggerArgument === null ? path.resolve(root, JOGGER_PATH) : path.resolve(root, joggerArgument);

  const result = checkPollList({
    root,
    ruleFile,
    ruleLabel: ruleArgument === null ? RULE_PATH : ruleArgument,
    joggerFile,
    joggerLabel: joggerArgument === null ? JOGGER_PATH : joggerArgument,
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
