#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A real Google API key once reached a tracked file and only a manual sweep
 * caught it. This check scans every tracked text file for a short list of high-confidence secrets:
 * Google API keys, GitHub tokens, private key headers and OpenAI-style keys. It prints the file and
 * line and never prints the secret itself. Binary files, lockfiles and the fixture and test folders
 * that legitimately hold fake example strings are skipped, and each skip says why in one place.
 * A harmless example outside those folders needs an exact path and a one-line reason in
 * `scripts/secret-scan-allowlist.json`, never a loose pattern.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Secret scanner (`scripts/verify-secret-scan.ts`). Read-only: `git ls-files -z` lists tracked
 * files, each file is read once, and each line is matched against four tight patterns:
 *   - Google API key: `AIza` followed by exactly 35 key characters, with key boundaries;
 *   - GitHub token: `ghp_` or `gho_` plus 36 alphanumerics, or `github_pat_` plus 82 token chars;
 *   - private key header: `-----BEGIN [<TYPE> ]PRIVATE KEY[ BLOCK]-----`;
 *   - OpenAI-style key: `sk-` (optionally `sk-proj-` or `sk-svcacct-`) plus 20 or more key chars,
 *     with a non-key boundary before `sk-` so words like `task-...` cannot match.
 *
 * Fails closed: exit 2 when git cannot list tracked files or the allowlist is malformed, exit 1 on
 * any match not explained by the allowlist, exit 0 when clean. A match is reported as
 * `path:line — pattern name` only; the matched text is never printed, logged or written.
 *
 * Allowlist (`scripts/secret-scan-allowlist.json`): JSON array of `{ "path": "<repo-relative exact
 * path>", "reason": "<one line>" }`. Exact paths only, no globs or patterns. An absent file means
 * no allowlisted examples.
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
  readonly path: string;
  readonly reason: string;
}

interface Finding {
  readonly file: string;
  readonly line: number;
  readonly pattern: string;
}

const git = (args: string[]): string =>
  execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

function loadAllowlist(): { entries: Map<string, AllowlistEntry>; error?: string } {
  const full = path.join(ROOT, ALLOWLIST_PATH);
  if (!fs.existsSync(full)) return { entries: new Map() };
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (error) {
    // Invalid JSON is returned as an allowlist error; main prints it and fails closed with exit 2.
    return { entries: new Map(), error: `${ALLOWLIST_PATH} is not valid JSON: ${String(error)}` };
  }
  if (!Array.isArray(parsed)) {
    return { entries: new Map(), error: `${ALLOWLIST_PATH} must be a JSON array of {path, reason}` };
  }
  const entries = new Map<string, AllowlistEntry>();
  for (let index = 0; index < parsed.length; index += 1) {
    const raw = parsed[index] as { path?: unknown; reason?: unknown } | null;
    const entryPath = typeof raw?.path === 'string' ? raw.path.trim() : '';
    const reason = typeof raw?.reason === 'string' ? raw.reason.trim() : '';
    if (entryPath === '' || reason === '') {
      return {
        entries: new Map(),
        error: `${ALLOWLIST_PATH}[${index}] needs a non-empty exact path and a one-line reason`,
      };
    }
    if (/[*?[\]{}]/.test(entryPath)) {
      return {
        entries: new Map(),
        error: `${ALLOWLIST_PATH}[${index}] path "${entryPath}" looks like a pattern; use an exact file path`,
      };
    }
    if (entries.has(entryPath)) {
      return { entries: new Map(), error: `${ALLOWLIST_PATH}[${index}] repeats path "${entryPath}"` };
    }
    entries.set(entryPath, { path: entryPath, reason });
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
  let skippedBinary = 0;
  let skippedRule = 0;
  let skippedNonFile = 0;
  let allowlistedFiles = 0;
  const hitsBySkip = new Map<string, number>();

  for (const rel of tracked) {
    const ruleReason = skipReason(rel);
    if (ruleReason) {
      skippedRule += 1;
      hitsBySkip.set(ruleReason, (hitsBySkip.get(ruleReason) ?? 0) + 1);
      continue;
    }
    if (allowlist.has(rel)) {
      allowlistedFiles += 1;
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

    const lines = buffer.toString('utf8').split(/\r?\n/);
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
      const text = lines[lineIndex] ?? '';
      for (const pattern of PATTERNS) {
        pattern.regex.lastIndex = 0;
        if (pattern.regex.test(text)) {
          findings.push({ file: rel, line: lineIndex + 1, pattern: pattern.name });
        }
      }
    }
  }

  if (findings.length > 0) {
    console.error(
      `[verify:secret-scan] FAIL — ${findings.length} committed secret match(es). The values are not printed.`
    );
    for (const finding of findings) {
      console.error(
        `  - ${finding.file}:${finding.line} — matches ${finding.pattern}. Remove the secret from the tree; if it is a real key, rotate it and report the file and line to Kim; do not rewrite history.`
      );
    }
    console.error(
      `  A harmless example outside the skipped folders needs its exact path and a one-line reason in ${ALLOWLIST_PATH}, never a loose pattern.`
    );
    return 1;
  }

  const skipSummary = [...hitsBySkip.entries()]
    .map(([reason, count]) => `${reason}: ${count} file(s)`)
    .join('; ');
  console.log(
    `[verify:secret-scan] PASS — ${scanned} tracked text file(s) scanned against ${PATTERNS.length} secret pattern(s); ${skippedBinary} binary file(s) skipped; ${skippedNonFile} non-file gitlink/symlink(s) skipped` +
      `${skipSummary === '' ? '' : `; ${skippedRule} skipped by rule (${skipSummary})`}` +
      `; ${allowlistedFiles} allowlisted file(s) (${allowlist.size} entry/entries in ${ALLOWLIST_PATH}).`
  );
  return 0;
}

process.exit(main());
