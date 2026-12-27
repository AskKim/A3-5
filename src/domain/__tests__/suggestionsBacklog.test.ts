/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the Saved Suggestions Backlog parser, the idea-text sanitizer and
 * the captured-idea Markdown/JSON exports.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Covers `src/domain/suggestionsBacklog.ts` (previously without a direct test). Covers bad-input
 * parsing, item/sub-bullet continuation rules, severity descriptions, sanitization and both export
 * formats. Pure functions only; no globals touched.
 */

import { describe, expect, it } from 'vitest';
import {
  MAX_CAPTURED_IDEA_LENGTH,
  buildCapturedIdeasJsonExport,
  buildCapturedIdeasMarkdownExport,
  formatSanitizedIdeaForDisplay,
  getBacklogSectionSeverityDescription,
  isValidCapturedIdeaEntry,
  parseSuggestionsBacklogMarkdown,
  sanitizeIdeaInput,
  type CapturedIdeaEntry,
} from '../suggestionsBacklog';

const SAMPLE_BACKLOG = `# **Pedigree** Backlog

> A first audit note with **bold** and [a link](https://example.test).
> NOTE TO FUTURE SELF: ignore this line.

## Overview *Remaining* Work

### Priority 1: Critical **Safety** Fixes
*A short subtitle here.*

1. **Fix crash on save** (\`savePath\`)
- **Impact:** \`save\` can fail
- plain bullet detail
A continuation line for the plain bullet.
2. Second item (\`codeTag\`) **
3. Third item without code tag

### Empty Section
*Nothing here yet.*

### !!!
1. Fallback slug item

Numbered item before any heading:
7. **Orphan item** (\`orphan\`)
First standalone detail line.
`;

describe('parseSuggestionsBacklogMarkdown', () => {
  it('returns an empty parsed backlog for non-string or blank input', () => {
    for (const input of ['', '   \n\t', null, undefined, 42]) {
      const parsed = parseSuggestionsBacklogMarkdown(input as string);
      expect(parsed).toEqual({
        title: 'Pedigree — Saved Suggestions Backlog',
        overviewHeading: null,
        auditNote: null,
        sections: [],
        totalItems: 0,
        isEmpty: true,
      });
    }
  });

  it('parses headings, notes, sections, subtitles, items, code tags, details and continuations', () => {
    const parsed = parseSuggestionsBacklogMarkdown(SAMPLE_BACKLOG);

    expect(parsed.title).toBe('Pedigree Backlog');
    expect(parsed.overviewHeading).toBe('Overview Remaining Work');
    expect(parsed.auditNote).toBe('A first audit note with bold and a link.');
    expect(parsed.totalItems).toBe(5);
    expect(parsed.isEmpty).toBe(false);
    expect(parsed.sections.map((section) => [section.id, section.title, section.subtitle])).toEqual([
      ['priority-1-critical-safety-fixes', 'Priority 1: Critical Safety Fixes', 'A short subtitle here.'],
      ['section-3', '!!!', null],
    ]);

    const first = parsed.sections[0].items[0];
    expect(first).toEqual({
      number: 1,
      title: 'Fix crash on save',
      codeTag: 'savePath',
      details: [
        { lead: 'Impact', text: 'save can fail' },
        { lead: null, text: 'plain bullet detail A continuation line for the plain bullet.' },
      ],
    });
    expect(parsed.sections[0].items[1]).toMatchObject({
      number: 2,
      title: 'Second item',
      codeTag: 'codeTag',
    });
    expect(parsed.sections[0].items[2]).toMatchObject({
      number: 3,
      title: 'Third item without code tag',
      codeTag: null,
      details: [],
    });

    expect(parsed.sections[1].items[0]).toMatchObject({
      number: 1,
      title: 'Fallback slug item',
      codeTag: null,
    });
  });

  it('creates the General Suggestions section for a numbered item before any H3', () => {
    const parsed = parseSuggestionsBacklogMarkdown(
      '0. **Zero becomes one**\n- A bullet before any heading\nOnly a standalone line.\n### Later\n1. Later item'
    );
    expect(parsed.sections).toHaveLength(2);
    expect(parsed.sections[0]).toMatchObject({
      id: 'section-1',
      title: 'General Suggestions',
    });
    expect(parsed.sections[0].items[0]).toEqual({
      number: 1,
      title: 'Zero becomes one',
      codeTag: null,
      details: [{ lead: null, text: 'A bullet before any heading Only a standalone line.' }],
    });
    expect(parsed.sections[1].title).toBe('Later');
    expect(parsed.sections[1].items).toHaveLength(1);
    expect(parsed.totalItems).toBe(2);
  });

  it('keeps a bullet line outside an item out of the parsed items', () => {
    const parsed = parseSuggestionsBacklogMarkdown(
      '# Title\n### Empty\n- bullet with no item\n---\n### Full\n1. **Real item**\nStandalone text.'
    );
    expect(parsed.sections).toHaveLength(1);
    expect(parsed.sections[0].items[0].details).toEqual([{ lead: null, text: 'Standalone text.' }]);
  });
});

