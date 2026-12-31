#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A real Google API key once reached a tracked file and only a manual sweep
 * caught it. This check scans every tracked text file for a short list of high-confidence secrets
 * (Google API keys, GitHub tokens, private key headers, OpenAI-style keys) and narrow personal data
 * (a personal email address and a real-form US phone number). It prints the file and line and never
 * prints the value. Binary files, lockfiles and the fixture and test folders that legitimately hold
 * fake example strings are skipped, and each skip says why in one place. The skip list cannot hide
 * the tree: the gate fails when no source file is scanned or a skip rule swallows a whole top-level
 * folder. A harmless example outside those folders needs an exact path, and an intentional contact
 * address needs an exact string, each with a short specific reason in `scripts/secret-scan-allowlist.json`,
 * never a loose pattern. The allowlist expires on its own: an entry that matches nothing in the
 * tracked tree any more fails the gate and names the dead entry, so it cannot sit there ready to
 * forgive whatever arrives next.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Secret and personal-data scanner (`scripts/verify-secret-scan.ts`). Read-only: `git ls-files -z`
 * lists tracked files, each file is read once, and each line is matched against six tight patterns:
 *   - Google API key: `AIza` followed by exactly 35 key characters, with key boundaries;
 *   - GitHub token: `ghp_` or `gho_` plus 36 alphanumerics, or `github_pat_` plus 82 token chars;
 *   - private key header: `-----BEGIN [<TYPE> ]PRIVATE KEY[ BLOCK]-----`;
 *   - OpenAI-style key: `sk-` (optionally `sk-proj-` or `sk-svcacct-`) plus 20 or more key chars,
 *     with a non-key boundary before `sk-` so words like `task-...` cannot match;
 *   - personal email address: one `@` with an alphabetic TLD of two or more chars and a domain
 *     that starts with a letter, so scoped package specs like `pkg@1.2.3` and `cli@0.14.x` do not
 *     match;
 *   - US phone number: area code and exchange, with separators (parentheses, dash, dot or space),
 *     excluding the invalid 555 area code and 555 exchange so fictional/test numbers do not match.
 *
 * Fails closed: exit 2 when git cannot list tracked files or the allowlist is malformed, exit 1 on
 * any match not explained by the allowlist or when the skip rules hide the tree, exit 0 when clean.
 * A match is reported as `path:line — pattern name` only; the matched text is never printed, logged
 * or written.
 *
 * Allowlist (`scripts/secret-scan-allowlist.json`): JSON array of entries with exactly one of
 * `path` (repo-relative exact path for a harmless example secret, no globs) or `string` (exact
 * contact address for the personal-data patterns), plus a short specific one-line `reason` of 8 to
 * 120 characters. A `path` entry fails when its file is gone from the tracked tree; a `string`
 * entry fails when it matches nothing in the scanned tree. An absent file means no allowlisted
 * examples or addresses.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const ALLOWLIST_PATH = 'scripts/secret-scan-allowlist.json';

interface SecretPattern {
  /** Human name printed in a failure line; the matched text is never printed. */
  readonly name: string;
  /** Global regex; lastIndex is reset for every line. */
  readonly regex: RegExp;
  /** Personal-data patterns may excuse an exact allowlisted string; secret patterns never do. */
  readonly allowlistByString?: boolean;
  /** Ignore an email-shaped match that is URL userinfo (`https://user@host`, `ssh://git@host`). */
  readonly skipUrlUserinfo?: boolean;
}

