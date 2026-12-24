/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests the weekly doc sweep against simulated tool output: each finding keeps
 * the file path it names, a finding run reports every check as failed, and a clean run still
 * publishes a short clean result to the rolling issue. It never touches GitHub or the tree.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives the exported parsers, `weeklyDocSweep()`, `formatWeeklyDocSweepReport()` and
 * `summariseWeeklyDocSweep()` from `scripts/weekly-doc-sweep.ts` with injected check results and a
 * captured publisher, following `cleanupFailedBranches.test.ts`.
 */

import { describe, expect, it } from 'vitest';
import {
  ISSUE_MARKER,
  formatWeeklyDocSweepReport,
  parseAuditDocs,
  parseCheckDocClaims,
  parseAgentDocLinks,
  summariseWeeklyDocSweep,
  weeklyDocSweep,
  type DocCheckSpec,
  type WeeklyDocSweepSummary,
} from '../../../scripts/weekly-doc-sweep';

const CLAIMS_FINDING = [
  '[check:doc-claims] docs/agent/rules/EXAMPLE.md:12 — path claim "docs/agent/GONE.md": no file named `docs/agent/GONE.md` is in the tree',
  '[check:doc-claims] FAIL — 1 claim(s) in 10 source(s) name something the tree does not have',
].join('\n');

const CLAIMS_CLEAN = [
  '[check:doc-claims] PASS — 10 source(s) read, and every path, `npm run` name, `?route=` value and page a sentence claims is backed by the tree',
].join('\n');

const LINKS_FINDING = [
  '[verify:agent-doc-links] FAIL — 1 link(s) do not resolve:',
  '  - docs/agent/rules/EXAMPLE.md:5 -> ./GONE.md — no such file (docs/agent/rules/GONE.md)',
].join('\n');

const LINKS_CLEAN = [
  '[verify:agent-doc-links] PASS — 12 Markdown link(s) across 2 file(s) resolve from the folder each is written in, and 1 `#fragment`(s) match a heading in the file they open.',
].join('\n');

const AUDIT_FINDING = [
  '[audit:docs] OK — modules no README names',
  '[audit:docs] 1 — index gaps:',
  '  - docs/agent/state/NEW.md missing from docs/README.md',
  '[audit:docs] 10 files scanned, 2 README(s), 1 finding(s).',
].join('\n');

const AUDIT_CLEAN = [
  '[audit:docs] OK — modules no README names',
  '[audit:docs] OK — index gaps',
  '[audit:docs] 10 files scanned, 2 README(s), 0 finding(s).',
].join('\n');

const NOW = Date.UTC(2026, 11, 20, 2, 23, 0);
const BASE = 'abcdef1234567890abcdef1234567890abcdef12';

function runWith(
  outputs: Record<string, { status: number; out: string }>
): (spec: DocCheckSpec) => { status: number; out: string } {
  return (spec) => outputs[spec.id] ?? { status: 1, out: '' };
}

describe('weekly-doc-sweep parsers', () => {
  it('keeps the file path at the start of each check:doc-claims finding', () => {
    const parsed = parseCheckDocClaims(1, CLAIMS_FINDING);
    expect(parsed.ok).toBe(false);
    expect(parsed.findings).toHaveLength(1);
    expect(parsed.findings[0].startsWith('docs/agent/rules/EXAMPLE.md:12 — ')).toBe(true);
    expect(parsed.verdict.startsWith('FAIL')).toBe(true);
    expect(parsed.toolError).toBe('');
  });

  it('treats a PASS verdict as clean', () => {
    const parsed = parseCheckDocClaims(0, CLAIMS_CLEAN);
    expect(parsed.ok).toBe(true);
    expect(parsed.findings).toEqual([]);
    expect(parsed.toolError).toBe('');
  });

  it('keeps the file path at the start of each dead-link finding', () => {
    const parsed = parseAgentDocLinks(1, LINKS_FINDING);
    expect(parsed.ok).toBe(false);
    expect(parsed.findings).toEqual([
      'docs/agent/rules/EXAMPLE.md:5 -> ./GONE.md — no such file (docs/agent/rules/GONE.md)',
    ]);
    expect(parseAgentDocLinks(0, LINKS_CLEAN).ok).toBe(true);
  });

  it('reads audit:docs findings and its clean summary', () => {
    const parsed = parseAuditDocs(1, AUDIT_FINDING);
    expect(parsed.ok).toBe(false);
    expect(parsed.findings).toEqual(['docs/agent/state/NEW.md missing from docs/README.md']);
    expect(parsed.verdict).toBe('10 files scanned, 2 README(s), 1 finding(s).');
    expect(parseAuditDocs(0, AUDIT_CLEAN).ok).toBe(true);
  });

  it('records a tool error when a check prints no verdict line', () => {
    const parsed = parseCheckDocClaims(0, 'something went wrong');
    expect(parsed.ok).toBe(false);
    expect(parsed.toolError).toContain('printed no verdict');
  });
});

