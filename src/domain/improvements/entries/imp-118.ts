/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Development Page Is Called Development Again.
 * PART 2 — FOR AI / DEVELOPERS: IMP-118, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-118.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_118: ImprovementEntry = {
  id: 'IMP-118',
  title: 'Development Page Is Called Development Again',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/App.tsx',
    'src/domain/improvementRegistry.ts',
    'src/components/DevelopmentScreen.tsx',
    'src/components/DevelopmentErrorBoundary.tsx',
    'src/components/SettingsAndSyncScreen.tsx',
    'src/components/AboutModal.tsx',
    'src/components/PromptsDirectoryScreen.tsx',
    'src/components/SuggestionsBacklogScreen.tsx',
    'src/components/DiagnosticsAndSupportPanel.tsx',
    'src/storage/weatherForecast.ts',
  ],
  invariants: [
    {
      filePath: 'src/components/routes/development.tsx',
      requiredSubstrings: ["label: 'Development'"],
      forbiddenSubstrings: ['The Development'],
      rationale:
        'The old settings-section title was the page name by accident; keeping it out of the route table is the point of this entry. The route label moved out of the boot shell with IMP-410.',
    },
    {
      filePath: 'src/components/DevelopmentScreen.tsx',
      requiredSubstrings: ['Development'],
      forbiddenSubstrings: ['The Development'],
      rationale:
        'User-visible copy must not reintroduce the section title as a page name.',
    },
  ],
};