/** The short, high-confidence list. Keep each pattern tight enough to ignore ordinary words/hashes. */
const PATTERNS: readonly SecretPattern[] = [
  {
    name: 'Google API key',
    regex: /(?<![0-9A-Za-z_-])AIza[0-9A-Za-z_-]{35}(?![0-9A-Za-z_-])/g,
  },
  {
    name: 'GitHub token',
    regex: /(?<![0-9A-Za-z_])(?:gh[po]_[0-9A-Za-z]{36}|github_pat_[0-9A-Za-z_]{82})(?![0-9A-Za-z_])/g,
  },
  {
    name: 'private key header',
    regex: /-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY(?: BLOCK)?-----/g,
  },
  {
    name: 'OpenAI-style key',
    regex: /(?<![0-9A-Za-z_-])sk-(?:proj-|svcacct-)?[0-9A-Za-z_-]{20,}(?![0-9A-Za-z_-])/g,
  },
  {
    name: 'personal email address',
    allowlistByString: true,
    skipUrlUserinfo: true,
    regex: /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@[A-Za-z][A-Za-z0-9-]*(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}(?![A-Za-z0-9-])/g,
  },
  {
    name: 'US phone number',
    allowlistByString: true,
    regex: /(?<![0-9A-Za-z])(?:\+?1[ .-])?(?!(?:\(555\)|555[ .-]))(?!(?:\([2-9]11\)|[2-9]11[ .-]))(?:\([2-9][0-9]{2}\)[ .-]?|[2-9][0-9]{2}[ .-])(?![2-9]11[ .-])(?!555[ .-])[2-9][0-9]{2}[ .-][0-9]{4}(?![0-9A-Za-z])/g,
  },
];

interface SkipRule {
  readonly match: (rel: string) => boolean;
  /** Why this path is skipped; the reason is printed in the pass summary. */
  readonly reason: string;
}

const hasSegment = (rel: string, segment: string): boolean => rel.split('/').includes(segment);

/**
 * One place for every path skip. These folders legitimately hold fake example strings (tests,
 * fixtures) or generated dependency data (lockfiles), so scanning them would only produce noise.
 */
const SKIP_RULES: readonly SkipRule[] = [
  {
    match: (rel) =>
      rel === 'package-lock.json' ||
      rel.endsWith('/package-lock.json') ||
      rel === 'npm-shrinkwrap.json' ||
      rel.endsWith('/npm-shrinkwrap.json') ||
      rel === 'yarn.lock' ||
      rel.endsWith('/yarn.lock') ||
      rel === 'pnpm-lock.yaml' ||
      rel.endsWith('/pnpm-lock.yaml') ||
      rel === 'bun.lock' ||
      rel.endsWith('/bun.lock') ||
      rel === 'bun.lockb' ||
      rel.endsWith('/bun.lockb'),
    reason: 'lockfile (generated dependency hashes/integrity strings, not authored secrets)',
  },
  {
    match: (rel) => hasSegment(rel, '__tests__'),
    reason: 'test folder (holds fake example keys/tokens to prove redaction and parsing)',
  },
  {
    match: (rel) => /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(rel),
    reason: 'test file (holds fake example keys/tokens to prove redaction and parsing)',
  },
  {
    match: (rel) => hasSegment(rel, 'fixtures'),
    reason: 'fixture folder (holds invented sample data and fake example strings)',
  },
  {
    match: (rel) => rel.startsWith('checks/'),
    reason: 'test-only check folder (holds probe inputs and fake example strings)',
  },
];

/**
 * Binary files are skipped: a secret scanner should not decode image/font/archive/WASM bytes, and
 * compressed bytes can randomly match short prefixes. The NUL-byte check below catches binaries
 * without a listed extension.
 */
const BINARY_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.pdf',
  '.wasm',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
  '.eot',
  '.zip',
  '.gz',
  '.tgz',
  '.tar',
  '.7z',
  '.rar',
  '.mp3',
  '.mp4',
  '.webm',
  '.mov',
  '.sqlite',
  '.sqlite3',
  '.db',
  '.jar',
  '.class',
  '.o',
  '.so',
  '.dll',
  '.exe',
  '.bin',
  '.keystore',
  '.jks',
]);

interface AllowlistEntry {
  readonly kind: 'path' | 'string';
  readonly value: string;
  readonly reason: string;
}

interface Allowlist {
  readonly paths: Map<string, AllowlistEntry>;
  readonly strings: Map<string, AllowlistEntry>;
}

