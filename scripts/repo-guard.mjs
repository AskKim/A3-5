#!/usr/bin/env node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pull-request guard. It fails when a pull request changes a protected
 * folder without the owner's `allow-infra-edit` label, adds a banned file, or carries a label that
 * only the owner may apply. `allow-red-tests` lets the owner accept a red test run; an agent's own
 * pull request can never carry it, because the guard refuses it and says why. When the owner does
 * apply it, the guard prints every red test on the list so the bypass is on the record.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Plain Node, no install, so `.github/workflows/reusable-repo-guard.yml` can run it straight after
 * `actions/checkout` and the owner can run `npm run guard` locally.
 *
 * Owner-only labels (default `allow-infra-edit,allow-red-tests`): a label on that list is refused
 * unless `--pr-author` is the owner (default `AskKim`). A label an agent can add to its own pull
 * request is not a guard, so the refusal names the owner and the rule instead of just the label.
 * An unknown or missing author is refused too: the safe reading of "who is this" is not the owner.
 *
 * `allow-red-tests` is also the bypass record. When it is present and allowed, the run prints the
 * entries in `docs/agent/known-red-tests.json` (test id and reason) and appends the same block to
 * `GITHUB_STEP_SUMMARY` when that file is set, so the bypass and the red tests are on the run.
 *
 * Exit codes: 0 pass or a clean skip (no diff base), 1 a violation, 2 the check could not be
 * evaluated (git failed). Exit 2 is never a pass.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const argValue = (name) => {
  const at = args.indexOf(name);
  return at >= 0 && args[at + 1] ? args[at + 1] : undefined;
};
const list = (value) =>
  value
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry !== '');

const OWNER_ONLY = list(argValue('--owner-only-labels') ?? process.env.OWNER_ONLY_LABELS ?? 'allow-infra-edit,allow-red-tests');
const BYPASS_LABEL = 'allow-red-tests';
const OWNER = argValue('--owner') ?? process.env.GUARD_OWNER ?? 'AskKim';
const AUTHOR = argValue('--pr-author') ?? process.env.PR_AUTHOR ?? process.env.GITHUB_ACTOR ?? '';
const LABELS = list(argValue('--labels') ?? process.env.PR_LABELS ?? '');
const PROTECTED = list(argValue('--protected-paths') ?? process.env.PROTECTED_PATHS ?? '*-wrapper/**,.github/workflows/**,LICENSE');
const BANNED = list(argValue('--banned-globs') ?? process.env.BANNED_GLOBS ?? '**/*.zip,**/*.bak,**/.DS_Store,**/Thumbs.db,**/tmp/**');
const ALLOW_LABEL = argValue('--allow-label') ?? process.env.ALLOW_LABEL ?? 'allow-infra-edit';
const LIST_FILE = argValue('--known-red-list') ?? process.env.KNOWN_RED_LIST ?? 'docs/agent/known-red-tests.json';
const ROOT = process.cwd();

const fail = (code, message) => {
  console.error(`[guard] FAIL — ${message}`);
  process.exit(code);
};

/** Same glob dialect the guard has always used: `**` across folders, `*` inside one. */
function globToRegExp(glob) {
  const parts = [];
  for (let i = 0; i < glob.length; i += 1) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') {
        const atSegmentStart = i === 0 || glob[i - 1] === '/';
        const atEnd = i + 2 === glob.length;
        const followedBySlash = glob[i + 2] === '/';
        if (atSegmentStart && atEnd) {
          if (parts[parts.length - 1] === '/') parts.pop();
          parts.push('(?:/.*)?');
          i += 1;
        } else if (atSegmentStart && followedBySlash) {
          parts.push('(?:[^/]+/)*');
          i += 2;
        } else {
          parts.push('.*');
          i += 1;
        }
      } else {
        parts.push('[^/]*');
      }
    } else if (c === '?') {
      parts.push('[^/]');
    } else if ('\\^$.|+()[]{}'.includes(c)) {
      parts.push(`\\${c}`);
    } else {
      parts.push(c);
    }
  }
  return new RegExp(`^${parts.join('')}$`);
}

