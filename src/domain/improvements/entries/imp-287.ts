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
    },
    {
      filePath: 'src/App.tsx',
      requiredSubstrings: [
        'const openHubDoor = isAppRouteEnabled(ROUTES.importExport) ? openImportExportHub : undefined',
      ],
    },
    {
      filePath: 'src/components/routes/home.tsx',
      requiredSubstrings: ['onOpenImportExportHub={openHubDoor}'],
    },
    {
      filePath: 'src/components/__tests__/moduleGating.render.test.tsx',
      requiredSubstrings: ['isModuleEnabled(config, moduleId)', 'pre-registry feature switches'],
    },
  ],
};
