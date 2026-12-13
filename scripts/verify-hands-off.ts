#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Chats share this repository and cannot see each other's file set, so
 * `docs/agent/team/HANDS_OFF.md` is the list a chat reads before it opens a gate, the chunk budget,
 * the merge train or a plan file. This gate keeps that list usable: every row names its path, who
 * holds it, until when and why; every path is real; one path has one row; and a claim whose time
 * passed more than a day ago has to go. Run it with `npm run verify:hands-off`.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Hands-off list gate (`scripts/verify-hands-off.ts`).
 *
 * The file is a Markdown table with four columns — path, held by, until, why — and no room for
 * cleverness. It fails on:
 *
 *   1. a row that is not four cells, has no owner, no until, or no reason — an empty cell warns
 *      nobody, so a row that cannot say who holds it and for how long is not a row;
 *   2. an until the gate cannot read: it accepts `2026-12-14 18:00 CST|CDT`, a bare
 *      `2026-12-14` (the whole day, Central) or the phrase `until the branch lands`;
 *   3. a path that does not exist — a claim on a deleted file hides the rename that would have
 *      prevented the collision, and a folder claim must end in `/`;
 *   4. the same path in two rows — two owners on one file is exactly the blind spot the list exists
 *      to close;
 *   5. a timed claim whose until passed more than 24 hours ago and was never removed. A stale claim
 *      is the failure this file exists to prevent, so it is a failure and not a note.
 *
 * `--file <path>` reads another copy instead of the real list, so a deliberate broken row can be
 * shown failing without touching the tracked file. Exit 0 only when no row above fails.
 */
import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_FILE = 'docs/agent/team/HANDS_OFF.md';
/** A claim with no end time: it ends when that chat's branch lands, or is abandoned. */
const OPEN_ENDED = /^until the branch lands$/i;
/** `2026-12-14 18:00 CST`, the Central clock the team files use. */
const STAMP = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}) (CST|CDT)$/;
/** A whole Central day, written as a date. */
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const SEPARATOR = /^:?-{3,}:?$/;
const DAY_MS = 24 * 60 * 60 * 1000;
/** The grace after an until time before the row counts as stale. */
const STALE_GRACE_MS = DAY_MS;

const centralDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Chicago',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

interface Row {
  /** 1-based line in the file, so a failure points at the row it means. */
  line: number;
  cells: string[];
}

/** The path to read: the list, or a copy named with `--file` for a deliberate-failure proof. */
function targetFile(): string {
  const index = process.argv.indexOf('--file');
  const named = index === -1 ? '' : (process.argv[index + 1] ?? '');
  return named === '' ? DEFAULT_FILE : path.resolve(process.cwd(), named);
}

