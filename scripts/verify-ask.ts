#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The ask line as a folder. One append-only file per author, so two questions
 * written at the same minute never touch the same file. This check fails an entry with no readable
 * Central time, no author, no question and no answer, an answer that nobody dated, an answer that
 * names no question, and a file that is not plain text.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Ask-line gate (`scripts/verify-ask.ts`, `npm run verify:ask`).
 *
 * The ask line is `docs/agent/team/ask/` — one file per author, plus the generated `INDEX.md`. This
 * gate keeps it readable:
 *
 *   1. the folder and every roster file exist, and nothing but the roster files and `INDEX.md` is in it;
 *   2. each file is plain text — a NUL byte, invalid UTF-8, a control character, a JSON or HTML
 *      wrapper fails. Read as raw bytes with `node:fs`, so a tool with no engine, no app and no
 *      browser can read the same file;
 *   3. each heading carries a Central time and the author who owns that file — an entry in the wrong
 *      file is a write into somebody else's file, which is the one rule the split exists to enforce;
 *   4. each entry carries a question or an answer, never both;
 *   5. an answer carries `- Answered:` and a `- Answers:` line naming a question that exists, because
 *      an answer with no date and no question is a claim nobody can follow.
 *
 * `--dir <path>` reads another folder instead of the real one, so a deliberately broken copy can be
 * shown failing. The index page is a separate gate: `npm run verify:ask-index`.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  ASK_AUTHORS,
  ASK_DIR,
  askEntryProblems,
  isAnswered,
  isCentralClock,
  plainTextProblems,
  readAskFiles,
} from './lib/teamAsk';

/** The folder to read: the ask line, or a copy named with `--dir` for a deliberate-failure proof. */
function targetDir(): string {
  const index = process.argv.indexOf('--dir');
  const named = index === -1 ? '' : (process.argv[index + 1] ?? '');
  return named === '' ? path.resolve(process.cwd(), ASK_DIR) : path.resolve(process.cwd(), named);
}

function main(): void {
  const dir = targetDir();
  const relative = path.relative(process.cwd(), dir).split(path.sep).join('/') || dir;
  if (!fs.existsSync(dir)) {
    console.error(`[verify:ask] FAIL — ${relative}/ is missing; that folder is how one assistant asks the other a question.`);
    process.exit(1);
  }
  const { files, problems } = readAskFiles(process.cwd(), relative);

  for (const file of files) {
    const bytes = fs.readFileSync(path.join(process.cwd(), file.file));
    problems.push(...plainTextProblems(bytes, bytes.toString('utf8'), file.file));
  }
  problems.push(...askEntryProblems(files, relative));

  const entries = files.flatMap((file) => file.entries);
  const open = entries.filter((entry) => entry.question !== '' && !isAnswered(files, entry, relative));
  if (entries.length === 0) {
    problems.push(
      `${relative}/ holds no entries — ask one with \`npm run ask:append -- --author <${ASK_AUTHORS.join('|')}> --question "…"\``
    );
  }

  if (problems.length > 0) {
    console.error(`[verify:ask] FAIL — ${problems.length} problem(s) in ${relative}/:`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }

  const newest = entries
    .filter((entry) => isCentralClock(entry.clock))
    .sort(
      (left, right) =>
        Date.parse(right.clock.replace(' CST', ' -06:00').replace(' CDT', ' -05:00')) -
        Date.parse(left.clock.replace(' CST', ' -06:00').replace(' CDT', ' -05:00'))
    )[0];
  const stamp = newest === undefined ? 'unreadable' : `${newest.clock} by ${newest.author}`;
  console.log(
    `[verify:ask] PASS — ${files.length} author file(s), ${entries.length} entry(s), ${open.length} open ` +
      `question(s); newest ${stamp}; read as plain text with no engine loaded, one writer per file.`
  );
}

main();
