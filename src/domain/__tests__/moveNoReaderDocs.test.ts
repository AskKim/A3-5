import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { runMoveBatch } from '../../../scripts/move-no-reader-docs';

const scratchDirs: string[] = [];

const scratchTree = (files: Record<string, string>): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'move-no-reader-docs-'));
  scratchDirs.push(dir);
  for (const [relative, body] of Object.entries(files)) {
    const absolute = path.join(dir, relative);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, body);
  }
  return dir;
};

const read = (root: string, relative: string): string =>
  fs.readFileSync(path.join(root, relative), 'utf8');

const exists = (root: string, relative: string): boolean =>
  fs.existsSync(path.join(root, relative));

afterEach(() => {
  for (const dir of scratchDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('move no-reader docs tool', () => {
  it('copies the oldest page, rewrites broken relative links in both repos, and keeps both indexes tidy', () => {
    const a3 = scratchTree({
      'docs/agent/state/old-2026-12-14.md': [
        '# Old',
        '',
        '[keep finding](../findings/keep-2026-12-14.md#part)',
        '![shot](./shot.png)',
        '[`rule`](../rules/RULE.md)',
        '[agent readme](../README.md)',
        '[external](https://example.com/x)',
        '',
      ].join('\n'),
      'docs/agent/state/shot.png': 'not really a png',
      'docs/agent/state/new-2026-12-15.md': '# New\n\n[old](./old-2026-12-14.md)\n',
      'docs/agent/findings/keep-2026-12-14.md':
        '# Keep\n\n[`old state`](../state/old-2026-12-14.md#history)\n',
      'docs/agent/rules/RULE.md': '# Rule\n\nNo state page is named here.\n',
      'docs/agent/README.md': [
        '# Agent docs',
        '',
        '### state/',
        '',
        '| Page | Notes |',
        '| --- | --- |',
        '| [`old-2026-12-14.md`](./state/old-2026-12-14.md) | old |',
        '| [`new-2026-12-15.md`](./state/new-2026-12-15.md) | new |',
        '',
        '### findings/',
        '',
        '| Page | Notes |',
        '| --- | --- |',
        '| [`keep-2026-12-14.md`](./findings/keep-2026-12-14.md) | keep |',
        '',
      ].join('\n'),
      'docs/README.md': [
        '# Docs',
        '',
        '| Page | Notes |',
        '| --- | --- |',
        '| [`old`](./agent/state/old-2026-12-14.md) | old |',
        '| [`keep`](./agent/findings/keep-2026-12-14.md) | keep; read of `docs/agent/state/old-2026-12-14.md` |',
        '',
      ].join('\n'),
    });
    const buffy = scratchTree({
      'README.md': '# Buffy\n\n## Pages\n\n- old bullet\n\n## Sanitize before you write\n',
      'agent/MOVED_FROM_A3_5.md': [
        'SPDX-FileCopyrightText: 2024-2026 AskKim',
        'SPDX-License-Identifier: AGPL-3.0-or-later',
        '',
        '# Moved from AskKim/A3-5',
        '',
        '**Last-Edited Timestamp:** 2026-12-18',
        '',
        '| Old A3-5 path | New buffy path | Batch | Notes |',
        '| --- | --- | --- | --- |',
        '| `docs/old.md` | `old.md` | Batch 5, 2026-12-19 | Moved as-is. |',
        '',
      ].join('\n'),
    });

    const result = runMoveBatch({
      a3Root: a3,
      buffyRoot: buffy,
      source: 'docs/agent/state',
      target: 'agent/archive/state',
      limit: 1,
      dryRun: false,
      date: '2026-12-19',
    });

    expect(result.exitCode).toBe(0);
    expect(result.moved.map((item) => item.from)).toEqual(['docs/agent/state/old-2026-12-14.md']);
    expect(result.skipped).toEqual([]);
    expect(exists(a3, 'docs/agent/state/old-2026-12-14.md')).toBe(false);
    expect(exists(buffy, 'agent/archive/state/old-2026-12-14.md')).toBe(true);

    const moved = read(buffy, 'agent/archive/state/old-2026-12-14.md');
    expect(moved).toContain(
      'https://github.com/AskKim/A3-5/blob/main/docs/agent/findings/keep-2026-12-14.md#part'
    );
    expect(moved).toContain(
      'https://github.com/AskKim/A3-5/blob/main/docs/agent/state/shot.png'
    );
    expect(moved).toContain('https://github.com/AskKim/A3-5/blob/main/docs/agent/rules/RULE.md');
    expect(moved).toContain('https://github.com/AskKim/A3-5/blob/main/docs/agent/README.md');
    expect(moved).toContain('[external](https://example.com/x)');

    expect(read(a3, 'docs/agent/findings/keep-2026-12-14.md')).toContain(
      'https://github.com/AskKim/buffy/blob/main/agent/archive/state/old-2026-12-14.md#history'
    );
    expect(read(a3, 'docs/agent/state/new-2026-12-15.md')).toContain(
      'https://github.com/AskKim/buffy/blob/main/agent/archive/state/old-2026-12-14.md'
    );

    const docsReadme = read(a3, 'docs/README.md');
    expect(docsReadme).not.toContain('| [`old`](./agent/state/old-2026-12-14.md) |');
    expect(docsReadme).toContain(
      '| [`keep`](./agent/findings/keep-2026-12-14.md) | keep; read of `docs/agent/state/old-2026-12-14.md` |'
    );
    const agentReadme = read(a3, 'docs/agent/README.md');
    expect(agentReadme).not.toContain('old-2026-12-14.md');
    expect(agentReadme).toContain('new-2026-12-15.md');
    expect(agentReadme).toContain('keep-2026-12-14.md');

    const movedMap = read(buffy, 'agent/MOVED_FROM_A3_5.md');
    expect(movedMap).toContain('`docs/agent/state/old-2026-12-14.md`');
    expect(movedMap).toContain('`agent/archive/state/old-2026-12-14.md`');
    expect(movedMap).toContain('Batch 6, 2026-12-19');
    expect(read(buffy, 'README.md')).toContain('agent/archive/');
    expect(exists(buffy, 'agent/archive/README.md')).toBe(true);
  });

  it('skips the humanAttention anchors, the Windows shell test page, and rule/check readers by name with reasons', () => {
    const a3 = scratchTree({
      'docs/agent/state/anchored-2026-12-14.md': '# Anchored\n',
      'docs/agent/state/windows-shell-updater-1-2026-12-18.md': '# Windows shell\n',
      'docs/agent/state/rule-read-2026-12-14.md': '# Rule read\n',
      'docs/agent/state/check-read-2026-12-14.md': '# Check read\n',
      'docs/agent/state/live-listed-2026-12-14.md': '# Live listed\n',
      'docs/agent/state/decision-read-2026-12-14.md': '# Decision read\n',
      'docs/agent/state/old-handoff-2026-12-14.md': '# Old handoff\n',
      'docs/decisions/decisions.json':
        '{"version":1,"decisions":[{"id":"test","where":"docs/agent/state/decision-read-2026-12-14.md"}]}\n',
      'docs/agent/state/movable-2026-12-14.md': '# Movable\n',
      'docs/agent/LIVE_DOCS.txt':
        '# Keep\n\ndocs/agent/state/live-listed-2026-12-14.md — live reader: test\n',
      'src/domain/humanAttentionRegister.ts':
        "export const anchors = [{ path: 'docs/agent/state/anchored-2026-12-14.md', contains: 'x' }];\n",
      'src/domain/__tests__/windowsShellUpdater.test.ts':
        "const state = readRepoFile('docs/agent/state/windows-shell-updater-1-2026-12-18.md');\n",
      'docs/agent/rules/RULE.md': 'Read [this page](../state/rule-read-2026-12-14.md).\n',
      'scripts/verify-page.ts':
        "const PAGE = 'docs/agent/state/check-read-2026-12-14.md';\n",
    });
    const buffy = scratchTree({ 'README.md': '# Buffy\n' });

    const result = runMoveBatch({
      a3Root: a3,
      buffyRoot: buffy,
      source: 'docs/agent/state',
      target: 'agent/archive/state',
      limit: 10,
      dryRun: false,
      date: '2026-12-19',
    });

    expect(result.exitCode).toBe(0);
    expect(result.moved.map((item) => item.from)).toEqual([
      'docs/agent/state/movable-2026-12-14.md',
    ]);
    expect(result.skipped).toEqual([
      {
        path: 'docs/agent/state/anchored-2026-12-14.md',
        reason: 'anchored in src/domain/humanAttentionRegister.ts',
        known: true,
      },
      {
        path: 'docs/agent/state/check-read-2026-12-14.md',
        reason: 'read by check scripts/verify-page.ts',
        known: true,
      },
      {
        path: 'docs/agent/state/decision-read-2026-12-14.md',
        reason: 'read by check docs/decisions/decisions.json (verify:decisions)',
        known: true,
      },
      {
        path: 'docs/agent/state/live-listed-2026-12-14.md',
        reason: 'listed in docs/agent/LIVE_DOCS.txt',
        known: true,
      },
      {
        path: 'docs/agent/state/old-handoff-2026-12-14.md',
        reason: 'handoff page — Bo is moving handoffs to AskKim/staging',
        known: true,
      },
      {
        path: 'docs/agent/state/rule-read-2026-12-14.md',
        reason: 'read by rule docs/agent/rules/RULE.md',
        known: true,
      },
      {
        path: 'docs/agent/state/windows-shell-updater-1-2026-12-18.md',
        reason: 'read by test src/domain/__tests__/windowsShellUpdater.test.ts',
        known: true,
      },
    ]);
    for (const skipped of ['anchored-2026-12-14.md', 'check-read-2026-12-14.md', 'decision-read-2026-12-14.md', 'live-listed-2026-12-14.md', 'old-handoff-2026-12-14.md', 'rule-read-2026-12-14.md', 'windows-shell-updater-1-2026-12-18.md']) {
      expect(exists(a3, `docs/agent/state/${skipped}`)).toBe(true);
      expect(exists(buffy, `agent/archive/state/${skipped}`)).toBe(false);
    }
    expect(exists(a3, 'docs/agent/state/movable-2026-12-14.md')).toBe(false);
    expect(exists(buffy, 'agent/archive/state/movable-2026-12-14.md')).toBe(true);
    const output = result.lines.join('\n');
    expect(output).toContain(
      'skip docs/agent/state/anchored-2026-12-14.md: anchored in src/domain/humanAttentionRegister.ts'
    );
    expect(output).toContain(
      'skip docs/agent/state/windows-shell-updater-1-2026-12-18.md: read by test src/domain/__tests__/windowsShellUpdater.test.ts'
    );
    expect(output).toContain(
      'skip docs/agent/state/decision-read-2026-12-14.md: read by check docs/decisions/decisions.json (verify:decisions)'
    );
    expect(output).toContain(
      'skip docs/agent/state/live-listed-2026-12-14.md: listed in docs/agent/LIVE_DOCS.txt'
    );
    expect(output).toContain(
      'skip docs/agent/state/old-handoff-2026-12-14.md: handoff page — Bo is moving handoffs to AskKim/staging'
    );
    expect(output).toContain('summary: 1 moved, 7 protected skipped, 0 unknown skipped');
  });

  it('skips a page already in the buffy map as a known skip and moves the next page', () => {
    const a3 = scratchTree({
      'docs/agent/state/old-2026-12-14.md': '# Old\n',
      'docs/agent/state/new-2026-12-15.md': '# New\n',
    });
    const buffy = scratchTree({
      'README.md': '# Buffy\n',
      'agent/archive/state/old-2026-12-14.md': '# Already there\n',
      'agent/MOVED_FROM_A3_5.md': [
        '| Old A3-5 path | New buffy path | Batch | Notes |',
        '| --- | --- | --- | --- |',
        '| `docs/agent/state/old-2026-12-14.md` | `agent/archive/state/old-2026-12-14.md` | Batch 10, 2026-12-19 | Moved. |',
        '',
      ].join('\n'),
    });

    const result = runMoveBatch({
      a3Root: a3,
      buffyRoot: buffy,
      source: 'docs/agent/state',
      target: 'agent/archive/state',
      limit: 1,
      dryRun: true,
      date: '2026-12-19',
    });

    expect(result.exitCode).toBe(0);
    expect(result.moved.map((item) => item.from)).toEqual(['docs/agent/state/new-2026-12-15.md']);
    expect(result.skipped).toEqual([
      {
        path: 'docs/agent/state/old-2026-12-14.md',
        reason: 'already in AskKim/buffy map',
        known: true,
      },
    ]);
    expect(result.lines.join('\n')).toContain(
      'skip docs/agent/state/old-2026-12-14.md: already in AskKim/buffy map'
    );
    expect(result.lines.join('\n')).toContain('summary: 1 would move, 1 protected skipped, 0 unknown skipped');
  });

  it('exits non-zero when a page is skipped for an unknown reason', () => {
    const a3 = scratchTree({
      'docs/agent/state/old-2026-12-14.md': '# Old\n',
      'docs/agent/README.md': '# Agent docs\n',
      'docs/README.md': '# Docs\n',
    });
    const buffy = scratchTree({
      'README.md': '# Buffy\n',
      'agent/archive/state/old-2026-12-14.md': '# Already there\n',
    });

    const result = runMoveBatch({
      a3Root: a3,
      buffyRoot: buffy,
      source: 'docs/agent/state',
      target: 'agent/archive/state',
      limit: 1,
      dryRun: true,
      date: '2026-12-19',
    });

    expect(result.exitCode).toBe(1);
    expect(result.moved).toEqual([]);
    expect(result.skipped).toEqual([
      {
        path: 'docs/agent/state/old-2026-12-14.md',
        reason: 'target already exists in AskKim/buffy',
        known: false,
      },
    ]);
    expect(result.lines.join('\n')).toContain(
      'skip docs/agent/state/old-2026-12-14.md: target already exists in AskKim/buffy'
    );
    expect(result.lines.join('\n')).toContain('summary: 0 would move, 0 protected skipped, 1 unknown skipped');
    expect(read(buffy, 'agent/archive/state/old-2026-12-14.md')).toBe('# Already there\n');
    expect(exists(a3, 'docs/agent/state/old-2026-12-14.md')).toBe(true);
  });
});
