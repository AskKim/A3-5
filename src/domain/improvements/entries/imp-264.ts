/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Give the App Shell One Spelling per Route Name.
 * PART 2 — FOR AI / DEVELOPERS: IMP-264, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-264.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_264: ImprovementEntry = {
  id: 'IMP-264',
  title: 'Give the App Shell One Spelling per Route Name',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/App.tsx',
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/registry-part-02.ts',
    'src/domain/improvements/registry-part-03.ts',
    'src/domain/improvements/registry-part-04.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'docs/code-spaghetti-audit.md',
  ],
  invariants: [
    {
      filePath: 'src/App.tsx',
      requiredSubstrings: ['ROUTES.herd'],
      forbiddenSubstrings: ["setRoute('home')", "setRoute('settings')", "route === 'importExport'"],
      rationale:
        'The map is the fix and a bare route id at a call site is the regression: one entry plus one constant is what keeps a renamed screen from type-checking into an empty page.',
    },
    {
      filePath: 'src/components/routes/index.tsx',
      requiredSubstrings: ['export const ROUTES = {'],
      forbiddenSubstrings: ["setRoute('home')", "setRoute('settings')", "route === 'importExport'"],
      rationale:
        'The map is the fix and a bare route id at a call site is the regression: one entry plus one constant is what keeps a renamed screen from type-checking into an empty page.',
    },
  ],
};
