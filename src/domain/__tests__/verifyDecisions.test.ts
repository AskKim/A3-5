/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the decision-ledger checker rejects a broken entry and accepts the
 * ledger the repository actually ships.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `scripts/verify-decisions.ts` is the gate; this suite pins its rules. Each case builds a throwaway
 * repo root with only the files a `where` or an invariant names, so the checks are exercised without
 * touching the real tree. The last case validates `docs/decisions/decisions.json` as it ships.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { validateDecisions, type DecisionLedger } from '../../../scripts/verify-decisions';

const SCRIPTS = { 'verify:decisions': 'tsx scripts/verify-decisions.ts' } as const;
const roots: string[] = [];

function fixtureRoot(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'decisions-'));
  roots.push(root);
  for (const [relPath, content] of Object.entries(files)) {
    const absolute = path.join(root, relPath);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, content, 'utf8');
  }
  return root;
}

function ledger(decisions: DecisionLedger['decisions']): DecisionLedger {
  return { version: 1, decisions };
}

const RULE_ROW = {
  id: '2026-12-04-a-rule',
  decidedOn: '2026-12-04',
  decision: 'Keep the rule.',
  why: 'Because it is load-bearing.',
  level: 'rule',
  status: 'active',
  where: 'AGENTS.md',
} as const;

afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

describe('decision ledger gate', () => {
  it('accepts a complete rule row and a gated row whose invariant holds', () => {
    const root = fixtureRoot({ 'AGENTS.md': 'canonical rules', 'tsconfig.json': '"alwaysStrict": true' });
    const problems = validateDecisions(
      ledger([
        RULE_ROW,
        {
          id: '2026-12-04-a-gate',
          decidedOn: '2026-12-04',
          decision: 'Gate it.',
          why: 'So it cannot drift.',
          level: 'gated',
          status: 'active',
          where: 'tsconfig.json',
          gate: 'verify:decisions',
          invariants: [{ filePath: 'tsconfig.json', requiredSubstrings: ['alwaysStrict'] }],
        },
      ]),
      root,
      SCRIPTS
    );
    expect(problems).toEqual([]);
  });

  it('rejects a duplicate id, a bad date and an id that disagrees with its date', () => {
    const root = fixtureRoot({ 'AGENTS.md': 'canonical rules' });
    const problems = validateDecisions(
      ledger([
        RULE_ROW,
        { ...RULE_ROW },
        { ...RULE_ROW, id: '2026-02-30-not-a-date', decidedOn: '2026-02-30' },
        { ...RULE_ROW, id: '2026-12-04-mismatched', decidedOn: '2026-12-03' },
      ]),
      root,
      SCRIPTS
    );
    expect(problems.some((line) => line.includes('duplicate id'))).toBe(true);
    expect(problems.some((line) => line.includes('not a real calendar date'))).toBe(true);
    expect(problems.some((line) => line.includes('must begin with its decidedOn date'))).toBe(true);
  });

  it('accepts a repo-qualified where that names another repository', () => {
    const root = fixtureRoot({ 'AGENTS.md': 'canonical rules' });
    const problems = validateDecisions(
      ledger([{ ...RULE_ROW, id: '2026-12-04-other-repo', where: 'AskKim/buffy agent/WORKING_TOGETHER.md' }]),
      root,
      SCRIPTS
    );
    expect(problems).toEqual([]);
  });

  it('rejects a rule row with no where, a missing path, an unknown gate and invariants off a gated row', () => {
    const root = fixtureRoot({ 'AGENTS.md': 'canonical rules' });
    const problems = validateDecisions(
      ledger([
        { ...RULE_ROW, where: undefined },
        { ...RULE_ROW, id: '2026-12-04-missing-path', where: 'docs/nope.md' },
        { ...RULE_ROW, id: '2026-12-04-bad-gate', gate: 'verify:nonexistent' },
        { ...RULE_ROW, id: '2026-12-04-soft-invariant', invariants: [{ filePath: 'AGENTS.md', requiredSubstrings: ['canonical'] }] },
        { ...RULE_ROW, id: '2026-12-04-gated-bare', level: 'gated' },
      ]),
      root,
      SCRIPTS
    );
    expect(problems.some((line) => line.includes('rule rows require where'))).toBe(true);
    expect(problems.some((line) => line.includes('where does not exist'))).toBe(true);
    expect(problems.some((line) => line.includes('is not a package.json script'))).toBe(true);
    expect(problems.some((line) => line.includes('invariants are only allowed on a gated row'))).toBe(true);
    expect(problems.some((line) => line.includes('needs a gate, invariants, or both'))).toBe(true);
  });

  it('rejects a failing invariant and accepts a superseded row that names a live decision', () => {
    const root = fixtureRoot({
      'AGENTS.md': 'canonical rules',
      'src/gone.ts': 'export const kept = 1;',
      'src/bad.ts': 'export const kept = 1; // removedSubstring',
    });
    const broken = validateDecisions(
      ledger([
        {
          id: '2026-12-04-old-rule',
          decidedOn: '2026-12-04',
          decision: 'An old rule.',
          why: 'It was replaced.',
          level: 'gated',
          status: 'superseded',
          supersededBy: '2026-12-04-a-rule',
          where: 'src/gone.ts',
          invariants: [{ filePath: 'src/gone.ts', requiredSubstrings: ['removedSubstring'] }],
        },
        RULE_ROW,
      ]),
      root,
      SCRIPTS
    );
    expect(broken).toEqual([]);

    const failing = validateDecisions(
      ledger([
        {
          id: '2026-12-04-live-gate',
          decidedOn: '2026-12-04',
          decision: 'A live gate.',
          why: 'So it cannot drift.',
          level: 'gated',
          status: 'active',
          where: 'src/bad.ts',
          invariants: [
            { filePath: 'src/bad.ts', requiredSubstrings: ['export const kept = 1;'], forbiddenSubstrings: ['removedSubstring'] },
          ],
        },
        { ...RULE_ROW, id: '2026-12-04-orphan', status: 'superseded', supersededBy: '2026-12-04-nope' },
      ]),
      root,
      SCRIPTS
    );
    expect(failing.some((line) => line.includes('still contains "removedSubstring"'))).toBe(true);
    expect(failing.some((line) => line.includes('supersededBy names no decision'))).toBe(true);
  });

  it('accepts the ledger the repository ships', () => {
    const root = process.cwd();
    const raw = fs.readFileSync(path.join(root, 'docs/decisions/decisions.json'), 'utf8');
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as {
      scripts: Record<string, string>;
    };
    expect(validateDecisions(JSON.parse(raw), root, manifest.scripts)).toEqual([]);
  });
});
