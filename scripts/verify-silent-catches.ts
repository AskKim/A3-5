/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stops a new `catch` from swallowing an error without saying why.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Silent-catch reason gate (`scripts/verify-silent-catches.ts`).
 *
 * `docs/agent/rules/SILENT_CATCH_REASONS.md` §4 already says a new catch may stay silent only when its body
 * carries a one-line comment naming its class (capability probe, cache read/write, best-effort
 * cleanup, absence-is-the-answer). Nothing enforced it: the 2026-12-02 audit measured 436 silent
 * catches, 197 of them with no written reason, and every later run adds to the pile because a missing
 * comment is invisible in review and green in every gate.
 *
 * This gate is a static scan (shape, never coverage). It walks tracked non-test `.ts`/`.tsx` under
 * `src/` from `git ls-files`, so an untracked draft cannot slip past CI by staying local, and it
 * classifies each `catch` body:
 *   - REPORTING when it calls a reporter (`report*`, `logDiagnostic*`, `recordDiagnostic*`, a hook
 *     name like `onError` / `onReadError` / `onParseError`, `console.*`, `notify(`, `postMessage`,
 *     `setErrorMessage`, `emitAsyncErrorToast`) or rethrows;
 *   - SILENT otherwise, and then a PASS needs at least one `//` or `/* *\/` comment inside the body;
 *   - a VIOLATION when it is silent with no comment.
 *
 * The population is ratcheted by `scripts/silent-catch-baseline.json`, a per-file violation count.
 * A file may hold at or below its recorded count (a reduced count prints a reminder to lower the
 * baseline), a new file may hold none, and anything above the baseline fails with `file:line` and the
 * remedy. `--write-baseline` re-records the measured tree; it is the only way to raise a count, so the
 * raise is a reviewed diff rather than an accident.
 *
 * String and comment contents are masked before the `catch` scan, so the word inside a message or a
 * comment is not a clause, and a catch body is brace-matched from the masked text (a `catch {`
 * without a binding included).
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { CHILD_PROCESS_MAX_BUFFER_BYTES } from './lib/processCommand';

interface CommentSpan {
  start: number;
  end: number;
}

interface CatchClause {
  line: number;
  silent: boolean;
  hasReason: boolean;
}

export interface BaselineFile {
  version: 1;
  measuredOn: string;
  rule: string;
  counts: Record<string, number>;
}

const ROOT = process.cwd();
const BASELINE_PATH = path.join(ROOT, 'scripts/silent-catch-baseline.json');
/** `scripts/` is scanned too: the tooling that decides whether a gate fails can swallow an error
 * with no reason exactly like app code, and it is the one place an agent reads as authoritative. */
const SOURCE_PREFIXES = ['src/', 'scripts/'] as const;