interface Finding {
  readonly file: string;
  readonly line: number;
  readonly pattern: string;
}

const git = (args: string[]): string =>
  execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

function emptyAllowlist(): Allowlist {
  return { paths: new Map(), strings: new Map() };
}

const MIN_REASON_LENGTH = 8;
const MAX_REASON_LENGTH = 120;

function loadAllowlist(): { entries: Allowlist; error?: string } {
  const full = path.join(ROOT, ALLOWLIST_PATH);
  if (!fs.existsSync(full)) return { entries: emptyAllowlist() };
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (error) {
    // Invalid JSON is returned as an allowlist error; main prints it and fails closed with exit 2.
    return { entries: emptyAllowlist(), error: `${ALLOWLIST_PATH} is not valid JSON: ${String(error)}` };
  }
  if (!Array.isArray(parsed)) {
    return {
      entries: emptyAllowlist(),
      error: `${ALLOWLIST_PATH} must be a JSON array of {path|string, reason}`,
    };
  }
  const entries = emptyAllowlist();
  for (let index = 0; index < parsed.length; index += 1) {
    const raw = parsed[index] as { path?: unknown; string?: unknown; reason?: unknown } | null;
    const entryPath = typeof raw?.path === 'string' ? raw.path.trim() : '';
    const entryString = typeof raw?.string === 'string' ? raw.string.trim() : '';
    const reason = typeof raw?.reason === 'string' ? raw.reason.trim() : '';
    const hasPath = entryPath !== '';
    const hasString = entryString !== '';
    if (hasPath === hasString) {
      return {
        entries: emptyAllowlist(),
        error: `${ALLOWLIST_PATH}[${index}] needs exactly one non-empty exact path or exact string`,
      };
    }
    if (
      reason === '' ||
      reason.includes('\n') ||
      reason.length < MIN_REASON_LENGTH ||
      reason.length > MAX_REASON_LENGTH
    ) {
      return {
        entries: emptyAllowlist(),
        error: `${ALLOWLIST_PATH}[${index}] needs a short specific one-line reason string (${MIN_REASON_LENGTH}-${MAX_REASON_LENGTH} characters)`,
      };
    }
    if (hasPath) {
      if (/[*?[\]{}]/.test(entryPath)) {
        return {
          entries: emptyAllowlist(),
          error: `${ALLOWLIST_PATH}[${index}] path "${entryPath}" looks like a pattern; use an exact file path`,
        };
      }
      if (entries.paths.has(entryPath)) {
        return {
          entries: emptyAllowlist(),
          error: `${ALLOWLIST_PATH}[${index}] repeats path "${entryPath}"`,
        };
      }
      entries.paths.set(entryPath, { kind: 'path', value: entryPath, reason });
    } else {
      if (entries.strings.has(entryString)) {
        return {
          entries: emptyAllowlist(),
          error: `${ALLOWLIST_PATH}[${index}] repeats string "${entryString}"`,
        };
      }
      entries.strings.set(entryString, { kind: 'string', value: entryString, reason });
    }
  }
  return { entries };
}

function isBinary(file: string, buffer: Buffer): boolean {
  if (BINARY_EXTENSIONS.has(path.extname(file).toLowerCase())) return true;
  return buffer.subarray(0, 8192).includes(0);
}

function skipReason(rel: string): string | undefined {
  return SKIP_RULES.find((rule) => rule.match(rel))?.reason;
}

/**
 * `checks/` is the one top-level folder skipped on purpose (test-only probe inputs). Every other
 * top-level folder must keep at least one tracked file scanned, so a skip rule cannot swallow a
 * whole source folder and turn the gate green without reading anything.
 */
const SKIP_SANITY_EXEMPT_TOP_LEVEL = new Set(['checks']);
const SOURCE_FILE_RE = /\.(?:[cm]?[jt]sx?|kt|kts|java|py|sh|css|html)$/i;

