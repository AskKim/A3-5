/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the prompt changelog can only be produced one way, and that a
 * hand-edited or malformed entry is refused instead of landing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Prompt-ledger contract tests (`src/domain/ledgerContract.ts`). The improvement ledger retired into
 * `docs/decisions/decisions.json`, gated by `npm run verify:decisions`; `PROMPT_CHANGES.md` still
 * renders from `src/domain/promptRegistry.ts` under the header and entry shape pinned here.
 */
import { describe, expect, it } from 'vitest';
import {
  clipLedgerProse,
  evaluateLedgerContract,
  evaluateLedgerFreshness,
  formatLedgerHeader,
  isRealCalendarDate,
} from '../ledgerContract';

function withHeader(entries: string[]): string {
  return [...formatLedgerHeader('prompt-changes'), '', ...entries].join('\n');
}

const KEPT_ENTRY = [
  '## master_system_prompt 2026-12-04 — point the rules at the decision ledger',
  'Prompt:     prompts/master_system_prompt.md @ 41fb542c',
  'Why:        the improvement ledger it named was retired',
  'Changed:    replaced the logging bullets with the decision-ledger rule',
  'Status:     active',
];

describe('ledgerContract — the prompt changelog', () => {
  it('renders a header that names the regen command and the documented entry shape', () => {
    const header = formatLedgerHeader('prompt-changes').join('\n');
    expect(header).toContain('npm run regen:ledgers');
    expect(header).toContain('## <prompt-name> <version> — one-line summary');
    expect(header).toContain('Supersedes: <previous version> — why it was replaced');
    expect(header).toContain('docs/decisions/NNNN-slug.md');
  });

  it('accepts a contract-shaped entry under an intact header', () => {
    const report = evaluateLedgerContract(withHeader(KEPT_ENTRY), 'prompt-changes');
    expect(report.violations).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.contractEntries).toBe(1);
  });

  it('fails an entry that is missing a required field', () => {
    const entry = KEPT_ENTRY.filter((line) => !line.startsWith('Prompt:'));
    const report = evaluateLedgerContract(withHeader(entry), 'prompt-changes');
    expect(report.violations.some((v) => v.issue.includes('missing required "Prompt:"'))).toBe(true);
  });

  it('fails an entry whose fields are out of order', () => {
    const entry = [KEPT_ENTRY[0], 'Changed: moved', 'Why: because', 'Prompt: prompts/x.md @ abc1234', 'Status: active'];
    const report = evaluateLedgerContract(withHeader(entry), 'prompt-changes');
    expect(report.violations.some((v) => v.issue.includes('fields are out of order'))).toBe(true);
  });

  it('fails a Prompt line that does not name a file and a revision, and a Status outside the vocabulary', () => {
    const entry = [
      KEPT_ENTRY[0],
      'Prompt:     master_system_prompt.md',
      'Why:        because',
      'Changed:    nothing',
      'Status:     done',
    ];
    const report = evaluateLedgerContract(withHeader(entry), 'prompt-changes');
    expect(report.violations.some((v) => v.issue.includes('<path/to/prompt.md> @ <commit-sha or tag>'))).toBe(true);
    expect(report.violations.some((v) => v.issue.includes('invalid Status'))).toBe(true);
  });

  it('requires an ADR pointer when Rejected spans more than two lines', () => {
    const long = withHeader([
      KEPT_ENTRY[0],
      'Prompt:     prompts/master_system_prompt.md @ 41fb542c',
      'Why:        because',
      'Changed:    three lines',
      'Rejected:   first alternative',
      '            second alternative',
      '            third alternative',
      'Status:     active',
    ]);
    const report = evaluateLedgerContract(long, 'prompt-changes');
    expect(report.violations.some((v) => v.issue.includes('promote it to docs/decisions/'))).toBe(true);
  });

  it('treats a heading after the last legacy block as a malformed new entry', () => {
    const markdown = withHeader(['### PRM-001: an old entry', '', '## not the documented shape']);
    const report = evaluateLedgerContract(markdown, 'prompt-changes');
    expect(report.violations.some((v) => v.issue.includes('does not match the documented shape'))).toBe(true);
  });

  it('reports drift between the file on disk and a fresh render', () => {
    const onDisk = withHeader(['## master_system_prompt 2026-12-04 — x', 'Status: active']);
    const regenerated = withHeader([...KEPT_ENTRY]);
    const violations = evaluateLedgerFreshness(onDisk, regenerated);
    expect(violations.length).toBeGreaterThan(0);
    expect(violations[0].issue).toContain('npm run regen:ledgers');
  });
});

describe('ledgerContract — shared helpers', () => {
  it('accepts real calendar dates only', () => {
    expect(isRealCalendarDate('2026-12-04')).toBe(true);
    expect(isRealCalendarDate('2026-02-29')).toBe(false);
    expect(isRealCalendarDate('2026-13-01')).toBe(false);
    expect(isRealCalendarDate('4 December 2026')).toBe(false);
  });

  it('clips prose at a word boundary and never mid-word', () => {
    const clipped = clipLedgerProse('one two three four five six seven eight nine ten', 20);
    expect(clipped.length).toBeLessThanOrEqual(21);
    expect(clipped.endsWith('…')).toBe(true);
    expect(clipped).toContain('one two');
  });
});
