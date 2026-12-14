/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A rule copied word for word into two rule files drifts, because fixing one
 * copy leaves the other teaching the old version. These tests prove the new gate finds such a copy,
 * lets the two files the platform deliberately pins the same bullet into keep it, ignores the
 * licence header, shared commands in code fences and short lines, and finds the repository itself
 * free of repeated rule text.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `scripts/verify-rule-duplication.ts` (`extractBlocks`, `findDuplicatedBlocks`,
 * `collectBlocks`) with synthetic rule files, then scans the real `AGENTS.md` and `docs/agent/`
 * pages, so a duplicate reintroduced into the tree fails the suite and not only `verify:gates`.
 */

import { describe, expect, it } from 'vitest';
import {
  AGENTS_PATH,
  PINNED_CARRIERS,
  collectBlocks,
  extractBlocks,
  findDuplicatedBlocks,
  normalizeRuleBlock,
} from '../../../scripts/verify-rule-duplication';

const RULE =
  '- **Claim before you start:** run `npm run plans:claim -- claim --plan handoff-<topic> --mine <label>` ' +
  'so two chats never work one plan, and a refused claim means another chat claims it.';

const SHORT = '- **Pin:** see `AGENTS.md`.';

describe('normalizeRuleBlock', () => {
  it('collapses wrapping and indentation but keeps the words', () => {
    expect(normalizeRuleBlock('- **Rule:**\n   two   lines\n')).toBe('- **Rule:** two lines');
  });
});

describe('extractBlocks', () => {
  it('rejoins a wrapped bullet into the one block a reader sees', () => {
    const raw = `- **Claim before you start:** run \`npm run plans:claim\` so two chats never work one\n  plan, and a refused claim means another chat claims it, so take a different plan instead.\n`;
    const blocks = extractBlocks(raw, 'page.md');
    expect(blocks).toHaveLength(1);
    expect(blocks[0]?.text).toContain('take a different plan instead');
    expect(blocks[0]?.path).toBe('page.md');
  });

  it('skips the licence header, tables, comments and blocks under the floor', () => {
    const raw = [
      'SPDX-FileCopyrightText: 2024-2026 AskKim',
      'SPDX-License-Identifier: AGPL-3.0-or-later',
      '',
      '| Command | What it fails on |',
      '| --- | --- |',
      '',
      '<!-- generated note that is long enough to pass the floor if it were counted -->',
      '',
      SHORT,
      '',
    ].join('\n');
    expect(extractBlocks(raw, 'page.md')).toEqual([]);
  });

  it('ignores a command shared inside fenced code, because a snippet is not a rule paragraph', () => {
    const fence = '```bash\nnpm run verify:gates\nnpm run verify:coverage\n```\n';
    expect(extractBlocks(fence, 'page.md')).toEqual([]);
  });
});

describe('findDuplicatedBlocks', () => {
  it('flags one rule written word for word in two files', () => {
    const findings = findDuplicatedBlocks([
      ...extractBlocks(RULE, 'AGENTS.md'),
      ...extractBlocks(RULE, 'docs/agent/OTHER_PAGE.md'),
    ]);
    expect(findings).toHaveLength(1);
    expect(findings[0]?.files).toEqual(['AGENTS.md', 'docs/agent/OTHER_PAGE.md']);
    expect(findings[0]?.bytes).toBe(Buffer.byteLength(RULE, 'utf8'));
  });

  it('lets the pinned carriers hold the same bullet, which verify:agent-config requires', () => {
    const blocks = [
      ...extractBlocks(RULE, AGENTS_PATH),
      ...extractBlocks(RULE.replace(/\s+/g, ' '), 'docs/agent/rules/ENGINE_DIGEST.md'),
    ];
    expect(findDuplicatedBlocks(blocks)).toEqual([]);
  });

  it('flags a third copy of a pinned bullet, the drift this gate exists for', () => {
    const findings = findDuplicatedBlocks([
      ...extractBlocks(RULE, AGENTS_PATH),
      ...extractBlocks(RULE, PINNED_CARRIERS[1] as string),
      ...extractBlocks(RULE, 'docs/agent/rules/WORK_ORDER_PROTOCOL.md'),
    ]);
    expect(findings).toHaveLength(1);
    expect(findings[0]?.files).toEqual([
      'AGENTS.md',
      'docs/agent/rules/ENGINE_DIGEST.md',
      'docs/agent/rules/WORK_ORDER_PROTOCOL.md',
    ]);
  });

  it('ignores a paragraph repeated inside one file, which is not a second home for a rule', () => {
    const blocks = [...extractBlocks(RULE, 'AGENTS.md'), ...extractBlocks(RULE, 'AGENTS.md')];
    expect(findDuplicatedBlocks(blocks)).toEqual([]);
  });
});

describe('the repository rules', () => {
  it('hold no rule block repeated word for word across AGENTS.md and the docs/agent pages', () => {
    const { sources, blocks } = collectBlocks(process.cwd());
    expect(sources).toContain('AGENTS.md');
    expect(sources).toContain('docs/agent/rules/WORK_ORDER_PROTOCOL.md');
    expect(sources).toContain('docs/agent/platforms/gemini.md');
    expect(findDuplicatedBlocks(blocks)).toEqual([]);
  });
});
