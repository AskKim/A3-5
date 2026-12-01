/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Settings is wired by one builder instead of 32 attributes inside the app
 * shell, so the shell no longer has to know which store key answers which prop.
 * PART 2 — FOR AI / DEVELOPERS: IMP-391, the last builder of `handoff-store-facade-adoption`.
 * Registered through `./index.ts`, which is generated; its prose lives in `../prose/imp-391.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_391: ImprovementEntry = {
  id: 'IMP-391',
  claimToken: 'd4c73fc7-b3ae-4ef6-bbff-79247746b8ed',
  title: 'Settings Gets A Store-Facade Builder Like The Other Three Screens',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'src/components/settingsScreenStoreProps.ts',
    'src/components/__tests__/settingsScreenStoreProps.test.tsx',
    'src/components/README.md',
    'src/App.tsx',
    'src/domain/improvementRegistry.ts',
    'MODULES.md',
    'EXTRACTION_INVENTORY.md',
    'docs/plans/handoff-store-facade-adoption.yaml',
    'src/domain/improvements/claims/IMP-391.json',
    'src/domain/improvements/entries/imp-391.ts',
    'src/domain/improvements/prose/imp-391.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/settingsScreenStoreProps.ts',
      requiredSubstrings: [
        'buildSettingsScreenProps',
        'calendarModuleEnabled ? store.exportTasksToCalendar : undefined',
      ],
      rationale:
        'The calendar gate is the one decision in this mapping that is not a rename: moving it into the shell would make the screen\'s launcher depend on who renders it, which is what the seam removes.',
    },
    {
      filePath: 'src/components/routes/settings.tsx',
      requiredSubstrings: ['buildSettingsScreenProps({'],
      rationale:
        'The settings route keeps one spread and no per-prop mapping; a hand-added attribute beside it is the regression this entry measures. The spread moved out of the boot shell with IMP-408.',
    },
    {
      filePath: 'src/components/__tests__/settingsScreenStoreProps.test.tsx',
      requiredSubstrings: ["describe('buildSettingsScreenProps'", 'calendarModuleEnabled: false'],
      rationale:
        'The off-state of the calendar module is the only branch a typecheck cannot prove; without this case a dropped gate still compiles.',
    },
  ],
};