// --- Owner-only labels, before any diff: the label itself is the thing being refused. ---
for (const label of OWNER_ONLY) {
  if (!LABELS.includes(label)) continue;
  if (AUTHOR !== OWNER) {
    fail(
      1,
      `"${label}" is owner-only. Only ${OWNER} may apply it, and a pull request cannot label itself ` +
        `past a check. This one is by ${AUTHOR === '' ? 'an unknown author' : AUTHOR}. ` +
        'Remove the label and fix what the check reports, or ask the owner to apply it.'
    );
  }
}

// --- The recorded bypass: which tests were red when the owner let the run through. ---
if (LABELS.includes(BYPASS_LABEL)) {
  const lines = [`[guard] BYPASS — "${BYPASS_LABEL}" is on this pull request, applied by ${OWNER}. The red-test guard does not block this run.`];
  const listPath = path.resolve(ROOT, LIST_FILE);
  if (!fs.existsSync(listPath)) {
    lines.push(`[guard] The known-red list ${LIST_FILE} is missing, so no red test is on record.`);
  } else {
    let entries = [];
    try {
      const parsed = JSON.parse(fs.readFileSync(listPath, 'utf8'));
      entries = Array.isArray(parsed.tests) ? parsed.tests : [];
    } catch (error) {
      fail(2, `${LIST_FILE} cannot be read, so the bypass cannot say which tests were red: ${String(error)}`);
    }
    lines.push(`[guard] Known red tests on this run: ${entries.length}`);
    for (const entry of entries) lines.push(`[guard]   - ${entry.test} — ${entry.reason}`);
  }
  for (const line of lines) console.log(line);
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join('\n')}\n`);
  }
}

// --- The diff: protected paths and banned files. ---
let base = argValue('--base') ?? '';
if (base === '' && process.env.GITHUB_BASE_REF) {
  const ref = process.env.GITHUB_BASE_REF;
  try {
    execFileSync('git', ['fetch', '--no-tags', '--depth=1', 'origin', ref], { stdio: 'ignore' });
    execFileSync('git', ['rev-parse', '--verify', `origin/${ref}^{commit}`], { stdio: 'ignore' });
    base = `origin/${ref}`;
  } catch {
    base = '';
  }
}
if (base === '') {
  try {
    execFileSync('git', ['rev-parse', '--verify', 'HEAD~1^{commit}'], { stdio: 'ignore' });
    base = 'HEAD~1';
  } catch {
    base = '';
  }
}
if (base === '') {
  console.log('[guard] No usable diff base (no base branch and no HEAD~1); skipping the diff guard.');
  process.exit(0);
}

let diff = '';
try {
  diff = execFileSync('git', ['diff', '--name-status', base], { encoding: 'utf8' }).trim();
} catch (error) {
  fail(2, `git diff against ${base} failed, so the guard cannot judge the change: ${String(error)}`);
}
if (diff === '') {
  console.log(`[guard] PASS — no file differs from ${base}; nothing to guard.`);
  process.exit(0);
}

const protectedRes = PROTECTED.map(globToRegExp);
const bannedRes = BANNED.map(globToRegExp);
const hasOverride = LABELS.includes(ALLOW_LABEL);
const violations = [];
let changed = 0;
for (const line of diff.split('\n')) {
  const [status, ...rest] = line.split('\t');
  const file = rest[rest.length - 1];
  if (!file) continue;
  changed += 1;
  if (!hasOverride && protectedRes.some((re) => re.test(file))) {
    violations.push(`Protected path touched without "${ALLOW_LABEL}": [${status}] ${file}`);
  }
  if (!status.startsWith('D') && bannedRes.some((re) => re.test(file))) {
    violations.push(`Banned file pattern added/modified: ${file}`);
  }
}

if (violations.length > 0) {
  console.error(violations.join('\n'));
  fail(
    1,
    `${violations.length} violation(s) against "${base}". A protected path needs the owner's ` +
      `"${ALLOW_LABEL}" label; the owner applies it, an agent does not.`
  );
}
console.log(
  `[guard] PASS — ${changed} changed file(s) against ${base}: no protected path without "${ALLOW_LABEL}", ` +
    'no banned file, no owner-only label on a pull request by anyone else.'
);
