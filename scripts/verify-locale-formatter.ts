/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeper-visible dates, times, weekdays and month names must come from one
 * shared formatter, `src/domain/localeFormatter.ts`. This gate fails when app source calls
 * `Intl.DateTimeFormat`, `toLocaleDateString`, `toLocaleTimeString`, or `toLocaleString` on a date
 * or with date/time options outside that file, because every such call is how a hard-coded locale
 * drifts back in. It allows plain number formatting such as `count.toLocaleString('en-US')`, and an
 * exact path may be allowlisted with a one-line reason in `scripts/locale-formatter-allowlist.json`
 * (never a folder or a pattern). An empty source walk fails with exit 1; a malformed allowlist exits 2.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Locale-formatter gate (`scripts/verify-locale-formatter.ts`).
 *
 * Walks non-test `.ts`/`.tsx` files under `src/` (skipping `__tests__`, `*.test.*`, `*.spec.*`,
 * `.d.ts`, `node_modules` and `dist`), masks comments and string/template contents while keeping
 * line positions, then flags:
 *   - every `Intl.DateTimeFormat` call;
 *   - every `.toLocaleDateString(` and `.toLocaleTimeString(` call;
 *   - `.toLocaleString(` when its arguments contain a date/time option key (`year`, `month`, `day`,
 *     `hour`, `minute`, `second`, `weekday`, `era`, `timeZone`, `timeZoneName`, `dateStyle`,
 *     `timeStyle`, `hour12`, `hourCycle`, `fractionalSecondDigits`) or the receiver is clearly a
 *     Date (`new Date(...)`, `Date.now()`, `date`, `d`, or an identifier ending in `Date`).
 *
 * `src/domain/localeFormatter.ts` is the single exempt path. Allowlist entries are exact
 * `{ "path": "src/...", "reason": "..." }` records; folders, globs and empty reasons fail closed.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const SOURCE_DIR = 'src';
const EXEMPT_FORMATTER = 'src/domain/localeFormatter.ts';
const ALLOWLIST_PATH = 'scripts/locale-formatter-allowlist.json';

export interface LocaleSourceFile {
  readonly path: string;
  readonly text: string;
}

export interface LocaleFinding {
  readonly path: string;
  readonly line: number;
  readonly kind: string;
}

export interface LocaleAllowEntry {
  readonly path: string;
  readonly reason: string;
}

export interface LocaleEvaluation {
  readonly exitCode: number;
  readonly scanned: number;
  readonly allowlisted: number;
  readonly findings: readonly LocaleFinding[];
  readonly messages: readonly string[];
}

const DATE_TIME_OPTION_PATTERN =
  /[{,]\s*(?:year|month|day|hour|minute|second|weekday|era|timeZone|timeZoneName|dateStyle|timeStyle|hour12|hourCycle|fractionalSecondDigits)\s*(?::|,|\}|$)/;

/**
 * Replaces comments and the contents of string/template literals with spaces, keeping newlines so
 * line numbers stay exact. Quotes stay in place so call arguments can still be sliced from the
 * original source.
 */