describe('weeklyDocSweep', () => {
  it('publishes one report listing every finding with its file path', async () => {
    const published: WeeklyDocSweepSummary[] = [];
    const summary = await weeklyDocSweep({
      cwd: process.cwd(),
      baseSha: BASE,
      now: NOW,
      runCheck: runWith({
        'check:doc-claims': { status: 1, out: CLAIMS_FINDING },
        'verify:agent-doc-links': { status: 1, out: LINKS_FINDING },
        'audit:docs': { status: 1, out: AUDIT_FINDING },
      }),
      publishReport: (value) => {
        published.push(value);
      },
    });

    expect(published).toHaveLength(1);
    expect(summary.clean).toBe(false);
    expect(summary.totalFindings).toBe(3);
    expect(summary.date).toBe('2026-12-20');
    expect(summary.finishedAt).toBe('2026-12-20T02:23:00Z');

    const body = formatWeeklyDocSweepReport(summary);
    expect(body.startsWith(ISSUE_MARKER)).toBe(true);
    expect(body).toContain('# Weekly doc sweep — 2026-12-20');
    expect(body).toContain(`\`${BASE}\``);
    expect(body).toContain('docs/agent/rules/EXAMPLE.md:12');
    expect(body).toContain('docs/agent/rules/EXAMPLE.md:5');
    expect(body).toContain('docs/agent/state/NEW.md missing from docs/README.md');
    expect(body).toContain('| `check:doc-claims` | `npm run check:doc-claims` | FAIL | 1 |');
    expect(body).toContain('| `verify:agent-doc-links` | `npm run verify:agent-doc-links` | FAIL | 1 |');
    expect(body).toContain('| `audit:docs` | `npm run audit:docs -- --check` | FAIL | 1 |');
    expect(summariseWeeklyDocSweep(summary).join('\n')).toContain(
      'docs/agent/rules/EXAMPLE.md:12'
    );
  });

  it('still publishes a short clean result when all three checks pass', async () => {
    const published: WeeklyDocSweepSummary[] = [];
    const summary = await weeklyDocSweep({
      cwd: process.cwd(),
      baseSha: BASE,
      now: NOW,
      runCheck: runWith({
        'check:doc-claims': { status: 0, out: CLAIMS_CLEAN },
        'verify:agent-doc-links': { status: 0, out: LINKS_CLEAN },
        'audit:docs': { status: 0, out: AUDIT_CLEAN },
      }),
      publishReport: (value) => {
        published.push(value);
      },
    });

    expect(published).toHaveLength(1);
    expect(summary.clean).toBe(true);
    expect(summary.totalFindings).toBe(0);
    const body = formatWeeklyDocSweepReport(summary);
    expect(body.startsWith(ISSUE_MARKER)).toBe(true);
    expect(body).toContain('Clean result: all three checks passed');
    expect(body).toContain('| `check:doc-claims` | `npm run check:doc-claims` | PASS | 0 |');
    expect(body).toContain('| `verify:agent-doc-links` | `npm run verify:agent-doc-links` | PASS | 0 |');
    expect(body).toContain('| `audit:docs` | `npm run audit:docs -- --check` | PASS | 0 |');
    expect(body).not.toContain('### `npm run check:doc-claims`');
    expect(summariseWeeklyDocSweep(summary)[0]).toContain('Clean');
  });

  it('weeklyDocSweep never publishes in a dry run and marks the report as a dry run', async () => {
    const summary = await weeklyDocSweep({
      cwd: process.cwd(),
      baseSha: BASE,
      now: NOW,
      dryRun: true,
      runCheck: runWith({
        'check:doc-claims': { status: 0, out: CLAIMS_CLEAN },
        'verify:agent-doc-links': { status: 0, out: LINKS_CLEAN },
        'audit:docs': { status: 0, out: AUDIT_CLEAN },
      }),
    });
    expect(summary.dryRun).toBe(true);
    expect(formatWeeklyDocSweepReport(summary)).toContain('Dry run: the rolling issue was not changed.');
  });

  it('weeklyDocSweep reports a tool error as a finding and keeps the run non-clean', async () => {
    const summary = await weeklyDocSweep({
      cwd: process.cwd(),
      baseSha: BASE,
      now: NOW,
      runCheck: runWith({
        'check:doc-claims': { status: 0, out: CLAIMS_CLEAN },
        'verify:agent-doc-links': { status: 0, out: LINKS_CLEAN },
        'audit:docs': { status: 0, out: 'garbage output' },
      }),
      publishReport: () => {},
    });
    expect(summary.clean).toBe(false);
    expect(summary.totalFindings).toBe(1);
    const body = formatWeeklyDocSweepReport(summary);
    expect(body).toContain('- Tool error:');
    expect(body).toContain('audit:docs printed no summary line');
  });
});