describe('getBacklogSectionSeverityDescription', () => {
  it('maps each priority title and falls back to subtitle, colon text or the default', () => {
    expect(getBacklogSectionSeverityDescription({ title: 'Priority 1 items', subtitle: null })).toBe(
      'Critical offline safety, data integrity, or crash fixes'
    );
    expect(getBacklogSectionSeverityDescription({ title: 'Critical safety', subtitle: null })).toBe(
      'Critical offline safety, data integrity, or crash fixes'
    );
    expect(getBacklogSectionSeverityDescription({ title: 'High severity', subtitle: null })).toBe(
      'Critical offline safety, data integrity, or crash fixes'
    );
    expect(getBacklogSectionSeverityDescription({ title: 'Priority 2 polish', subtitle: null })).toBe(
      'Core workflow gaps, performance, and resilience upgrades'
    );
    expect(getBacklogSectionSeverityDescription({ title: 'Medium severity', subtitle: null })).toBe(
      'Core workflow gaps, performance, and resilience upgrades'
    );
    expect(getBacklogSectionSeverityDescription({ title: 'Priority 3 ideas', subtitle: null })).toBe(
      'Low-severity UX polish, pedigree, show & weight analytics'
    );
    expect(getBacklogSectionSeverityDescription({ title: 'Low severity', subtitle: null })).toBe(
      'Low-severity UX polish, pedigree, show & weight analytics'
    );
    expect(
      getBacklogSectionSeverityDescription({ title: 'Priority 4 specialized operations', subtitle: null })
    ).toBe('Larger domain tools, OCR, CRM, ledger & optional cloud');
    expect(
      getBacklogSectionSeverityDescription({ title: 'Specialized operations', subtitle: null })
    ).toBe('Larger domain tools, OCR, CRM, ledger & optional cloud');
    expect(
      getBacklogSectionSeverityDescription({ title: 'Other', subtitle: '  Custom subtitle  ' })
    ).toBe('Custom subtitle');
    expect(getBacklogSectionSeverityDescription({ title: 'Other:  Details here ', subtitle: null })).toBe(
      'Details here'
    );
    expect(getBacklogSectionSeverityDescription({ title: 'Other:', subtitle: null })).toBe(
      'Backlog items grouped under this priority tier'
    );
    expect(getBacklogSectionSeverityDescription({ title: 'No colon', subtitle: null })).toBe(
      'Backlog items grouped under this priority tier'
    );
  });
});

