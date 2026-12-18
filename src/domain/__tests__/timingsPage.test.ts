/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the shared timings page guard. It proves the guard passes on the
 *   real page and fails when a cron drifts, a scheduled workflow is missing from the page, the
 *   land-queue trigger changes, or a named source path is gone.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Focused suite for `scripts/verify-timings.ts`. Each case copies the real page and workflows into
 * a throwaway directory, creates the named paths, mutates one rule, and calls the exported pure
 * function `checkTimingsPage(root)` in this process.
 */

import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkTimingsPage } from '../../../scripts/verify-timings';

const ROOT = process.cwd();
const PAGE = 'docs/agent/rules/TIMINGS.md';
const WORKFLOW_DIR = '.github/workflows';

function fixture(): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'timings-page-guard-'));
  const pageTarget = path.join(dir, PAGE);
  mkdirSync(path.dirname(pageTarget), { recursive: true });
  copyFileSync(path.join(ROOT, PAGE), pageTarget);

  const workflowSource = path.join(ROOT, WORKFLOW_DIR);
  const workflowTarget = path.join(dir, WORKFLOW_DIR);
  mkdirSync(workflowTarget, { recursive: true });
  for (const entry of readdirSync(workflowSource)) {
    if (!entry.endsWith('.yml') && !entry.endsWith('.yaml')) continue;
    copyFileSync(path.join(workflowSource, entry), path.join(workflowTarget, entry));
  }

  // Create every repo path the page names so only the mutated rule can fail.
  const page = readFileSync(pageTarget, 'utf8');
  for (const match of page.matchAll(/`([^`\n]+)`/g)) {
    const token = match[1].trim();
    if (!/^(docs|\.github|scripts|src|prompts|public)\/[A-Za-z0-9_./-]+$/.test(token)) continue;
    if (token.includes('*') || token.includes('<')) continue;
    const target = path.join(dir, token);
    if (token.endsWith('/')) mkdirSync(target, { recursive: true });
    else {
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, '');
    }
  }
  return dir;
}

function mutate(dir: string, relPath: string, change: (text: string) => string): void {
  const file = path.join(dir, relPath);
  writeFileSync(file, change(readFileSync(file, 'utf8')));
}

function problems(dir: string): string {
  return checkTimingsPage(dir).problems.join('\n');
}

describe('verify:timings guard', () => {
  it('passes on the real page and workflows', () => {
    const report = checkTimingsPage(ROOT);
    expect(report.problems).toEqual([]);
    expect(report.summary).toContain('[verify:timings] PASS');
  });

  it('fails when a workflow cron changes and the page still lists the old one', () => {
    const dir = fixture();
    mutate(dir, '.github/workflows/nightly-upkeep.yml', (text) =>
      text.replace('17 9 * * *', '18 9 * * *')
    );
    const found = problems(dir);
    expect(found).toContain('nightly-upkeep.yml');
    expect(found).toContain('17 9 * * *');
  });

  it('fails when a scheduled workflow is missing from section 5', () => {
    const dir = fixture();
    mutate(dir, PAGE, (text) => text.replace(/^\| `repo-ops\.yml`.*\n/m, ''));
    expect(problems(dir)).toContain('repo-ops.yml');
  });

  it('fails when the land-queue push trigger or cron changes', () => {
    const dir = fixture();
    mutate(dir, '.github/workflows/land-queue.yml', (text) =>
      text.replace('"queue-*"', '"other-*"').replace('*/5 * * * *', '*/10 * * * *')
    );
    const found = problems(dir);
    expect(found).toContain('queue-*');
    expect(found).toContain('*/5 * * * *');
  });

  it('fails when a named source path is gone', () => {
    const dir = fixture();
    rmSync(path.join(dir, 'docs/agent/rules/PLAN_LIFECYCLE.md'));
    expect(problems(dir)).toContain('docs/agent/rules/PLAN_LIFECYCLE.md');
  });
});
