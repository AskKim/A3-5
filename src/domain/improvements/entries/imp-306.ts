/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Last App Config Compat Shim Is Gone.
 * PART 2 — FOR AI / DEVELOPERS: IMP-306, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-306.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_306: ImprovementEntry = {
  id: 'IMP-306',
  title: 'The Last App Config Compat Shim Is Gone',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/app/ModuleHider.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/components/SettingsAndSyncScreen.tsx',
    'src/app/README.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ["'../app/ModuleHider'"],
    },
    {
      filePath: 'src/app/README.md',
      requiredSubstrings: ['ModuleHider.ts'],
      forbiddenSubstrings: ['pedigreeAppConfig.ts'],
    },
  ],
};
