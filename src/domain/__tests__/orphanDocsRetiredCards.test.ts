/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests the orphan docs and retired wake card job against simulated trees:
 * an unlinked, unindexed page is listed with its path and why; a wake card whose chat label is not
 * in the wire or claims is listed, while a live card is not; and a clean tree publishes a short
 * clean result. It never touches GitHub or the working tree.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives the exported pure scans, `orphanDocsRetiredCards()`, `formatOrphanDocsReport()` and
 * `summariseOrphanDocsRetiredCards()` from `scripts/orphan-docs-retired-cards.ts` with simulated
 * file maps and a captured publisher, following `weeklyDocSweep.test.ts`.
 */

import { describe, expect, it } from 'vitest';
import {
  ISSUE_MARKER,
  formatOrphanDocsReport,
  linksIn,
  orphanDocsRetiredCards,
  scanOrphanDocsAndRetiredCards,
  summariseOrphanDocsRetiredCards,
  type OrphanDocsScan,
  type OrphanDocsRetiredCardsSummary,
} from '../../../scripts/orphan-docs-retired-cards';

const NOW = Date.UTC(2026, 11, 20, 2, 41, 0);
const BASE = 'abcdef1234567890abcdef1234567890abcdef12';

const WIRE = [
  '# The wire — chats',
  '',
  '<!-- wire:entries -->',
  '',
  '### 2026-12-17 06:28 CST — chats (chat: freebuff/1a2b3c4d5e6f708192a3b4c5)',
  '',
  '- Chat: freebuff/1a2b3c4d5e6f708192a3b4c5',
  '',
  '### 2026-12-15 13:03 CST — chats (chat: KINDLE-DIALOG-2)',
  '',
  '- Chat: KINDLE-DIALOG-2',
].join('\n');

const CLAIM = JSON.stringify({ plan: 'workorder-example', label: 'c24f845', kind: 'chat' });

function card(label: string): string {
  return [
    `# Wake card — ${label}`,
    '',
    '- Wire mark: main `abcdef1234567890abcdef1234567890abcdef12` 2026-12-17 06:28 CST',
    '- Next step: keep going.',
    '- Proof line: npm run verify:wake-cards PASS.',
  ].join('\n');
}

function simulatedScan(): OrphanDocsScan {
  return {
    trackedMarkdown: [
      'README.md',
      'docs/README.md',
      'docs/agent/README.md',
      'docs/agent/MEMORY_JOGGER.md',
      'docs/agent/rules/INDEXED.md',
      'docs/agent/state/linked.md',
      'docs/agent/team/wire/chats.md',
      'docs/agent/team/wake/README.md',
      'docs/agent/team/wake/TEMPLATE.md',
      'docs/agent/team/wake/kindle-dialog-2.md',
      'docs/agent/team/wake/retiredchat.md',
      'docs/orphan.md',
      'docs/fenced-only.md',
      'docs/image-only.md',
    ],
    contents: {
      'README.md': '# Front door\n\nDocs: [the docs index](./docs/README.md).\n',
      'docs/README.md': [
        '# Docs index',
        '',
        '| Page | What it answers |',
        '| --- | --- |',
        '| [`agent/state/linked.md`](./agent/state/linked.md) | Linked state page. |',
        '| [`INDEXED.md`](./agent/rules/INDEXED.md) | Named rule. |',
      ].join('\n'),
      'docs/agent/README.md': '# Agent docs\n',
      'docs/agent/MEMORY_JOGGER.md': [
        '# Memory jogger',
        '',
        'Read `docs/agent/rules/INDEXED.md` and [the wake card home](./team/wake/README.md).',
      ].join('\n'),
      'docs/agent/rules/INDEXED.md': '# Indexed rule\n',
      'docs/agent/state/linked.md': '# Linked state\n',
      'docs/agent/team/wire/chats.md': WIRE,
      'docs/agent/team/wake/README.md':
        '# Wake cards\n\n[example](./kindle-dialog-2.md) [template](./TEMPLATE.md)\n',
      'docs/agent/team/wake/TEMPLATE.md': '# Wake card — <chat label>\n',
      'docs/agent/team/wake/kindle-dialog-2.md': card('kindle-dialog-2'),
      'docs/agent/team/wake/retiredchat.md': card('retiredchat'),
      'docs/orphan.md': '# Orphan page\n',
      'docs/fenced-only.md': [
        '# Fenced only',
        '',
        '```md',
        '[example](../orphan.md)',
        '```',
        '',
        'An inline `[example](../orphan.md)` is not a link.',
      ].join('\n'),
      'docs/image-only.md': [
        '# Image only',
        '',
        '![diagram](../orphan.md)',
      ].join('\n'),
      'docs/plans/claims/workorder-example.json': CLAIM,
    },
  };
}