function maskCode(source: string): string {
  const chars = source.split('');
  const blank = (from: number, to: number): void => {
    for (let index = from; index < to && index < chars.length; index += 1) {
      if (chars[index] !== '\n') chars[index] = ' ';
    }
  };

  let index = 0;
  while (index < source.length) {
    const char = source[index];
    const next = source[index + 1];

    if (char === '/' && next === '/') {
      let end = index;
      while (end < source.length && source[end] !== '\n') end += 1;
      blank(index, end);
      index = end;
      continue;
    }

    if (char === '/' && next === '*') {
      let end = index + 2;
      while (end < source.length && !(source[end] === '*' && source[end + 1] === '/')) end += 1;
      end = Math.min(source.length, end + 2);
      blank(index, end);
      index = end;
      continue;
    }

    if (char === '"' || char === "'" || char === '`') {
      const quote = char;
      let end = index + 1;
      while (end < source.length) {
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
      const contentEnd = end > index + 1 && source[end - 1] === quote ? end - 1 : end;
      blank(index + 1, contentEnd);
      index = end;
      continue;
    }

    index += 1;
  }

  return chars.join('');
}

function lineNumberAt(source: string, index: number): number {
  let line = 1;
  for (let cursor = 0; cursor < index && cursor < source.length; cursor += 1) {
    if (source[cursor] === '\n') line += 1;
  }
  return line;
}

function matchingOpenParen(masked: string, closeIndex: number): number {
  let depth = 0;
  for (let index = closeIndex; index >= 0; index -= 1) {
    const char = masked[index];
    if (char === ')') depth += 1;
    else if (char === '(') {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

function matchingCloseParen(masked: string, openIndex: number): number {
  let depth = 0;
  for (let index = openIndex; index < masked.length; index += 1) {
    const char = masked[index];
    if (char === '(') depth += 1;
    else if (char === ')') {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

/** True when the expression before `.toLocaleString(` is clearly a Date receiver. */
function isDateReceiver(masked: string, dotIndex: number): boolean {
  const before = masked.slice(0, dotIndex).trimEnd();
  if (before.endsWith(')')) {
    const open = matchingOpenParen(before, before.length - 1);
    if (open === -1) return false;
    const callee = before.slice(0, open).trimEnd();
    return /\bnew\s+Date\s*$/.test(callee) || /\bDate\s*\.\s*now\s*$/.test(callee);
  }
  const identifier = /(?:^|[^\w$.])([A-Za-z_$][\w$]*)\s*$/.exec(before)?.[1];
  if (!identifier) return false;
  return identifier === 'date' || identifier === 'd' || /Date$/.test(identifier);
}

/** Findings for one source file, in source order. */
export function scanLocaleSource(filePath: string, source: string): LocaleFinding[] {
  const masked = maskCode(source);
  const findings: LocaleFinding[] = [];

  const scanAlways = (pattern: RegExp, kind: string): void => {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null = pattern.exec(masked);
    while (match !== null) {
      findings.push({ path: filePath, line: lineNumberAt(source, match.index), kind });
      match = pattern.exec(masked);
    }
  };

  scanAlways(/\bIntl\s*\.\s*DateTimeFormat\b/g, 'Intl.DateTimeFormat');
  scanAlways(/\.\s*toLocaleDateString\s*\(/g, 'toLocaleDateString');
  scanAlways(/\.\s*toLocaleTimeString\s*\(/g, 'toLocaleTimeString');

  const localeStringPattern = /\.\s*toLocaleString\s*\(/g;
  let match: RegExpExecArray | null = localeStringPattern.exec(masked);
  while (match !== null) {
    const open = match.index + match[0].length - 1;
    const close = matchingCloseParen(masked, open);
    const args = source.slice(open + 1, close === -1 ? source.length : close);
    const dateOptions = DATE_TIME_OPTION_PATTERN.test(args);
    const dateReceiver = isDateReceiver(masked, match.index);
    if (dateOptions || dateReceiver) {
      const kind = dateOptions
        ? 'toLocaleString with date/time options'
        : 'toLocaleString on a Date';
      findings.push({ path: filePath, line: lineNumberAt(source, match.index), kind });
    }
    match = localeStringPattern.exec(masked);
  }

  return findings.sort((left, right) => left.line - right.line);
}

/** Non-test `.ts`/`.tsx` files under `<root>/src`, sorted. */
export function walkLocaleSourceFiles(root: string): string[] {
  const sourceRoot = path.join(root, SOURCE_DIR);
  if (!fs.existsSync(sourceRoot) || !fs.statSync(sourceRoot).isDirectory()) return [];
  const files: string[] = [];

  const visit = (absoluteDir: string): void => {
    for (const entry of fs.readdirSync(absoluteDir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (entry.name === '__tests__' || entry.name === 'node_modules' || entry.name === 'dist') {
          continue;
        }
        visit(path.join(absoluteDir, entry.name));
        continue;
      }
      if (!entry.isFile()) continue;
      if (!/\.(?:ts|tsx)$/.test(entry.name)) continue;
      if (/\.d\.ts$/.test(entry.name) || /\.(?:test|spec)\.(?:ts|tsx)$/.test(entry.name)) continue;
      const absolute = path.join(absoluteDir, entry.name);
      files.push(path.relative(root, absolute).split(path.sep).join('/'));
    }
  };

  visit(sourceRoot);
  return files.sort();
}

interface LoadedAllowlist {
  readonly entries: readonly LocaleAllowEntry[];
  readonly error?: string;
}

function loadAllowlist(root: string): LoadedAllowlist {
  const allowPath = path.join(root, ALLOWLIST_PATH);
  if (!fs.existsSync(allowPath)) return { entries: [] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(allowPath, 'utf8'));
  } catch (error) {
    // Reason: malformed JSON is the finding this loader reports; the parse error names the bad syntax.
    return { entries: [], error: `${ALLOWLIST_PATH} is not valid JSON: ${(error as Error).message}` };
  }
  if (!Array.isArray(parsed)) {
    return { entries: [], error: `${ALLOWLIST_PATH} must hold a JSON array of { path, reason } entries` };
  }
  const entries: LocaleAllowEntry[] = [];
  const seen = new Set<string>();
  for (let index = 0; index < parsed.length; index += 1) {
    const raw = parsed[index];
    if (typeof raw !== 'object' || raw === null) {
      return { entries: [], error: `${ALLOWLIST_PATH} entry ${index + 1} must be an object` };
    }
    const candidate = raw as { path?: unknown; reason?: unknown };
    if (typeof candidate.path !== 'string' || candidate.path.trim() === '') {
      return { entries: [], error: `${ALLOWLIST_PATH} entry ${index + 1} needs an exact path` };
    }
    if (typeof candidate.reason !== 'string' || candidate.reason.trim() === '') {
      return { entries: [], error: `${ALLOWLIST_PATH} entry ${candidate.path} needs a one-line reason` };
    }
    const entryPath = candidate.path.trim();
    if (
      entryPath.endsWith('/') ||
      entryPath.includes('*') ||
      !entryPath.startsWith('src/') ||
      !/\.(?:ts|tsx)$/.test(entryPath)
    ) {
      return {
        entries: [],
        error: `${ALLOWLIST_PATH} entry ${entryPath} must be one exact src file, never a folder or pattern`,
      };
    }
    if (seen.has(entryPath)) {
      return { entries: [], error: `${ALLOWLIST_PATH} lists ${entryPath} more than once` };
    }
    seen.add(entryPath);
    entries.push({ path: entryPath, reason: candidate.reason.trim() });
  }
  return { entries };
}

/** Evaluate one tree, with an optional injected allowlist for tests. */
export function evaluateLocaleFormatterTree(
  root: string,
  injectedAllowlist?: readonly LocaleAllowEntry[]
): LocaleEvaluation {
  let allowlist = injectedAllowlist ?? null;
  if (allowlist === null) {
    const loaded = loadAllowlist(root);
    if (loaded.error) {
      return {
        exitCode: 2,
        scanned: 0,
        allowlisted: 0,
        findings: [],
        messages: [`[verify:locale-formatter] UNKNOWN — ${loaded.error}`],
      };
    }
    allowlist = loaded.entries;
  }
  const allowPaths = new Set(allowlist.map((entry) => entry.path));
  const sourceFiles = walkLocaleSourceFiles(root);
  if (sourceFiles.length === 0) {
    return {
      exitCode: 1,
      scanned: 0,
      allowlisted: 0,
      findings: [],
      messages: [
        `[verify:locale-formatter] FAIL — no app source files under ${SOURCE_DIR}/; a check that scans nothing must not pass.`,
      ],
    };
  }

  let scanned = 0;
  let allowlisted = 0;
  const findings: LocaleFinding[] = [];
  for (const file of sourceFiles) {
    if (file === EXEMPT_FORMATTER) continue;
    if (allowPaths.has(file)) {
      allowlisted += 1;
      continue;
    }
    const absolute = path.join(root, file);
    if (!fs.existsSync(absolute)) continue;
    scanned += 1;
    findings.push(...scanLocaleSource(file, fs.readFileSync(absolute, 'utf8')));
  }

  if (findings.length > 0) {
    return {
      exitCode: 1,
      scanned,
      allowlisted,
      findings,
      messages: [
        `[verify:locale-formatter] FAIL — ${findings.length} direct date/time format call(s) outside ${EXEMPT_FORMATTER}.`,
        ...findings.map(
          (finding) =>
            `  - ${finding.path}:${finding.line} — ${finding.kind}: use ${EXEMPT_FORMATTER}, or add an exact path and one-line reason to ${ALLOWLIST_PATH} if it is not keeper-visible text.`
        ),
      ],
    };
  }

  return {
    exitCode: 0,
    scanned,
    allowlisted,
    findings: [],
    messages: [
      `[verify:locale-formatter] PASS — ${scanned} app source file(s) scanned; ${allowlisted} exact allowlisted file(s); all keeper-visible dates, times and weekday names route through ${EXEMPT_FORMATTER}.`,
    ],
  };
}

function main(): number {
  const result = evaluateLocaleFormatterTree(ROOT);
  for (const message of result.messages) {
    if (result.exitCode === 0) console.log(message);
    else console.error(message);
  }
  return result.exitCode;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main());
}
