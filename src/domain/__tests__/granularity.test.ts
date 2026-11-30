/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import { auditGranularity, fileOverlapRatio } from '../improvements/granularity';
import type { ImprovementEntry } from '../improvements/types';

function entry(overrides: Partial<ImprovementEntry>): ImprovementEntry {
  return {
    id: 'IMP-001',
    title: 'A logged change',
    category: 'ci-tooling',
    source: 'session',
    summary: 'What changed.',
    userIntent: 'Why it existed.',
    files: [],
    invariants: [],
    restorePlaybook: ['Keep it.'],
    decidedOn: '2026-11-30',
    ...overrides,
  };
}

describe('fileOverlapRatio', () => {
  it('is 1 for the same paths and 0 for disjoint sets', () => {
    expect(fileOverlapRatio(['a.ts', 'b.ts'], ['b.ts', 'a.ts'])).toBe(1);
    expect(fileOverlapRatio(['a.ts'], ['b.ts'])).toBe(0);
  });

  it('counts shared paths over the union, and ignores leading path markers', () => {
    expect(fileOverlapRatio(['/a.ts', 'b.ts'], ['./b.ts', 'c.ts'])).toBeCloseTo(1 / 3);
  });

  it('is 0 when either side lists no files', () => {
    expect(fileOverlapRatio([], ['a.ts'])).toBe(0);
    expect(fileOverlapRatio(['a.ts'], [])).toBe(0);
  });
});

describe('auditGranularity', () => {
  const today = '2026-11-30';

  it('stays quiet when nothing is dated today', () => {
    const report = auditGranularity([entry({ decidedOn: '2026-11-29' })], { today });
    expect(report).toEqual({ today, todayCount: 0, warnings: [], omitted: 0 });
  });

  it('ignores entries with no decidedOn at all', () => {
    const legacy = entry({ decidedOn: undefined });
    expect(auditGranularity([legacy], { today }).todayCount).toBe(0);
  });

  it('flags a second entry on the same files in the same category as a series', () => {
    const first = entry({ id: 'IMP-001', files: ['src/a.ts', 'src/b.ts', 'src/c.ts'] });
    const second = entry({
      id: 'IMP-002',
      files: ['src/b.ts', 'src/c.ts'],
      title: 'The next slice',
    });

    const report = auditGranularity([first, second], { today });

    expect(report.todayCount).toBe(2);
    expect(report.warnings).toHaveLength(1);
    expect(report.warnings[0].entryId).toBe('IMP-002');
    expect(report.warnings[0].issue).toContain('IMP-001');
    expect(report.warnings[0].issue).toContain('extend that entry');
  });

  it('does not pair entries from different categories', () => {
    const first = entry({ id: 'IMP-001', files: ['src/a.ts'], category: 'ci-tooling' });
    const second = entry({ id: 'IMP-002', files: ['src/a.ts'], category: 'stability-pwa' });

    expect(auditGranularity([first, second], { today }).warnings).toEqual([]);
  });

  it('reports a day above the ceiling once, on its newest entry', () => {
    const entries = ['IMP-001', 'IMP-002', 'IMP-003'].map((id, index) =>
      entry({ id, files: [`src/file-${index}.ts`] })
    );

    const report = auditGranularity(entries, { today, maxEntriesPerDay: 2 });

    expect(report.todayCount).toBe(3);
    expect(report.warnings).toHaveLength(1);
    expect(report.warnings[0].entryId).toBe('IMP-003');
    expect(report.warnings[0].issue).toContain('3 entries are dated 2026-11-30');
  });

  it('caps the output and reports what it left out', () => {
    const entries = ['IMP-001', 'IMP-002', 'IMP-003', 'IMP-004'].map((id) =>
      entry({ id, files: ['src/shared.ts', 'src/second.ts'] })
    );

    const report = auditGranularity(entries, { today, maxEntriesPerDay: 1, maxWarnings: 2 });

    expect(report.warnings).toHaveLength(2);
    expect(report.omitted).toBe(2);
  });

  it('never offers a superseded entry as a fold-in target', () => {
    const closed = entry({
      id: 'IMP-001',
      files: ['src/a.ts'],
      status: 'superseded',
      supersededBy: 'IMP-009',
      decidedOn: '2026-11-20',
    });
    const fresh = entry({ id: 'IMP-002', files: ['src/a.ts'] });

    const report = auditGranularity([closed, fresh], { today });

    expect(report.warnings).toEqual([]);
  });

  it('does not call shared bookkeeping a shared series', () => {
    const first = entry({
      id: 'IMP-001',
      files: ['src/domain/improvements/registry-part-05.ts', 'IMPROVEMENTS.md', 'src/a.ts'],
      decidedOn: '2026-11-20',
    });
    const second = entry({
      id: 'IMP-002',
      files: ['src/domain/improvements/registry-part-05.ts', 'IMPROVEMENTS.md', 'src/b.ts'],
    });

    expect(auditGranularity([first, second], { today }).warnings).toEqual([]);
  });

  it('needs two shared working files, not one', () => {
    const first = entry({ id: 'IMP-001', files: ['src/a.ts'], decidedOn: '2026-11-20' });
    const second = entry({ id: 'IMP-002', files: ['src/a.ts', 'src/b.ts'] });

    expect(auditGranularity([first, second], { today }).warnings).toEqual([]);
  });

  it('flags at half of the working files', () => {
    const first = entry({
      id: 'IMP-001',
      files: ['src/a.ts', 'src/b.ts', 'src/c.ts', 'src/d.ts'],
      decidedOn: '2026-11-20',
    });
    const second = entry({ id: 'IMP-002', files: ['src/a.ts', 'src/b.ts'] });

    const report = auditGranularity([first, second], { today });

    expect(report.warnings).toHaveLength(1);
    expect(report.warnings[0].issue).toContain('50%');
  });

  it('stays quiet below half of the working files', () => {
    const first = entry({
      id: 'IMP-001',
      files: ['src/a.ts', 'src/b.ts', 'src/c.ts', 'src/d.ts'],
      decidedOn: '2026-11-20',
    });
    const second = entry({ id: 'IMP-002', files: ['src/a.ts', 'src/b.ts', 'src/x.ts'] });

    expect(auditGranularity([first, second], { today }).warnings).toEqual([]);
  });

  it('reports one note per pair, not one per direction', () => {
    const first = entry({ id: 'IMP-001', files: ['src/a.ts', 'src/b.ts'] });
    const second = entry({ id: 'IMP-002', files: ['src/a.ts', 'src/b.ts'] });

    const report = auditGranularity([first, second], { today });

    expect(report.warnings).toHaveLength(1);
  });
});
