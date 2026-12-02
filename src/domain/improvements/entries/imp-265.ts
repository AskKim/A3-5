/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Unify the Three Drifted ISO Date Parsers.
 * PART 2 — FOR AI / DEVELOPERS: IMP-265, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-265.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_265: ImprovementEntry = {
  id: 'IMP-265',
  title: 'Unify the Three Drifted ISO Date Parsers',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/domain/models.ts',
    'src/domain/growthAnalytics.ts',
    'src/domain/pedigreeAnalytics.ts',
    'src/domain/reportGenerators.ts',
    'src/domain/__tests__/modelsDateParsing.test.ts',
    'scripts/chunk-budget.json',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'docs/code-spaghetti-audit.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/models.ts',
      requiredSubstrings: ['export function parseIsoUtcMs', 'Number.isFinite(ms) ? ms : null'],
      rationale: 'One parser, one contract: `null` for anything that is not a real calendar date.',
    },
    {
      filePath: 'src/domain/reportGenerators.ts',
      requiredSubstrings: ['parseIsoUtcMs'],
      forbiddenSubstrings: ['function parseIsoUtcMs('],
      rationale: 'A local copy here is what dropped `.trim()` and split report ranges from analytics.',
    },
    {
      filePath: 'src/domain/growthAnalytics.ts',
      requiredSubstrings: ['parseIsoUtcMs'],
      forbiddenSubstrings: ['function parseIsoUtcMs('],
      rationale: 'Growth charts must read the same date contract as reports, not a copy.',
    },
    {
      filePath: 'src/domain/pedigreeAnalytics.ts',
      requiredSubstrings: ['parseIsoUtcMs'],
      forbiddenSubstrings: ['function parseIsoUtcMs('],
      rationale: 'Pedigree age maths must read the same date contract as reports, not a copy.',
    },
  ],
};
