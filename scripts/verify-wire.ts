#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two assistants work in this repository and neither can read the other's chat,
 * so what each one measured is written into `docs/agent/team/WIRE.md`. This gate keeps that file
 * usable: every entry carries its Central time, its author, what was done and the commit or chat it
 * is about; the log cannot sit a week old while `main` moves; and the file stays plain text that a
 * tool can read with no engine loaded. Run it with `npm run verify:wire`.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared-wire gate (`scripts/verify-wire.ts`).
 *
 * `docs/agent/team/WIRE.md` is the channel between two chats on one repository. It is a log, not a
 * page, so nothing else here reads it: a missing time or a missing reference used to cost a whole
 * round trip to notice. It fails on:
 *
 *   1. a file that is not plain text — a NUL byte, invalid UTF-8, a control character, or a JSON or
 *      HTML wrapper. This is the point of the gate: the file must work for a tool that has no app, no
 *      engine and no browser, so it is read as raw bytes with `node:fs` and nothing else is imported;
 *   2. an entry missing its time, its author (`Buffy A` or `Buffy B`), its `Did:` line, its `Ref:`
 *      line (a commit or a chat) or its `Do not repeat:` line;
 *   3. a newest entry older than seven days while `main` took a commit in that same week;
 *   4. a log with no entries at all.
 *
 * `--file <path>` reads another copy instead of the log, so a deliberate broken entry can be shown
 * failing without touching the real file. Exit 0 only when every check above passes.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_FILE = 'docs/agent/team/WIRE.md';
