#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Every author on the wire keeps their own file. This check reads those files and
 * fails an entry that has no time, no author, no gist, no claim or no note of what waits on whom; a
 * file where an author's entry sits in somebody else's file; an author file that is not plain text; and
 * a wire that has not been written for a week while `main` moved. It also fails an entry in `chats.md`
 * with no chat label, and any entry whose chat label is a person's name. An entry that quotes a size
 * must name the build it was measured on (its base) and its direction (keeper, dev preview, all
 * modules); an entry already on the wire when that rule landed is listed as legacy, not failed.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared-wire gate (`scripts/verify-wire.ts`, `npm run verify:wire`).
 *
 * The wire is `docs/agent/team/wire/` — one append-only file per author, so two chats can never
 * collide in one file. This gate keeps the channel readable:
 *
 *   1. the folder and every roster file exist, and nothing but the roster files and `INDEX.md` is in it;
 *      the roster is the six people plus `chats.md`, the one file an agent chat may write to;
 *   2. each file is plain text — a NUL byte, invalid UTF-8, a control character, a JSON or HTML
 *      wrapper fails. The file must work for a tool with no engine, so it is read as raw bytes with
 *      `node:fs` and nothing is imported from the app;
 *   3. each entry carries the wire's own three fields: `Did:`, `Ref:`, `Do not repeat:`;
 *   4. each heading carries a Central time and the author who owns that file — an entry in the wrong
 *      file is a write into somebody else's file, which is the one rule the split exists to enforce;
 *      every entry in `chats.md` also carries a chat label in its heading and on its own `Chat:` line,
 *      and no entry anywhere carries a chat label that is a person's name;
 *   5. the newest entry across all files is not older than seven days while `main` took a commit in
 *      that week, and the wire holds at least one entry;
 *   6. an entry that quotes a size names its base and its direction in the same entry (ledger row C1).
 *      The rule starts at `SIZE_BASE_RULE_DATE`; an entry written before it is printed as a LEGACY
 *      line, so the older numbers stay visible without failing history nobody can edit. The first 20
 *      legacy lines are printed; `--verbose` prints them all.
 *
 * `--dir <path>` reads another folder instead of the real wire, so a deliberately broken copy can be
 * shown failing. The index page is a separate gate: `npm run verify:wire-index`.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  isCentralClock,
  newestEntry,
  readAuthorFiles,
  WIRE_AUTHORS,
  WIRE_DIR,
  entryProblems,
  sizeClaimReport,
} from './lib/teamWire';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/** The folder to read: the wire, or a copy named with `--dir` for a deliberate-failure proof. */
function targetDir(): string {
  const index = process.argv.indexOf('--dir');
  const named = index === -1 ? '' : (process.argv[index + 1] ?? '');
  return named === '' ? path.resolve(process.cwd(), WIRE_DIR) : path.resolve(process.cwd(), named);
}

/** Plain-text problems: the file must open in a tool that has no engine, no app and no browser. */
function plainTextProblems(bytes: Buffer, text: string, file: string): string[] {
  const problems: string[] = [];
  if (!Buffer.from(text, 'utf8').equals(bytes)) {
    problems.push(`${file} is not valid UTF-8 — plain text only, so a tool with no engine can read it`);
  }
  if (bytes.includes(0)) {
    problems.push(`${file} holds a NUL byte — that is a binary file, not a plain-text log`);
  }
  const control = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.exec(text);
  if (control !== null) {
    const at = text.slice(0, control.index).split('\n').length;
    problems.push(
      `${file}:${at} holds control character U+${control[0].charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')} — plain text only`
    );
  }
  const first = text.trimStart().charAt(0);
  if (first === '{' || first === '<') {
    problems.push(`${file} starts with "${first}" — a JSON or HTML wrapper is not plain text a tool can read without the app`);
  }
  return problems;
}

/** A commit on `main` inside the last seven days, or `null`, or `undefined` when git cannot say. */
function mainMovedThisWeek(): string | null | undefined {
  const git = (args: string[]): string => {
    try {
      return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch {
      // A missing ref or a non-git checkout reads as unknown; the caller says so and does not fail.
      return '';
    }
  };
  const ref =
    git(['rev-parse', '--verify', '--quiet', 'origin/main']) ||
    git(['rev-parse', '--verify', '--quiet', 'main']) ||
    git(['rev-parse', '--verify', '--quiet', 'HEAD']);
  if (ref === '') return undefined;
  const since = new Date(Date.now() - SEVEN_DAYS_MS).toISOString();
  const moved = git(['log', '-1', '--format=%h %cI', `--since=${since}`, ref]);
  return moved === '' ? null : moved;
}

function main(): void {
  const dir = targetDir();
  const relative = path.relative(process.cwd(), dir).split(path.sep).join('/') || dir;
  if (!fs.existsSync(dir)) {
    console.error(`[verify:wire] FAIL — ${relative}/ is missing; the wire is the only channel between assistants.`);
    process.exit(1);
  }
  const { files, problems } = readAuthorFiles(process.cwd(), relative);

  for (const file of files) {
    const bytes = fs.readFileSync(path.join(process.cwd(), file.file));
    problems.push(...plainTextProblems(bytes, bytes.toString('utf8'), file.file));
  }
  problems.push(...entryProblems(files, relative));
  const sizeClaims = sizeClaimReport(files.flatMap((file) => file.entries));
  problems.push(...sizeClaims.problems);
  // History is listed, never failed: the rule cannot be applied backwards to entries nobody can edit.
  const legacyLimit = process.argv.includes('--verbose') ? sizeClaims.legacy.length : 20;
  for (const note of sizeClaims.legacy.slice(0, legacyLimit)) {
    console.log(`[verify:wire] LEGACY ${note}`);
  }
  if (sizeClaims.legacy.length > legacyLimit) {
    console.log(
      `[verify:wire] LEGACY … ${sizeClaims.legacy.length - legacyLimit} more predate the rule; --verbose lists them all`
    );
  }

  const total = files.reduce((sum, file) => sum + file.entries.length, 0);
  if (total === 0) {
    problems.push(
      `${relative}/ holds no entries — append one with \`npm run wire:append -- --author <${WIRE_AUTHORS.join('|')}> "what I did" "what I claim" "what waits on whom"\``
    );
  }

  let freshnessNote = '';
  const newest = newestEntry(files);
  if (newest !== null && total > 0) {
    const held = Date.parse(newest.clock.replace(' CST', ' -06:00').replace(' CDT', ' -05:00'));
    if (Date.now() - held > SEVEN_DAYS_MS) {
      const moved = mainMovedThisWeek();
      if (moved === undefined) {
        freshnessNote = '\n[verify:wire] note: no `main` ref is readable here, so the seven-day movement leg was skipped.';
      } else if (moved !== null) {
        const days = Math.floor((Date.now() - held) / (24 * 60 * 60 * 1000));
        problems.push(
          `${newest.file}:${newest.line} is the newest entry and it is ${days} days old, while main moved in that week (${moved}) — append what you measured`
        );
      }
    }
  }

  if (problems.length > 0) {
    console.error(`[verify:wire] FAIL — ${problems.length} problem(s) in ${relative}/:`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }

  const stamped = newest !== null && isCentralClock(newest.clock) ? `${newest.clock} by ${newest.author}` : 'unreadable';
  console.log(
    `[verify:wire] PASS — ${files.length} author file(s), ${total} entry(s); newest ${stamped}; ` +
      `read as plain text with no engine loaded, one writer per file.${freshnessNote}`
  );
}

main();
