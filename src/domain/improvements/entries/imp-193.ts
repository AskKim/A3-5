/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: List Every Prompt in the Directory, Including the Preflight Step Library.
 * PART 2 — FOR AI / DEVELOPERS: IMP-193, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-193.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_193: ImprovementEntry = {
  id: 'IMP-193',
  title: 'List Every Prompt in the Directory, Including the Preflight Step Library',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/domain/promptsCatalog.ts',
    'src/components/PromptsDirectoryScreen.tsx',
    'vite.config.ts',
    'src/domain/__tests__/promptsCatalog.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/promptsCatalog.ts',
      requiredSubstrings: ['isCataloguedPromptPath', 'PROMPTS_CATALOG_NON_PROMPT_SEGMENTS'],
    },
    {
      filePath: 'src/components/PromptsDirectoryScreen.tsx',
      requiredSubstrings: ["import.meta.glob('/prompts/**/*.md'"],
    },
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['collectPromptFiles'],
    },
    {
      filePath: 'src/domain/__tests__/promptsCatalog.test.ts',
      requiredSubstrings: [
        'prompts/preflight/uni/run/core-hygiene.md',
        'expect(paths).toEqual(',
        'expect(stepPrompts).toHaveLength(',
      ],
    },
  ],
};