const ENTRY_HEADING = /^###\s+(.+)$/;
const CLOCK = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}) (CST|CDT)$/;
const AUTHORS = new Set(['Buffy A', 'Buffy B']);
const FENCE = /^\s*```/;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/** The Central clock, used to prove a written time is the time Chicago was on that instant. */
const CENTRAL = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago',
  timeZoneName: 'short',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

interface Entry {
  /** 1-based line of the heading, so a failure points at the entry it means. */
  line: number;
  heading: string;
  body: string;
}

interface ParsedTime {
  instant: number;
  /** `2026-12-13 08:46 CST`, as written and as Chicago confirms it. */
  label: string;
}

/** The path to read: the log, or a copy named with `--file` for a deliberate-failure proof. */
function targetFile(): string {
  const index = process.argv.indexOf('--file');
  const named = index === -1 ? '' : (process.argv[index + 1] ?? '');
  return named === '' ? DEFAULT_FILE : path.resolve(process.cwd(), named);
}

/** Split the heading into its clock and its author; either half may be absent. */
function splitHeading(heading: string): { clock: string; author: string } {
  const cleaned = heading.trim();
  const parts = cleaned.split(/\s+[—–-]\s+/);
  if (parts.length === 1) {
    // A heading that starts with the dash has an author but no clock; keep them apart, so the
    // failure names the half that is really missing.
    const leading = /^[—–-]\s+(.+)$/.exec(cleaned);
    return leading === null
      ? { clock: cleaned, author: '' }
      : { clock: '', author: leading[1].trim() };
  }
  return { clock: parts[0].trim(), author: parts.slice(1).join(' — ').trim() };
}

/**
 * Turn `2026-12-13 08:46 CST` into an instant, and refuse a label that Chicago never read: a wrong
 * date, a wrong zone for the season, or a minute past 59. `Intl` is the clock here, not an assumption
 * about the offset.
 */
function parseCentral(label: string): ParsedTime | null {
  const match = CLOCK.exec(label);
  if (!match) return null;
  const [, year, month, day, hour, minute, zone] = match;
  const date = `${year}-${month}-${day}`;
  const offset = zone === 'CST' ? '-06:00' : '-05:00';
  const instant = Date.parse(`${date}T${hour}:${minute}:00${offset}`);
  if (Number.isNaN(instant)) return null;
  const parts = Object.fromEntries(
    CENTRAL.formatToParts(instant).map((part) => [part.type, part.value])
  );
  const written = `${date.slice(5)} ${hour}:${minute}`;
  const confirmed = `${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
  if (written !== confirmed || parts.timeZoneName !== zone) return null;
  return { instant, label };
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

/** The value of one `- Name:` line in an entry, or `''` when the line is absent or empty. */
function field(entry: Entry, name: string): string {
  const pattern = new RegExp(`^- ${name}:[ \\t]*(.*)$`, 'm');
  return (pattern.exec(entry.body)?.[1] ?? '').trim();
}

/** The word for an entry a failure can name, since its time may be the part that is missing. */
function entryLabel(heading: string): string {
  const { clock, author } = splitHeading(heading);
  if (CLOCK.test(clock)) return author || heading;
  return heading.replace(/^[—–-]\s*/, '').trim() || heading;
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
    console.error(`[verify:wire] FAIL — ${relative} is missing or unreadable; the shared wire is the only channel two assistants have.`);
    process.exit(1);
  }
  const text = bytes.toString('utf8');
  const problems = plainTextProblems(bytes, text, relative);

  const entries = readEntries(text);
  const stamp = (entry: Entry): string => `${relative}:${entry.line} entry "${entryLabel(entry.heading)}"`;

  if (entries.length === 0) {
    problems.push(`${relative} holds no entries — append one under the PART 2 line with time, author, Did, Ref and Do not repeat`);
  }

  let newest: ParsedTime | null = null;
  for (const entry of entries) {
    const { clock, author } = splitHeading(entry.heading);
    const time = parseCentral(clock);
    if (!CLOCK.test(clock)) {
      problems.push(
        `${stamp(entry)} is missing its time (heading must read "### YYYY-MM-DD HH:MM CST|CDT — Buffy A")`
      );
    } else if (time === null) {
      problems.push(
        `${stamp(entry)} has a clock that America/Chicago never reads ("${clock}") — check the date, the time and CST versus CDT`
      );
    }
    if (author === '') {
      problems.push(
        `${stamp(entry)} is missing its author (end the heading with "— Buffy A" or "— Buffy B")`
      );
    } else if (!AUTHORS.has(author)) {
      problems.push(
        `${stamp(entry)} names the author "${author}" — write "Buffy A" or "Buffy B" so the other one knows who measured it`
      );
    }
    if (field(entry, 'Did') === '') {
      problems.push(`${stamp(entry)} is missing what was measured or done (add "- Did: ...")`);
    }
    if (field(entry, 'Ref') === '') {
      problems.push(`${stamp(entry)} is missing its reference (add "- Ref: commit <sha> or chat <name>")`);
    }
    if (field(entry, 'Do not repeat') === '') {
      problems.push(`${stamp(entry)} is missing what the other must not repeat (add "- Do not repeat: ...")`);
    }
    // Entries are newest first, so the first parsed time is the newest one written.
    if (newest === null && time !== null) newest = time;
  }

  let freshnessNote = '';
  if (newest !== null && Date.now() - newest.instant > SEVEN_DAYS_MS) {
    const moved = mainMovedThisWeek();
    if (moved === undefined) {
      freshnessNote = '\n[verify:wire] note: no `main` ref is readable here, so the seven-day movement leg was skipped.';
    } else if (moved !== null) {
      const days = Math.floor((Date.now() - newest.instant) / (24 * 60 * 60 * 1000));
      problems.push(
        `${stamp(entries[0])} is the newest entry and it is ${days} days old, while main moved in that week (${moved}) — append what you measured`
      );
    }
  }

  if (problems.length > 0) {
    console.error(`[verify:wire] FAIL — ${problems.length} problem(s) in ${relative}:`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }

  const newestEntry = entries[0];
  const newestTime = parseCentral(splitHeading(newestEntry.heading).clock);
  console.log(
    `[verify:wire] PASS — ${entries.length} entry(s); newest ${newestTime?.label ?? 'unreadable'} by ` +
      `${splitHeading(newestEntry.heading).author}; ${relative} read as plain text with no engine loaded.${freshnessNote}`
  );
}

main();