/** A body that names one of these is reporting the failure, not swallowing it. */
const REPORTER_PATTERN =
  /(?:\bthrow\b|\bconsole\s*\.|\bnotify\s*\(|\bpostMessage\b|\bsetErrorMessage\b|\bemitAsyncErrorToast\b|\breport\w*\s*[.(]|\b[A-Za-z_$][\w$]*[Rr]eport[A-Za-z0-9_$]*\s*[.(]|\blogDiagnostic\w*\s*\(|\b[A-Za-z_$][\w$]*[Ll]ogDiagnostic[A-Za-z0-9_$]*\s*[.(]|\brecordDiagnostic\w*\s*\(|\bon(?:Error|ReadError|ParseError|Diagnostic[A-Za-z0-9_$]*)\b)/;

const CATCH_PATTERN = /\bcatch\b\s*(?:\([^()]*\))?\s*\{/g;

function fail(lines: string[]): never {
  lines.forEach((line) => process.stderr.write(`${line}\n`));
  process.exit(1);
}

/**
 * Replaces every string literal, template literal and comment with spaces (newlines kept), so a
 * `catch` token, a brace or a `//` inside data cannot be read as code. Comment spans are returned so
 * the body's written reason can be detected on the real source.
 */
export function maskSource(source: string): { masked: string; comments: CommentSpan[] } {
  const chars = source.split('');
  const comments: CommentSpan[] = [];
  const length = source.length;

  const blank = (from: number, to: number): void => {
    for (let index = from; index < to && index < length; index += 1) {
      if (chars[index] !== '\n') chars[index] = ' ';
    }
  };

  let index = 0;
  while (index < length) {
    const char = source[index];
    const next = source[index + 1];

    if (char === '/' && next === '/') {
      let end = index;
      while (end < length && source[end] !== '\n') end += 1;
      comments.push({ start: index, end });
      blank(index, end);
      index = end;
      continue;
    }

    if (char === '/' && next === '*') {
      let end = index + 2;
      while (end < length && !(source[end] === '*' && source[end + 1] === '/')) end += 1;
      end = Math.min(length, end + 2);
      comments.push({ start: index, end });
      blank(index, end);
      index = end;
      continue;
    }

    if (char === '"' || char === "'" || char === '`') {
      const quote = char;
      let end = index + 1;
      while (end < length) {
        if (source[end] === '\\') {
          end += 2;
          continue;
        }
        if (source[end] === quote) {
          end += 1;
          break;
        }
        if (quote !== '`' && source[end] === '\n') break;
        end += 1;
      }
      blank(index, end);
      index = end;
      continue;
    }

    index += 1;
  }

  return { masked: chars.join(''), comments };
}

/** Index of the brace closing the block that opens at `openIndex`, on masked text. */
function matchBrace(masked: string, openIndex: number): number {
  let depth = 0;
  for (let index = openIndex; index < masked.length; index += 1) {
    const char = masked[index];
    if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return masked.length - 1;
}

function lineAt(source: string, index: number): number {
  let line = 1;
  for (let cursor = 0; cursor < index && cursor < source.length; cursor += 1) {
    if (source[cursor] === '\n') line += 1;
  }
  return line;
}

export function scanSource(source: string): CatchClause[] {
  const { masked, comments } = maskSource(source);
  const clauses: CatchClause[] = [];

  CATCH_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null = CATCH_PATTERN.exec(masked);
  while (match) {
    const openBrace = match.index + match[0].length - 1;
    const closeBrace = matchBrace(masked, openBrace);
    const body = masked.slice(openBrace + 1, closeBrace);
    const silent = !REPORTER_PATTERN.test(body);
    const hasReason = silent
      ? comments.some((span) => span.start > openBrace && span.end <= closeBrace)
      : true;
    clauses.push({ line: lineAt(source, match.index), silent, hasReason });
    CATCH_PATTERN.lastIndex = closeBrace + 1;
    match = CATCH_PATTERN.exec(masked);
  }

  return clauses;
}

function trackedSourceFiles(): string[] {
  const listed = execFileSync('git', ['ls-files', '-z', '--', ...SOURCE_PREFIXES], {
    cwd: ROOT,
    maxBuffer: CHILD_PROCESS_MAX_BUFFER_BYTES,
  })
    .toString('utf8')
    .split('\0')
    .filter(Boolean);

  return listed.filter((file) => {
    if (!file.endsWith('.ts') && !file.endsWith('.tsx')) return false;
    if (file.endsWith('.d.ts')) return false;
    if (file.includes('/__tests__/') || /\.(?:test|spec)\.tsx?$/.test(file)) return false;
    return true;
  });
}

interface Measurement {
  silent: number;
  violationsByFile: Map<string, number[]>;
}

function measure(): Measurement {
  let silent = 0;
  const violationsByFile = new Map<string, number[]>();

  trackedSourceFiles().forEach((file) => {
    const fullPath = path.join(ROOT, file);
    // A merge can leave a path indexed while the file is gone (a deletion landed in another chat);
    // a scanner must not crash on that tree, it just has nothing to measure there.
    if (!fs.existsSync(fullPath)) return;
    const source = fs.readFileSync(fullPath, 'utf8');
    scanSource(source).forEach((clause) => {
      if (!clause.silent) return;
      silent += 1;
      if (clause.hasReason) return;
      const lines = violationsByFile.get(file) ?? [];
      lines.push(clause.line);
      violationsByFile.set(file, lines);
    });
  });

  return { silent, violationsByFile };
}

function readBaseline(): BaselineFile | null {
  if (!fs.existsSync(BASELINE_PATH)) return null;
  return JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8')) as BaselineFile;
}

function writeBaseline(measurement: Measurement): void {
  const counts: Record<string, number> = {};
  [...measurement.violationsByFile.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .forEach(([file, lines]) => {
      counts[file] = lines.length;
    });

  const baseline: BaselineFile = {
    version: 1,
    measuredOn: new Date().toISOString().slice(0, 10),
    rule: 'A silent catch needs a one-line reason comment. Shrink-only: `npm run verify:silent-catches -- --write-baseline` may lower or re-measure a count, and raising one needs the same command in the reviewed diff that adds the catch.',
    counts,
  };
  fs.writeFileSync(BASELINE_PATH, `${JSON.stringify(baseline, null, 2)}\n`);
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  process.stdout.write(
    `[verify:silent-catches] baseline written: ${total} uncommented silent catch(es) across ${Object.keys(counts).length} file(s)\n`
  );
  process.stdout.write('[verify:silent-catches] PASS — the tree now matches its recorded baseline.\n');
}

interface EvaluationResult {
  failures: string[];
  shrinkable: string[];
  total: number;
  fileCount: number;
}

export function evaluateBaseline(
  violationsByFile: Map<string, number[]>,
  baseline: BaselineFile
): EvaluationResult {
  const failures: string[] = [];
  const shrinkable: string[] = [];
  const remedy =
    'add a one-line // comment saying why this catch may stay silent (see docs/agent/rules/SILENT_CATCH_REASONS.md §4), or record the error';
  let total = 0;

  [...violationsByFile.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .forEach(([file, lines]) => {
      total += lines.length;
      const allowed = baseline.counts[file] ?? 0;
      if (lines.length > allowed) {
        lines
          .slice(allowed)
          .forEach((line) =>
            failures.push(`[verify:silent-catches] ${file}:${line} — silent catch with no written reason: ${remedy}`)
          );
        failures.push(
          `[verify:silent-catches] ${file} — ${lines.length} uncommented silent catch(es) against a recorded ${allowed}`
        );
      } else if (lines.length < allowed) {
        shrinkable.push(`[verify:silent-catches] baseline can shrink: ${file} ${allowed} → ${lines.length}`);
      }
    });

  return { failures, shrinkable, total, fileCount: violationsByFile.size };
}

function main(): void {
  const writeFlag = process.argv.includes('--write-baseline');
  const measurement = measure();

  if (writeFlag) {
    if (process.env.A35_BASELINE_WRITE !== '1') {
      console.error('[verify:silent-catches] FAIL — baseline was not rewritten: --write-baseline requires A35_BASELINE_WRITE=1 set by hand in your shell. No npm script sets it, so a gate cannot rewrite its own baseline.');
      process.exit(1);
    }
    writeBaseline(measurement);
    return;
  }

  const baseline = readBaseline();
  if (!baseline) {
    fail([
      '[verify:silent-catches] FAIL — scripts/silent-catch-baseline.json is missing.',
      '[verify:silent-catches] Record the current tree once with `npm run verify:silent-catches -- --write-baseline`,',
      '[verify:silent-catches] then add a one-line reason comment to every new silent catch.',
    ]);
  }

  const { failures, shrinkable, total, fileCount } = evaluateBaseline(
    measurement.violationsByFile,
    baseline
  );

  if (failures.length > 0) {
    fail([
      ...failures,
      `[verify:silent-catches] ${total} uncommented silent catch(es) across ${fileCount} file(s)`,
      '[verify:silent-catches] FAIL — a silent catch must say why it is silent; the recorded baseline is a ceiling, never a target.',
    ]);
  }

  shrinkable.forEach((line) => process.stdout.write(`${line}\n`));
  process.stdout.write(
    `[verify:silent-catches] ${measurement.silent} silent catch(es); ${total} uncommented across ${fileCount} file(s), within the recorded baseline\n`
  );
  process.stdout.write(
    '[verify:silent-catches] PASS — every silent catch either carries a written reason or is recorded in the baseline; no count grew.\n'
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
