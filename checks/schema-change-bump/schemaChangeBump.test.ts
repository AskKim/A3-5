/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Check for defect SCHEMA-CHANGE-NO-VERSION-BUMP-1. It runs the CI schema-guard
 * rule on a git revision range (default HEAD~1..HEAD) and fails when a schema-guarded storage file
 * changes without a version bump in src/storage/webSqliteSchema.ts. Run it with
 * `npm run check:schema-change-bump`. Set SCHEMA_CHECK_REPO to a repo copy and
 * SCHEMA_CHECK_BASE / SCHEMA_CHECK_HEAD to check another copy or range.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 * STATUS: PASSING on main; the defect is fixed by c7e8fb953, merged as 2e1d6672b. Nothing gates
 * this check yet: it is not in scripts/gates.json, not in the Merge Train preflight and not in CI
 * before the merge. The rule mirrors .github/workflows/ci.yml job `schema-guard` ->
 * .github/workflows/reusable-schema-guard.yml: read `schema-globs` and `version-file` from the
 * target repo's ci.yml, diff base..head, and require a line matching the workflow's default
 * `version-pattern` `(version|SCHEMA_VERSION|DB_VERSION)` in the version file's diff.
 * Evidence: docs/agent/findings/SCHEMA-CHANGE-NO-VERSION-BUMP-1-2026-12-23.md.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const DEFECT_ID = 'SCHEMA-CHANGE-NO-VERSION-BUMP-1';
const ROOT = path.resolve(import.meta.dirname, '../..');
const REPO = process.env.SCHEMA_CHECK_REPO ? path.resolve(process.env.SCHEMA_CHECK_REPO) : ROOT;
const BASE = process.env.SCHEMA_CHECK_BASE ?? 'HEAD~1';
const HEAD = process.env.SCHEMA_CHECK_HEAD ?? 'HEAD';
// The reusable workflow's default `version-pattern`; ci.yml does not override it.
const VERSION_PATTERN = /^[+-].*(version|SCHEMA_VERSION|DB_VERSION)/m;

function git(...args: string[]): string {
  return execFileSync('git', args, { cwd: REPO, encoding: 'utf8' });
}

function shortRef(ref: string): string {
  try {
    return git('rev-parse', '--short=9', `${ref}^{commit}`).trim();
  } catch {
    return ref;
  }
}

/** The same glob matcher as `.github/workflows/reusable-schema-guard.yml`. */
function globToRegExp(glob: string): RegExp {
  const parts: string[] = [];
  for (let i = 0; i < glob.length; i++) {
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
      parts.push('\\' + c);
    } else {
      parts.push(c);
    }
  }
  return new RegExp('^' + parts.join('') + '$');
}

function readGuardConfig(): { schemaGlobs: string[]; versionFile: string } {
  const ci = fs.readFileSync(path.join(REPO, '.github/workflows/ci.yml'), 'utf8');
  const globsMatch = /^\s*schema-globs:\s*"([^"]+)"/m.exec(ci);
  const versionMatch = /^\s*version-file:\s*(\S+)/m.exec(ci);
  if (!globsMatch || !versionMatch) {
    throw new Error(`${DEFECT_ID}: cannot read schema-globs and version-file from ci.yml`);
  }
  const schemaGlobs = globsMatch[1]
    .split(',')
    .map((glob) => glob.trim())
    .filter(Boolean);
  return { schemaGlobs, versionFile: versionMatch[1] };
}

describe('SCHEMA-CHANGE-NO-VERSION-BUMP-1', () => {
  it('requires a schema version bump when a schema-guarded storage file changes', () => {
    const { schemaGlobs, versionFile } = readGuardConfig();
    const files = git('diff', '--name-only', BASE, HEAD)
      .trim()
      .split('\n')
      .filter(Boolean);
    const matchers = schemaGlobs.map(globToRegExp);
    const touched = files.filter((file) => matchers.some((matcher) => matcher.test(file)));
    const versionDiff = git('diff', BASE, HEAD, '--', versionFile);
    const versionBumped = VERSION_PATTERN.test(versionDiff);
    const violation = touched.length > 0 && !versionBumped;
    const verdict = violation ? 'FAIL' : 'PASS';
    const touchedList = touched.length > 0 ? ` (${touched.join(', ')})` : '';
    const line =
      `${DEFECT_ID}: range=${BASE}..${HEAD} (${shortRef(BASE)}..${shortRef(HEAD)}); ` +
      `schemaFilesChanged=${touched.length}${touchedList}; versionFile=${versionFile}; ` +
      `versionBumped=${versionBumped}; verdict=${verdict}`;
    console.log(line);
    expect(violation, line).toBe(false);
  });
});
