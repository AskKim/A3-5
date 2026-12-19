/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for `scripts/check-generated-files.ts`. They drive simulated check
 * results and capture the rolling issue text, and they never touch GitHub or run a generator.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `GENERATED_CHECKS`, `parseGeneratedCheck`, `generatedFilesCheck`,
 * `formatGeneratedFilesCheckReport` and `summariseGeneratedFilesCheck` with injected check results.
 */
import { describe, expect, it } from 'vitest';
import {
  GENERATED_CHECKS,
  ISSUE_LABEL,
  ISSUE_MARKER,
  formatGeneratedFilesCheckReport,
  generatedFilesCheck,
  parseGeneratedCheck,
  summariseGeneratedFilesCheck,
  type GeneratedCheckSpec,
} from '../../../scripts/check-generated-files';

const SHA = '1234567890abcdef1234567890abcdef12345678';
const NOW = Date.parse('2026-12-19T10:37:00Z');

function run(
  failIds: string[],
  options: { dryRun?: boolean; publish?: boolean } = {}
): Promise<Awaited<ReturnType<typeof generatedFilesCheck>>> {
  return generatedFilesCheck({
    cwd: process.cwd(),
    baseSha: SHA,
    now: NOW,
    dryRun: options.dryRun ?? false,
    runCheck: (spec: GeneratedCheckSpec) =>
      failIds.includes(spec.id)
        ? { status: 1, out: `[${spec.id}] FAIL — stale file for ${spec.id}\n` }
        : { status: 0, out: `[${spec.id}] PASS\n` },
    publishReport: options.publish === false ? undefined : () => undefined,
  });
}

describe('generated files check', () => {
  it('covers the requested eight verify checks and both drift tests', () => {
    const ids = GENERATED_CHECKS.map((check) => check.id);
    expect(ids).toEqual([
      'verify:wire-index',
      'verify:ask-index',
      'verify:knowledge-base',
      'verify:modules',
      'verify:inventory',
      'verify:remaining-work',
      'verify:agent-config',
      'verify:changelog-modules',
      'adminWorkflowsCatalog.test.ts',
      'adminPlanRunSummary.test.ts',
    ]);
    for (const check of GENERATED_CHECKS) {
      expect(check.fix).not.toBe('');
      expect(check.files.length).toBeGreaterThan(0);
    }
  });

  it('keeps the failure lines when a check fails and drops them when it passes', () => {
    const spec = GENERATED_CHECKS[0];
    const failed = parseGeneratedCheck(spec, 1, 'line one\n\nline two\n');
    expect(failed.ok).toBe(false);
    expect(failed.findings).toEqual(['line one', 'line two']);
    const passed = parseGeneratedCheck(spec, 0, 'whatever\n');
    expect(passed.ok).toBe(true);
    expect(passed.findings).toEqual([]);
    const silent = parseGeneratedCheck(spec, 2, '');
    expect(silent.findings).toEqual(['check exited 2 with no output']);
  });

  it('names each stale file, its fix command and the tree SHA in the issue', async () => {
    const summary = await run(['verify:wire-index', 'adminWorkflowsCatalog.test.ts']);
    expect(summary.clean).toBe(false);
    expect(summary.stale).toEqual([
      {
        file: 'docs/agent/team/wire/INDEX.md',
        fix: 'npm run wire:index',
        check: 'verify:wire-index',
      },
      {
        file: 'src/app/adminWorkflows.ts',
        fix: 'npm run workflows:write',
        check: 'adminWorkflowsCatalog.test.ts',
      },
    ]);
    const body = formatGeneratedFilesCheckReport(summary);
    expect(body).toContain(ISSUE_MARKER);
    expect(body).toContain(SHA);
    expect(body).toContain('`docs/agent/team/wire/INDEX.md` | `verify:wire-index` | `npm run wire:index`');
    expect(body).toContain('`src/app/adminWorkflows.ts` | `adminWorkflowsCatalog.test.ts` | `npm run workflows:write`');
    expect(body).toContain('never edits repository files');
  });

  it('reports a clean result on the same issue when every check passes', async () => {
    const summary = await run([]);
    expect(summary.clean).toBe(true);
    expect(summary.stale).toEqual([]);
    const body = formatGeneratedFilesCheckReport(summary);
    expect(body).toContain(ISSUE_MARKER);
    expect(body).toContain('Clean result: all 10 checks passed');
    expect(body).toContain('| `verify:wire-index` | `npm run verify:wire-index` | PASS |');
    expect(body).not.toContain('## Stale files');
  });

  it('still publishes on a dry run unless publishing is off, and logs each stale file', async () => {
    let published = 0;
    await generatedFilesCheck({
      cwd: process.cwd(),
      baseSha: SHA,
      now: NOW,
      dryRun: true,
      runCheck: () => ({ status: 0, out: '' }),
      publishReport: () => {
        published += 1;
      },
    });
    expect(published).toBe(1);

    const summary = await generatedFilesCheck({
      cwd: process.cwd(),
      baseSha: SHA,
      now: NOW,
      dryRun: true,
      runCheck: () => ({ status: 0, out: '' }),
    });
    expect(summary.dryRun).toBe(true);
    const quiet = await run(['verify:modules']);
    const lines = summariseGeneratedFilesCheck(quiet);
    expect(lines[0]).toContain('1 stale file(s)');
    expect(lines[1]).toContain('STALE MODULES.md');
    expect(lines[1]).toContain('npm run list:modules -- --write');
    expect(ISSUE_LABEL).toBe('generated-files-check');
  });
});
