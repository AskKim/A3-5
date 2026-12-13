#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The wire carries facts one way. This gate keeps the other file usable —
 * `docs/agent/team/ASK.md`, where one assistant, or Jamie or Frank, asks the other a question. It
 * fails a question with no time, no asker or no question, an answer that nobody dated, and a file
 * that is not plain text. Run it with `npm run verify:ask`.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Ask-line gate (`scripts/verify-ask.ts`). A question that loses its time, its asker or its
 * `- Question:` line cannot be answered by the other chat, and an `- Answer:` with no `- Answered:`
 * line is a claim with no date and no source. It fails on:
 *
 *   1. a file that is not plain text — invalid UTF-8, a NUL byte, a control character, or a JSON or
 *      HTML wrapper. Read as raw bytes with `node:fs`, so a tool with no app, no engine and no
 *      browser can read the same file;
 *   2. an entry missing its time, its asker (`Buffy A`, `Buffy B`, `Jamie` or `Frank`) or its
 *      `- Question:` line;
 *   3. an entry with text under `- Answer:` but no `- Answered:` line, or an empty one.
 *
 * `--file <path>` reads another copy instead of the log, so a deliberate broken entry can be shown
 * failing without touching the real file. Exit 0 only when every check above passes.
 */
import fs from 'node:fs';
import path from 'node:path';

const ASK_PATH = 'docs/agent/team/ASK.md';
const ENTRY_HEADING = /^###\s+(.+)$/;
const CLOCK = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}) (CST|CDT)$/;
const ASKERS = new Set(['Buffy A', 'Buffy B', 'Jamie', 'Frank']);
const FENCE = /^\s*```/;

interface Entry {
  /** 1-based line of the heading, so a failure points at the question it means. */
  line: number;
  heading: string;
  body: string;
}

/** The file to read: the ask line, or a copy named with `--file` for a deliberate-failure proof. */
function targetFile(): string {
  const index = process.argv.indexOf('--file');
  const named = index === -1 ? '' : (process.argv[index + 1] ?? '');
  return named === '' ? ASK_PATH : path.resolve(process.cwd(), named);
}

/** Split the heading into its clock and its asker; either half may be absent. */
function splitHeading(heading: string): { clock: string; asker: string } {
  const cleaned = heading.trim();
  const parts = cleaned.split(/\s+[—–-]\s+/);
  if (parts.length === 1) {
    const leading = /^[—–-]\s+(.+)$/.exec(cleaned);
    return leading === null
      ? { clock: cleaned, asker: '' }
      : { clock: '', asker: leading[1].trim() };
  }
  return { clock: parts[0].trim(), asker: parts.slice(1).join(' — ').trim() };
}

/** One entry per `### ` heading outside a fenced block; its body runs to the next heading. */
function readEntries(text: string): Entry[] {
  const entries: Entry[] = [];
  let fenced = false;
  const lines = text.split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (FENCE.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    const heading = ENTRY_HEADING.exec(line);
    if (heading) {
      entries.push({ line: index + 1, heading: heading[1].trim(), body: '' });
      continue;
    }
    if (entries.length > 0) {
      const last = entries[entries.length - 1];
      last.body += `${line}\n`;
    }
  }
  return entries;
}

/** The value of one `- Name:` line, or `''` when the line is absent or empty. */
function field(entry: Entry, name: string): string {
  const pattern = new RegExp(`^- ${name}:[ \\t]*(.*)$`, 'm');
  return (pattern.exec(entry.body)?.[1] ?? '').trim();
}

/** Whether the entry carries the label at all, empty or not. */
function hasLine(entry: Entry, name: string): boolean {
  return new RegExp(`^- ${name}:`, 'm').test(entry.body);
}

/** The word for an entry a failure can name, since its time may be the part that is missing. */
function entryLabel(heading: string): string {
  const { clock, asker } = splitHeading(heading);
  if (CLOCK.test(clock)) return asker || heading;
  return heading.replace(/^[—–-]\s*/, '').trim() || heading;
}

/** Plain-text problems: the file must open in a tool that has no engine, no app and no browser. */
function plainTextProblems(bytes: Buffer, text: string, file: string): string[] {
  const problems: string[] = [];
  if (!Buffer.from(text, 'utf8').equals(bytes)) {
    problems.push(`${file} is not valid UTF-8 — plain text only, so a tool with no engine can read it`);
  }
  if (bytes.includes(0)) {
    problems.push(`${file} holds a NUL byte — that is a binary file, not a plain-text question log`);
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
    problems.push(
      `${file} starts with "${first}" — a JSON or HTML wrapper is not plain text a tool can read without the app`
    );
  }
  return problems;
}

function main(): void {
  const file = targetFile();
  const relative = path.relative(process.cwd(), file).split(path.sep).join('/') || file;

  let bytes: Buffer;
  try {
    bytes = fs.readFileSync(file);
  } catch {
    console.error(
      `[verify:ask] FAIL — ${relative} is missing or unreadable; that file is how one assistant asks the other a question.`
    );
    process.exit(1);
  }
  const text = bytes.toString('utf8');
  const problems = plainTextProblems(bytes, text, relative);

  const entries = readEntries(text);
  const stamp = (entry: Entry): string => `${relative}:${entry.line} entry "${entryLabel(entry.heading)}"`;

  for (const entry of entries) {
    const { clock, asker } = splitHeading(entry.heading);
    if (!CLOCK.test(clock)) {
      problems.push(
        `${stamp(entry)} is missing its time (heading must read "### YYYY-MM-DD HH:MM CST|CDT — Buffy B")`
      );
    }
    if (asker === '') {
      problems.push(
        `${stamp(entry)} is missing its asker (end the heading with "— Buffy A", "— Buffy B", "— Jamie" or "— Frank")`
      );
    } else if (!ASKERS.has(asker)) {
      problems.push(
        `${stamp(entry)} names the asker "${asker}" — write "Buffy A", "Buffy B", "Jamie" or "Frank"`
      );
    }
    if (field(entry, 'Question') === '') {
      problems.push(`${stamp(entry)} is missing its question (add "- Question: ...")`);
    }
    if (field(entry, 'Answer') !== '') {
      if (!hasLine(entry, 'Answered')) {
        problems.push(
          `${stamp(entry)} has an answer but no "- Answered:" line — an answer nobody dated is a rumour (add the time and the commit, number or command it rests on)`
        );
      } else if (field(entry, 'Answered') === '') {
        problems.push(
          `${stamp(entry)} has an answer but its "- Answered:" line is empty — write the time and the commit, number or command the answer rests on`
        );
      }
    }
  }

  if (problems.length > 0) {
    console.error(`[verify:ask] FAIL — ${problems.length} problem(s) in ${relative}:`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }

  if (entries.length === 0) {
    console.log(`[verify:ask] PASS — no open questions; ${relative} read as plain text with no engine loaded.`);
    return;
  }

  const newest = entries[0];
  const { clock, asker } = splitHeading(newest.heading);
  const open = entries.filter((entry) => field(entry, 'Answer') === '').length;
  console.log(
    `[verify:ask] PASS — ${entries.length} question(s), ${open} open; newest ${clock} by ${asker}; ` +
      `${relative} read as plain text with no engine loaded.`
  );
}

main();
