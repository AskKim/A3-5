/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests the doc index check against throwaway folders: a clean tree reports a
 * clean rolling-issue body; a state or findings page without its table row is named; a docs/README
 * gap reported by `audit:docs` is named; a stale row in either README is named with its line and
 * path; and a page named by a rule that does not exist is named, while fenced examples, wildcards
 * and existing pages stay quiet.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `runCheck()`, `parseAuditDocsGaps()`, `checkRuleNamedPages()` and `formatIssueBody()` from
 * `scripts/check-doc-index.ts` against temporary fixture trees without touching GitHub.
 */

import fs from 'node:fs';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ISSUE_MARKER,
  buildAuditDocsCommand,
  checkRuleNamedPages,
  formatIssueBody,
  parseAuditDocsGaps,
  runCheck,
} from '../../../scripts/check-doc-index';

const AUDIT_CLEAN = [
  '[audit:docs] OK — index gaps',
  '[audit:docs] 10 files scanned, 2 README(s), 0 finding(s).',
].join('\n');

function write(root: string, relative: string, content: string): void {
  const full = path.join(root, relative);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, content, 'utf8');
}

function setupFixture(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'doc-index-check-'));
  write(root, 'docs/agent/state/page-one.md', '# One\n');
  write(root, 'docs/agent/state/page-two.md', '# Two\n');
  write(root, 'docs/agent/findings/finding-one.md', '# Finding\n');
  write(
    root,
    'docs/agent/rules/SAMPLE.md',
    [
      '# Sample rule',
      '',
      'Read [page one](../state/page-one.md) and `docs/agent/findings/finding-one.md`.',
      'Wildcard stays quiet: `docs/agent/state/*.md`.',
      'Placeholder stays quiet: `docs/agent/platforms/<name>.md`.',
      '```text',
      '[fenced](../state/ignored.md) docs/agent/ignored.md',
      '```',
      '',
    ].join('\n')
  );
  write(
    root,
    'docs/agent/README.md',
    [
      '### state/ — what is true at the start of a run',
      '',
      '| Page | What it holds |',
      '| --- | --- |',
      '| [`page-one.md`](./state/page-one.md) | One. |',
      '| [`page-two.md`](./state/page-two.md) | Two. |',
      '',
      '### findings/ — one page per area, proved and kept',
      '',
      '| Page | What it holds |',
      '| --- | --- |',
      '| [`finding-one.md`](./findings/finding-one.md) | Finding. |',
      '',
    ].join('\n')
  );
  write(
    root,
    'docs/README.md',
    [
      '| Document | What it answers |',
      '| --- | --- |',
      '| [`agent/state/page-one.md`](./agent/state/page-one.md) | One. |',
      '| [`agent/state/page-two.md`](./agent/state/page-two.md) | Two. |',
      '| [`agent/findings/finding-one.md`](./agent/findings/finding-one.md) | Finding. |',
      '',
    ].join('\n')
  );
  return root;
}

