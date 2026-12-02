/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Any Registered Module Can Be Hidden, Framework or Content.
 * PART 2 — FOR AI / DEVELOPERS: IMP-287, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-287.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_287: ImprovementEntry = {
  id: 'IMP-287',
  title: 'Any Registered Module Can Be Hidden, Framework or Content',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/app/appConfig.ts',
    'src/App.tsx',
    'src/components/__tests__/moduleGating.render.test.tsx',
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/app/ModuleHider.ts',
      requiredSubstrings: [
        'APP_MODULES.some(',
        "module.status === 'active'",
        'LEGACY_FEATURE_MODULE_IDS.map',
      ],
      rationale:
        'The legacy switches must stay a render of the registry; a second hardcoded `enabled: true` is how a hidden module keeps answering on.',
    },
    {
      filePath: 'src/App.tsx',
      requiredSubstrings: [
        'const openHubDoor = isAppRouteEnabled(ROUTES.importExport) ? openImportExportHub : undefined',
      ],
      rationale:
        'One derived opener is what removes every import/export door at once; calling the raw callback from a banner leaves a button that navigates nowhere.',
    },
    {
      filePath: 'src/components/routes/home.tsx',
      requiredSubstrings: ['onOpenImportExportHub={openHubDoor}'],
      rationale:
        'One derived opener is what removes every import/export door at once; calling the raw callback from a banner leaves a button that navigates nowhere.',
    },
    {
      filePath: 'src/components/__tests__/moduleGating.render.test.tsx',
      requiredSubstrings: ['isModuleEnabled(config, moduleId)', 'pre-registry feature switches'],
      rationale:
        'The sweep is the proof that hiding is category-blind; it fails the moment a registration is exempted or the two switches drift apart.',
    },
  ],
};
