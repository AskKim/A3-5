/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Admin Owns the Prompts Directory and the Suggestion Backlog.
 * PART 2 — FOR AI / DEVELOPERS: IMP-296, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-296.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_296: ImprovementEntry = {
  id: 'IMP-296',
  title: 'Admin Owns the Prompts Directory and the Suggestion Backlog',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/app/ModuleHider.ts',
    'src/app/adminModuleReference.ts',
    'src/app/README.md',
    'src/app/__tests__/moduleHider.test.ts',
    'src/App.tsx',
    'src/components/AdminScreen.tsx',
    'src/components/SettingsAndSyncScreen.tsx',
    'src/components/README.md',
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/registry-part-05.ts',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/app/moduleHiderIds.ts',
      requiredSubstrings: ["MODULE_OWNERS", "prompts: 'admin',", "suggestions: 'admin',"],
    },
    {
      filePath: 'src/app/adminModuleReference.ts',
      requiredSubstrings: ['Follows Admin', 'Suggestion Backlog it owns'],
    },
    {
      filePath: 'src/components/AdminScreen.tsx',
      requiredSubstrings: ['all three screens and their shortcuts together'],
    },
  ],
};