describe('doc index check', () => {
  it('starts audit:docs through npm.cmd with a shell on win32 and bare npm without a shell elsewhere', () => {
    expect(buildAuditDocsCommand('win32')).toEqual({
      command: 'npm.cmd',
      args: ['run', '--silent', 'audit:docs'],
      shell: true,
    });
    for (const platform of ['linux', 'darwin'] as const) {
      expect(buildAuditDocsCommand(platform)).toEqual({
        command: 'npm',
        args: ['run', '--silent', 'audit:docs'],
        shell: false,
      });
    }
  });

  it('reports a clean run in the rolling issue body', () => {
    const root = setupFixture();
    const report = runCheck({
      root,
      checkedAt: '2026-12-17',
      baseTip: 'abcdef123',
      auditOutput: AUDIT_CLEAN,
      auditStatus: 0,
    });
    expect(report.findings).toEqual([]);
    expect(report.statePages).toEqual(['docs/agent/state/page-one.md', 'docs/agent/state/page-two.md']);
    expect(report.findingsPages).toEqual(['docs/agent/findings/finding-one.md']);

    const body = formatIssueBody(report);
    expect(body.startsWith(`${ISSUE_MARKER}\n# Doc index check — 2026-12-17`)).toBe(true);
    expect(body).toContain('Clean run:');
    expect(body).toContain('- State pages checked: 2');
    expect(body).toContain('- Missing `docs/agent/README.md` rows: 0');
    expect(body).toContain('- Missing `docs/README.md` rows: 0');
    expect(body).not.toContain('Needs a look');
  });

  it('names a missing docs/agent/README.md row and a docs/README.md gap from audit:docs', () => {
    const root = setupFixture();
    write(root, 'docs/agent/state/page-three.md', '# Three\n');
    write(root, 'docs/agent/findings/finding-two.md', '# Two\n');
    write(
      root,
      'docs/agent/README.md',
      [
        '### state/ — what is true at the start of a run',
        '',
        '| Page | What it holds |',
        '| --- | --- |',
        '| [`page-one.md`](./state/page-one.md) | One. |',
        '| [`page-two.md`](./state/page-two.md) | Two. |',
        '',
        '### findings/ — one page per area, proved and kept',
        '',
        '| Page | What it holds |',
        '| --- | --- |',
        '| [`finding-one.md`](./findings/finding-one.md) | Finding. |',
      ].join('\n')
    );
    const audit = [
      '[audit:docs] 2 — index gaps:',
      '  - docs/agent/findings/finding-two.md missing from docs/README.md',
      '  - docs/WIRING_GUIDE.md missing from docs/README.md',
      '[audit:docs] 10 files scanned, 2 README(s), 2 finding(s).',
    ].join('\n');
    const report = runCheck({ root, checkedAt: '2026-12-17', baseTip: 'abcdef123', auditOutput: audit, auditStatus: 0 });

    expect(report.findings.map((finding) => finding.kind)).toEqual([
      'missing-agent-row',
      'missing-agent-row',
      'missing-docs-row',
    ]);
    const messages = report.findings.map((finding) => finding.message).join('\n');
    expect(messages).toContain('`docs/agent/state/page-three.md`');
    expect(messages).toContain('`docs/agent/findings/finding-two.md`');
    expect(messages).toContain('reported by `npm run audit:docs`');
    expect(messages).not.toContain('docs/WIRING_GUIDE.md');

    const body = formatIssueBody(report);
    expect(body).toContain('Needs a look: 3 missing or stale row(s).');
    expect(body).toContain('## Missing `docs/agent/README.md` rows (2)');
    expect(body).toContain('## Missing `docs/README.md` rows (1)');
  });

  it('requires a state page row in the state table, not the findings table', () => {
    const root = setupFixture();
    write(
      root,
      'docs/agent/README.md',
      [
        '### state/ — what is true at the start of a run',
        '',
        '| Page | What it holds |',
        '| --- | --- |',
        '| [`page-one.md`](./state/page-one.md) | One. |',
        '',
        '### findings/ — one page per area, proved and kept',
        '',
        '| Page | What it holds |',
        '| --- | --- |',
        '| [`finding-one.md`](./findings/finding-one.md) | Finding. |',
        '| [`page-two.md`](./state/page-two.md) | Wrong table. |',
        '',
      ].join('\n')
    );
    const report = runCheck({ root, auditOutput: AUDIT_CLEAN, auditStatus: 0 });
    expect(report.findings.map((finding) => `${finding.kind}:${finding.path}`)).toEqual([
      'missing-agent-row:docs/agent/state/page-two.md',
    ]);
  });

  it('names stale rows in both READMEs with their line and dead path', () => {
    const root = setupFixture();
    write(
      root,
      'docs/agent/README.md',
      [
        '### state/ — what is true at the start of a run',
        '',
        '| Page | What it holds |',
        '| --- | --- |',
        '| [`page-one.md`](./state/page-one.md) | One. |',
        '| [`page-two.md`](./state/page-two.md) | Two. |',
        '| [`gone.md`](./state/gone.md) | Gone. |',
        '',
        '### findings/ — one page per area, proved and kept',
        '',
        '| Page | What it holds |',
        '| --- | --- |',
        '| [`finding-one.md`](./findings/finding-one.md) | Finding. |',
        '',
      ].join('\n')
    );
    write(
      root,
      'docs/README.md',
      [
        '| Document | What it answers |',
        '| --- | --- |',
        '| [`agent/state/page-one.md`](./agent/state/page-one.md) | One. |',
        '| [`agent/state/page-two.md`](./agent/state/page-two.md) | Two. |',
        '| [`agent/findings/finding-one.md`](./agent/findings/finding-one.md) | Finding. |',
        '- [`old.md`](./agent/findings/old.md) — Old.',
        '',
      ].join('\n')
    );
    const report = runCheck({ root, checkedAt: '2026-12-17', auditOutput: AUDIT_CLEAN, auditStatus: 0 });
    const stale = report.findings.filter((finding) => finding.kind === 'stale-row');
    expect(stale).toHaveLength(2);
    const messages = stale.map((finding) => finding.message).join('\n');
    expect(messages).toContain('`docs/agent/README.md:7`');
    expect(messages).toContain('`docs/agent/state/gone.md`');
    expect(messages).toContain('`docs/README.md:6`');
    expect(messages).toContain('`docs/agent/findings/old.md`');
  });

  it('names a page a rule names that does not exist and ignores fenced or wildcard examples', () => {
    const root = setupFixture();
    write(
      root,
      'docs/agent/rules/SAMPLE.md',
      [
        '# Sample rule',
        '',
        'Read [page one](../state/page-one.md) and `docs/agent/findings/finding-one.md`.',
        'Wildcard stays quiet: `docs/agent/state/*.md`.',
        'Placeholder stays quiet: `docs/agent/platforms/<name>.md`.',
        'Broken link [missing](../state/gone.md).',
        'Broken path `docs/HUMAN_ACK.md`.',
        '```text',
        '[fenced](../state/ignored.md) docs/agent/ignored.md',
        '```',
        '',
      ].join('\n')
    );
    const result = checkRuleNamedPages(root);
    expect(result.ruleFiles).toBe(1);
    expect(result.findings.map((finding) => finding.path)).toEqual([
      'docs/agent/state/gone.md',
      'docs/HUMAN_ACK.md',
    ]);
    const messages = result.findings.map((finding) => finding.message).join('\n');
    expect(messages).toContain('`docs/agent/rules/SAMPLE.md:6`');
    expect(messages).toContain('`docs/agent/rules/SAMPLE.md:7`');
    expect(messages).not.toContain('ignored.md');
  });

  it('reads only state/findings gaps from audit:docs and reports a missing summary as a failed check', () => {
    const parsed = parseAuditDocsGaps(
      [
        '[audit:docs] 2 — index gaps:',
        '  - docs/agent/state/needed.md missing from docs/README.md',
        '  - docs/WIRING_GUIDE.md missing from docs/README.md',
        '[audit:docs] 10 files scanned, 2 README(s), 2 finding(s).',
      ].join('\n')
    );
    expect(parsed.hasSummary).toBe(true);
    expect(parsed.gaps).toEqual(['docs/agent/state/needed.md']);

    const root = setupFixture();
    const noSummary = runCheck({ root, auditOutput: 'boom', auditStatus: 0 });
    expect(noSummary.findings.map((finding) => finding.kind)).toEqual(['tool-error']);
    const failed = runCheck({ root, auditOutput: AUDIT_CLEAN, auditStatus: 1 });
    expect(failed.findings.map((finding) => finding.kind)).toEqual(['tool-error']);
    const empty = runCheck({ root, auditOutput: '', auditStatus: 1 });
    expect(empty.findings[0].message).toContain('could not be started');
    expect(empty.findings[0].message).toContain('`npm run audit:docs`');
  });
});