describe('orphan-docs-retired-cards scan', () => {
  it('ignores links inside fences, inline code and image syntax', () => {
    expect(linksIn('[ok](./a.md) ![img](./b.png) `[no](./c.md)`')).toEqual(['./a.md']);
    expect(linksIn('```\n[x](./d.md)\n```\n[y](./e.md)')).toEqual(['./e.md']);
  });

  it('lists only docs pages with no inbound link and no index mention', () => {
    const result = scanOrphanDocsAndRetiredCards(simulatedScan());
    const orphanPaths = result.orphans.map((orphan) => orphan.path);
    expect(orphanPaths).toContain('docs/orphan.md');
    expect(orphanPaths).toContain('docs/fenced-only.md');
    expect(orphanPaths).toContain('docs/image-only.md');
    expect(orphanPaths).not.toContain('docs/agent/state/linked.md');
    expect(orphanPaths).not.toContain('docs/agent/rules/INDEXED.md');
    expect(orphanPaths).not.toContain('docs/agent/team/wake/kindle-dialog-2.md');
    expect(orphanPaths).not.toContain('docs/README.md');
    expect(orphanPaths).not.toContain('docs/agent/team/wake/README.md');
    const orphan = result.orphans.find((entry) => entry.path === 'docs/orphan.md');
    expect(orphan?.reason).toContain('no inbound link from any tracked Markdown page');
    expect(orphan?.reason).toContain('docs/agent/MEMORY_JOGGER.md');
  });

  it('lists a wake card whose chat label is not live and keeps live labels from wire and claims', () => {
    const result = scanOrphanDocsAndRetiredCards(simulatedScan());
    expect(result.liveLabels.has('kindle-dialog-2')).toBe(true);
    expect(result.liveLabels.has('freebuff/1a2b3c4d5e6f708192a3b4c5')).toBe(true);
    expect(result.liveLabels.has('c24f845')).toBe(true);
    expect(result.liveLabels.has('retiredchat')).toBe(false);
    expect(result.retiredCards).toHaveLength(1);
    expect(result.retiredCards[0].path).toBe('docs/agent/team/wake/retiredchat.md');
    expect(result.retiredCards[0].label).toBe('retiredchat');
    expect(result.retiredCards[0].reason).toContain('is not named in docs/agent/team/wire/chats.md');
  });
});

describe('orphanDocsRetiredCards', () => {
  it('publishes one report with an orphan page and a retired wake card, each with its reason', async () => {
    const published: OrphanDocsRetiredCardsSummary[] = [];
    const summary = await orphanDocsRetiredCards({
      cwd: process.cwd(),
      baseSha: BASE,
      now: NOW,
      scan: simulatedScan(),
      publishReport: (value) => {
        published.push(value);
      },
    });

    expect(published).toHaveLength(1);
    expect(summary.clean).toBe(false);
    expect(summary.orphans.map((entry) => entry.path)).toContain('docs/orphan.md');
    expect(summary.retiredCards.map((entry) => entry.path)).toEqual([
      'docs/agent/team/wake/retiredchat.md',
    ]);
    expect(summary.totalFindings).toBe(summary.orphans.length + summary.retiredCards.length);
    expect(summary.date).toBe('2026-12-20');
    expect(summary.finishedAt).toBe('2026-12-20T02:41:00Z');

    const body = formatOrphanDocsReport(summary);
    expect(body.startsWith(ISSUE_MARKER)).toBe(true);
    expect(body).toContain('# Orphan docs and retired wake cards — 2026-12-20');
    expect(body).toContain(`\`${BASE}\``);
    expect(body).toContain('- `docs/orphan.md` — no inbound link from any tracked Markdown page');
    expect(body).toContain(
      '- `docs/agent/team/wake/retiredchat.md` — chat label "retiredchat" is not named'
    );
    expect(body).toContain(`| Wake cards with a retired chat label | 1 |`);
    const lines = summariseOrphanDocsRetiredCards(summary).join('\n');
    expect(lines).toContain('docs/orphan.md');
    expect(lines).toContain('retired-wake-card: docs/agent/team/wake/retiredchat.md');
  });

  it('still publishes a short clean result when there are no findings', async () => {
    const cleanScan: OrphanDocsScan = {
      trackedMarkdown: [
        'README.md',
        'docs/README.md',
        'docs/agent/team/wire/chats.md',
        'docs/agent/team/wake/kindle-dialog-2.md',
        'docs/linked.md',
      ],
      contents: {
        'README.md':
          '[the docs index](./docs/README.md) [wire](./docs/agent/team/wire/chats.md) [live card](./docs/agent/team/wake/kindle-dialog-2.md)',
        'docs/README.md': '| [`linked.md`](./linked.md) | Linked. |',
        'docs/agent/team/wire/chats.md': WIRE,
        'docs/agent/team/wake/kindle-dialog-2.md': card('kindle-dialog-2'),
        'docs/linked.md': '# Linked\n',
      },
    };
    const published: OrphanDocsRetiredCardsSummary[] = [];
    const summary = await orphanDocsRetiredCards({
      cwd: process.cwd(),
      baseSha: BASE,
      now: NOW,
      scan: cleanScan,
      publishReport: (value) => {
        published.push(value);
      },
    });

    expect(published).toHaveLength(1);
    expect(summary.clean).toBe(true);
    expect(summary.totalFindings).toBe(0);
    const body = formatOrphanDocsReport(summary);
    expect(body.startsWith(ISSUE_MARKER)).toBe(true);
    expect(body).toContain('Clean result: no orphan docs pages and no retired wake cards');
    expect(body).toContain('| Orphan docs pages | 0 |');
    expect(body).toContain('| Wake cards with a retired chat label | 0 |');
    expect(summariseOrphanDocsRetiredCards(summary)[0]).toContain('Clean');
  });

  it('never publishes in a dry run and marks the report as a dry run', async () => {
    const summary = await orphanDocsRetiredCards({
      cwd: process.cwd(),
      baseSha: BASE,
      now: NOW,
      dryRun: true,
      scan: simulatedScan(),
    });
    expect(summary.dryRun).toBe(true);
    expect(formatOrphanDocsReport(summary)).toContain(
      'Dry run: the rolling issue was not changed.'
    );
  });
});
