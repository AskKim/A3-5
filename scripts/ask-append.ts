#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one command an author runs to ask or to answer. It adds the entry to your
 * own file and rebuilds the index in the same step, so you never edit a file and never collide with
 * another author.
 *
 * `npm run ask:append -- --author bea --question "your question"`
 *
 * `npm run ask:append -- --author bea --answer "the answer" --answered "what it rests on" --answers "bo.md 2026-12-13 15:50 CST"`
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Ask append helper (`scripts/ask-append.ts`).
 *
 * Two kinds of entry, both in the writer's own file: a question (`--question`) and an answer
 * (`--answer`, `--answered`, `--answers`). The heading is stamped in `America/Chicago` and signed with
 * the short author name.
 *
 * It refuses, with exit 1 and nothing written:
 *   1. an author that is not on the roster (`bea`, `bo`, `terry`, `jamie`, `frank`, `casey`), naming the short
 *      name when a legacy `Buffy A` / `Buffy B` was used;
 *   2. a `--file` naming another author's file — that is the by-construction guarantee, not a habit;
 *   3. an entry that carries both a question and an answer, or neither, or an answer with no
 *      `--answered` and no `--answers`;
 *   4. an answer whose `--answers` names no question that exists;
 *   5. an author file with no entry marker, where a placement would be a guess.
 *
 * The index is rebuilt through `writeAskIndex`, so a hand-edited `INDEX.md` is fixed by the same command.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { appendAskEntry, ASK_AUTHORS, ASK_INDEX_PATH, WireRefusal } from './lib/teamAsk';

const USAGE = [
  `[ask:append] usage: npm run ask:append -- --author <${ASK_AUTHORS.join('|')}> --question "your question"`,
  `[ask:append]        npm run ask:append -- --author <${ASK_AUTHORS.join('|')}> --answer "the answer" --answered "what it rests on" --answers "<author>.md YYYY-MM-DD HH:MM CST|CDT"`,
].join('\n');

interface Request {
  author: string;
  file?: string;
  question?: string;
  answer?: string;
  answered?: string;
  answers?: string;
  extra: string[];
}

/** Every flag takes one value; a bare argument is a mistake worth naming. */
export function parseArgs(argv: string[]): Request {
  const request: Request = { author: '', extra: [] };
  const flags = new Set(['--author', '--file', '--question', '--answer', '--answered', '--answers']);
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!flags.has(arg)) {
      request.extra.push(arg);
      continue;
    }
    const value = argv[index + 1] ?? '';
    index += 1;
    switch (arg) {
      case '--author':
        request.author = value;
        break;
      case '--file':
        request.file = value;
        break;
      case '--question':
        request.question = value;
        break;
      case '--answer':
        request.answer = value;
        break;
      case '--answered':
        request.answered = value;
        break;
      default:
        request.answers = value;
        break;
    }
  }
  return request;
}

function main(): void {
  const request = parseArgs(process.argv.slice(2));
  if (request.author === '' || request.extra.length > 0) {
    if (request.extra.length > 0) console.error(`[ask:append] REFUSED — "${request.extra.join(' ')}" is not a flag; every part needs its name.`);
    console.error(USAGE);
    process.exit(1);
  }
  try {
    const result = appendAskEntry({
      author: request.author,
      question: request.question,
      answer: request.answer,
      answered: request.answered,
      answers: request.answers,
      file: request.file,
    });
    console.log(
      `[ask:append] PASS — one entry by ${request.author.trim().toLowerCase()} in ${result.file}; ` +
        `the file now holds ${result.count} entries and ${ASK_INDEX_PATH} was rebuilt.`
    );
  } catch (error) {
    if (error instanceof WireRefusal) {
      console.error(`[ask:append] REFUSED — ${error.message}`);
      console.error(USAGE);
      process.exit(1);
    }
    throw error;
  }
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main();
}