describe('sanitizeIdeaInput and display formatting', () => {
  it('rejects non-text and too-short ideas and falls back for an invalid maximum', () => {
    expect(sanitizeIdeaInput(null)).toEqual({ ok: false, error: 'Idea text must be a non-empty string.' });
    expect(sanitizeIdeaInput('  a  ')).toEqual({
      ok: false,
      error: 'Please enter at least 3 characters for your idea.',
    });
    const fallbackResult = sanitizeIdeaInput('Valid idea', Infinity);
    expect(fallbackResult).toEqual({ ok: true, sanitizedText: 'Valid idea', truncated: false });
    expect(sanitizeIdeaInput('Valid idea', 1)).toEqual({
      ok: true,
      sanitizedText: 'Valid idea',
      truncated: false,
    });
  });

  it('strips markup, controls, headings, code fences and escapes HTML', () => {
    const dirty =
      'Hello <b>world</b> & "friends" ```code```\n\t<script>alert(1)</script>more  ';
    const result = sanitizeIdeaInput(dirty);
    expect(result).toEqual({
      ok: true,
      sanitizedText: 'Hello world &amp; &quot;friends&quot; code more',
      truncated: false,
    });

    const styled = sanitizeIdeaInput('<style>body{}</style>Keep this & that');
    expect(styled).toEqual({
      ok: true,
      sanitizedText: 'Keep this &amp; that',
      truncated: false,
    });

    const headingOnly = sanitizeIdeaInput('## > - 1. Real idea');
    expect(headingOnly).toEqual({
      ok: true,
      sanitizedText: 'Real idea',
      truncated: false,
    });
  });

  it('truncates to the requested maximum and trims trailing space after the cut', () => {
    const result = sanitizeIdeaInput('abcdefghij', 5);
    expect(result).toEqual({ ok: true, sanitizedText: 'abcde', truncated: true });
    expect(sanitizeIdeaInput('a'.repeat(MAX_CAPTURED_IDEA_LENGTH + 5))).toMatchObject({
      ok: true,
      truncated: true,
    });
  });

  it('decodes every escaped entity for display and treats missing text as empty', () => {
    expect(formatSanitizedIdeaForDisplay('&lt;b&gt; &amp; &#39;q&#39; &quot;x&quot;')).toBe(
      '<b> & \'q\' "x"'
    );
    expect(formatSanitizedIdeaForDisplay(undefined as unknown as string)).toBe('');
  });
});

describe('captured idea validation and exports', () => {
  const valid: CapturedIdeaEntry = {
    id: 'idea-1',
    text: 'Add a feeding reminder',
    createdAtIso: '2026-12-27T12:00:00.000Z',
  };

  it('validates only complete captured idea entries', () => {
    expect(isValidCapturedIdeaEntry(valid)).toBe(true);
    expect(isValidCapturedIdeaEntry(null)).toBe(false);
    expect(isValidCapturedIdeaEntry('text')).toBe(false);
    expect(isValidCapturedIdeaEntry([])).toBe(false);
    expect(isValidCapturedIdeaEntry({ ...valid, id: '   ' })).toBe(false);
    expect(isValidCapturedIdeaEntry({ ...valid, text: 'ab' })).toBe(false);
    expect(isValidCapturedIdeaEntry({ ...valid, createdAtIso: '' })).toBe(false);
    expect(isValidCapturedIdeaEntry({ ...valid, createdAtIso: 5 })).toBe(false);
  });

  it('exports an empty Markdown backlog and a populated Markdown list with sanitized text', () => {
    expect(buildCapturedIdeasMarkdownExport([], '2026-12-27T12:00:00.000Z')).toBe(
      '# Pedigree — Pending Captured Ideas\n\nExported: 2026-12-27T12:00:00.000Z\nTotal Ideas: 0\n\n_No pending ideas captured._'
    );

    const markdown = buildCapturedIdeasMarkdownExport(
      [
        valid,
        {
          id: 'idea-2',
          text: 'Line one\nline two <script>x</script>',
          createdAtIso: '2026-12-27T13:00:00.000Z',
        },
      ],
      '2026-12-27T14:00:00.000Z'
    );
    expect(markdown).toBe(
      '# Pedigree — Pending Captured Ideas\n\nExported: 2026-12-27T14:00:00.000Z\nTotal Ideas: 2\n\n1. [2026-12-27T12:00:00.000Z] Add a feeding reminder\n2. [2026-12-27T13:00:00.000Z] Line one line two <script>x</script>\n'
    );
    expect(buildCapturedIdeasMarkdownExport([valid])).toMatch(
      /^# Pedigree — Pending Captured Ideas\n\nExported: \d{4}-\d{2}-\d{2}T/
    );
  });

  it('exports captured ideas as JSON with ids, dates and text kept as stored', () => {
    const json = JSON.parse(
      buildCapturedIdeasJsonExport([valid], '2026-12-27T14:00:00.000Z')
    ) as {
      format: string;
      version: number;
      exportedAtIso: string;
      count: number;
      ideas: CapturedIdeaEntry[];
    };
    expect(json).toEqual({
      format: 'pedigree-captured-ideas',
      version: 1,
      exportedAtIso: '2026-12-27T14:00:00.000Z',
      count: 1,
      ideas: [valid],
    });
    expect(JSON.parse(buildCapturedIdeasJsonExport([]))).toMatchObject({
      count: 0,
      ideas: [],
      exportedAtIso: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
    });
  });
});