/** A cell without its backticks or padding; an empty cell stays empty. */
function clean(cell: string): string {
  return cell.replace(/`/g, '').trim();
}

/** Table body rows only: the header and the `| --- |` separator are not claims. */
function readRows(text: string): Row[] {
  const rows: Row[] = [];
  const lines = text.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line.startsWith('|') || !line.endsWith('|')) continue;
    const cells = line
      .slice(1, -1)
      .split('|')
      .map((cell) => cell.trim());
    if (cells.length === 0) continue;
    if (cells.every((cell) => SEPARATOR.test(cell))) continue;
    if (clean(cells[0]).toLowerCase() === 'path') continue;
    rows.push({ line: index + 1, cells });
  }
  return rows;
}

/** The Central day `days` days before `date`, as `YYYY-MM-DD`. */
function dayBefore(date: string, days: number): string {
  return new Date(Date.parse(`${date}T12:00:00Z`) - days * DAY_MS).toISOString().slice(0, 10);
}

/**
 * How a claim ends: `open` for `until the branch lands`, `timed` for a readable date or stamp, and
 * `unreadable` for anything else — an until nobody can compare is not a date.
 */
type Until =
  | { kind: 'open' }
  | { kind: 'timed'; end: number }
  | { kind: 'unreadable' };

function parseUntil(value: string): Until {
  if (OPEN_ENDED.test(value)) return { kind: 'open' };
  const stamp = STAMP.exec(value);
  if (stamp) {
    const [, year, month, day, hour, minute, zone] = stamp;
    const offset = zone === 'CST' ? '-06:00' : '-05:00';
    const end = Date.parse(`${year}-${month}-${day}T${hour}:${minute}:00${offset}`);
    return Number.isNaN(end) ? { kind: 'unreadable' } : { kind: 'timed', end };
  }
  const date = DAY.exec(value);
  if (date) {
    const end = Date.parse(`${date[1]}-${date[2]}-${date[3]}T23:59:59-06:00`);
    return Number.isNaN(end) ? { kind: 'unreadable' } : { kind: 'timed', end };
  }
  return { kind: 'unreadable' };
}

/** True when a timed claim ended more than a day ago: the row should have been removed. */
function isStale(until: Until, now: number): boolean {
  if (until.kind !== 'timed') return false;
  if (now - until.end > STALE_GRACE_MS) return true;
  // A date-only claim is compared by Central day, so a few hours of offset cannot flip it early.
  return until.end <= Date.parse(`${dayBefore(centralDay.format(now), 1)}T00:00:00-06:00`);
}

function main(): void {
  const file = targetFile();
  const relative = path.relative(process.cwd(), file).split(path.sep).join('/') || file;

  if (!fs.existsSync(file)) {
    console.error(
      `[verify:hands-off] FAIL — ${relative} is missing; that list is how two chats avoid the same file.`
    );
    process.exit(1);
  }

  const rows = readRows(fs.readFileSync(file, 'utf8'));
  const problems: string[] = [];
  const seen = new Map<string, number>();
  const now = Date.now();

  for (const row of rows) {
    const [rawPath = '', rawOwner = '', rawUntil = '', rawWhy = ''] = row.cells;
    const held = clean(rawPath);
    const owner = clean(rawOwner);
    const until = clean(rawUntil);
    const why = clean(rawWhy);
    const label = `${relative}:${row.line} row \`${held === '' ? '(no path)' : held}\``;

    if (row.cells.length !== 4) {
      problems.push(
        `${label} has ${row.cells.length} cell(s), not 4 — write \`| path | held by | until | why |\``
      );
    }

    if (held === '') {
      problems.push(`${label} has no path — name the file, or the folder with a trailing slash`);
    } else {
      const folder = held.endsWith('/');
      const absolute = path.join(process.cwd(), held);
      // A folder claim must be a folder and a file claim must be a file: a renamed path reads as
      // missing, which is the point — the claim belongs to the new name.
      const exists = fs.existsSync(absolute) && (folder ? fs.statSync(absolute).isDirectory() : true);
      if (!exists) {
        problems.push(
          `${label} names ${folder ? 'folder' : 'path'} \`${held}\`, which does not exist — fix the path or remove the row`
        );
      }
      const first = seen.get(held);
      if (first !== undefined) {
        problems.push(
          `${label} repeats \`${held}\` from line ${first} — one row per path, so a reader knows who holds it`
        );
      } else {
        seen.set(held, row.line);
      }
    }

    if (owner === '') {
      problems.push(`${label} has no owner — write the chat title or branch that holds it`);
    }

    if (until === '') {
      problems.push(`${label} has no until — write a time, or "until the branch lands"`);
    } else {
      const end = parseUntil(until);
      if (end.kind === 'unreadable') {
        problems.push(
          `${label} has an until the gate cannot read ("${until}") — write "YYYY-MM-DD HH:MM CST", "YYYY-MM-DD" or "until the branch lands"`
        );
      } else if (isStale(end, now)) {
        const days = Math.floor((now - (end.kind === 'timed' ? end.end : now)) / DAY_MS);
        problems.push(
          `${label} ended ${days} day(s) ago and was never removed — take out the row when your branch lands or is abandoned`
        );
      }
    }

    if (why === '') {
      problems.push(`${label} has no reason — add one line saying why this path is held`);
    }
  }

  if (problems.length > 0) {
    console.error(`[verify:hands-off] FAIL — ${problems.length} problem(s) in ${relative}:`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }

  console.log(
    `[verify:hands-off] PASS — ${rows.length} row(s) in ${relative}; every path exists, one row per path, ` +
      'no claim is more than a day past its until time.'
  );
}

main();