function topLevelFolder(rel: string): string | null {
  const slash = rel.indexOf('/');
  return slash > 0 ? rel.slice(0, slash) : null;
}

/** True when the match starts in URL userinfo (`scheme://user@host` or `scheme://user:pass@host`). */
function isUrlUserinfo(text: string, index: number): boolean {
  const before = text.slice(0, index);
  return /[a-z][a-z0-9+.-]*:\/\/[^\s/?#]*$/i.test(before);
}

/** True when any matched value is not excused by the exact-string allowlist. */
function hasUnallowlistedMatch(
  pattern: SecretPattern,
  text: string,
  allowlist: Allowlist,
  usedStrings: Set<string>
): boolean {
  pattern.regex.lastIndex = 0;
  if (!pattern.allowlistByString) return pattern.regex.test(text);
  for (const match of text.matchAll(pattern.regex)) {
    if (pattern.skipUrlUserinfo && match.index !== undefined && isUrlUserinfo(text, match.index)) {
      continue;
    }
    if (allowlist.strings.has(match[0])) {
      usedStrings.add(match[0]);
      continue;
    }
    return true;
  }
  return false;
}

function main(): number {
  let tracked: string[];
  try {
    const out = git(['ls-files', '-z']);
    tracked = out.split('\0').filter((entry) => entry !== '');
  } catch (error) {
    console.error(
      `[verify:secret-scan] UNKNOWN — git could not list tracked files: ${(error as Error).message.trim()}`
    );
    return 2;
  }

  const { entries: allowlist, error: allowlistError } = loadAllowlist();
  if (allowlistError) {
    console.error(`[verify:secret-scan] UNKNOWN — ${allowlistError}`);
    return 2;
  }

  const findings: Finding[] = [];
  let scanned = 0;
  let scannedSource = 0;
  let skippedBinary = 0;
  let skippedRule = 0;
  let skippedNonFile = 0;
  let skippedConfig = 0;
  let allowlistedFiles = 0;
  const usedPaths = new Set<string>();
  const usedStrings = new Set<string>();
  const hitsBySkip = new Map<string, number>();
  const topStats = new Map<string, { total: number; skippedRule: number; reasons: Set<string> }>();

  for (const rel of tracked) {
    const top = topLevelFolder(rel);
    if (top) {
      let stats = topStats.get(top);
      if (!stats) {
        stats = { total: 0, skippedRule: 0, reasons: new Set() };
        topStats.set(top, stats);
      }
      stats.total += 1;
    }
    const ruleReason = skipReason(rel);
    if (ruleReason) {
      skippedRule += 1;
      hitsBySkip.set(ruleReason, (hitsBySkip.get(ruleReason) ?? 0) + 1);
      if (top) {
        const stats = topStats.get(top)!;
        stats.skippedRule += 1;
        stats.reasons.add(ruleReason);
      }
      continue;
    }
    if (allowlist.paths.has(rel)) {
      usedPaths.add(rel);
      allowlistedFiles += 1;
      continue;
    }
    // The allowlist file holds every allowlisted string itself; scanning it would let each entry
    // forgive itself and hide a dead entry forever.
    if (rel === ALLOWLIST_PATH) {
      skippedConfig += 1;
      continue;
    }

    const full = path.join(ROOT, rel);
    let buffer: Buffer;
    try {
      // Submodule gitlinks (for example packages/engine) are directories, and symlinks are not
      // regular tracked text files; neither is a file this repo can leak a secret in.
      if (!fs.lstatSync(full).isFile()) {
        skippedNonFile += 1;
        continue;
      }
      buffer = fs.readFileSync(full);
    } catch (error) {
      console.error(
        `[verify:secret-scan] UNKNOWN — could not read ${rel}: ${(error as Error).message.trim()}`
      );
      return 2;
    }
    if (isBinary(rel, buffer)) {
      skippedBinary += 1;
      continue;
    }
    scanned += 1;
    if (SOURCE_FILE_RE.test(rel)) scannedSource += 1;

    const lines = buffer.toString('utf8').split(/\r?\n/);
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
      const text = lines[lineIndex] ?? '';
      for (const pattern of PATTERNS) {
        if (hasUnallowlistedMatch(pattern, text, allowlist, usedStrings)) {
          findings.push({ file: rel, line: lineIndex + 1, pattern: pattern.name });
        }
      }
    }
  }

  const deadEntries: string[] = [];
  for (const [entryPath, entry] of allowlist.paths) {
    if (usedPaths.has(entryPath)) continue;
    deadEntries.push(
      `dead path entry "${entryPath}" (reason: ${entry.reason}) — its file is gone from the tracked tree or is already skipped before the allowlist; remove the entry`
    );
  }
  for (const [entryString, entry] of allowlist.strings) {
    if (usedStrings.has(entryString)) continue;
    deadEntries.push(
      `dead string entry "${entryString}" (reason: ${entry.reason}) — it matched nothing in the scanned tree; remove the entry`
    );
  }
  if (deadEntries.length > 0) {
    console.error(
      `[verify:secret-scan] FAIL — ${deadEntries.length} allowlist entry/entries match nothing and must be removed:`
    );
    for (const dead of deadEntries) console.error(`  - ${dead}`);
    console.error(
      `  An allowlist entry expires with the thing it excuses. Update ${ALLOWLIST_PATH} so every entry is used.`
    );
    return 1;
  }

  const skipProblems: string[] = [];
  if (scanned === 0 || scannedSource === 0) {
    skipProblems.push(
      `no tracked source file was scanned (${scanned} text file(s), ${scannedSource} source file(s)) — the skip rules, binary filter or allowlist swallowed the tree`
    );
  }
  for (const [folder, stats] of [...topStats.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (SKIP_SANITY_EXEMPT_TOP_LEVEL.has(folder)) continue;
    if (stats.total > 0 && stats.skippedRule === stats.total) {
      skipProblems.push(
        `skip rule(s) matched every tracked file in top-level folder "${folder}/" (${[...stats.reasons].join('; ')}) — a skip rule must not swallow a whole top-level folder`
      );
    }
  }
  if (skipProblems.length > 0) {
    console.error('[verify:secret-scan] FAIL — the skip list would hide the tree:');
    for (const problem of skipProblems) console.error(`  - ${problem}`);
    console.error(
      '  A green result must come from scanning files, not from skipping them. Narrow the skip rule or allowlist one exact file.'
    );
    return 1;
  }

  if (findings.length > 0) {
    console.error(
      `[verify:secret-scan] FAIL — ${findings.length} committed secret or personal-data match(es). The values are not printed.`
    );
    for (const finding of findings) {
      console.error(
        `  - ${finding.file}:${finding.line} — matches ${finding.pattern}. Remove the matched value from the tree; if it is a real secret or real personal detail, report the file and line to Kim; do not rewrite history.`
      );
    }
    console.error(
      `  A harmless example outside the skipped folders needs its exact path, and an intentional contact address needs its exact string, each with a one-line reason in ${ALLOWLIST_PATH}, never a loose pattern.`
    );
    return 1;
  }

  const skipSummary = [...hitsBySkip.entries()]
    .map(([reason, count]) => `${reason}: ${count} file(s)`)
    .join('; ');
  console.log(
    `[verify:secret-scan] PASS — ${scanned} tracked text file(s) (${scannedSource} source) scanned against ${PATTERNS.length} secret/personal-data pattern(s); ${skippedBinary} binary file(s) skipped; ${skippedNonFile} non-file gitlink/symlink(s) skipped; ${skippedConfig} allowlist config file(s) skipped` +
      `${skipSummary === '' ? '' : `; ${skippedRule} skipped by rule (${skipSummary})`}` +
      `; ${allowlistedFiles} allowlisted file(s) (${allowlist.paths.size} exact path(s), ${allowlist.strings.size} exact string(s) in ${ALLOWLIST_PATH}).`
  );
  return 0;
}

process.exit(main());
