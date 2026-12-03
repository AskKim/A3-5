/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Module Status Is the Single Visibility Gate for Screens, Routes and Chunks.
 * PART 2 — FOR AI / DEVELOPERS: IMP-283, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-283.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_283: ImprovementEntry = {
  id: 'IMP-283',
  title: 'Module Status Is the Single Visibility Gate for Screens, Routes and Chunks',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/app/appConfig.ts',
    'src/app/README.md',
    'src/engine/primitives/appConfig.ts',
    'src/domain/deepLinkRoutes.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/App.tsx',
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/HerdScreen.tsx',
    'src/components/SettingsAndSyncScreen.tsx',
    'src/components/__tests__/moduleGating.render.test.tsx',
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/hydrogen_module_gating.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/app/ModuleHider.ts',
      requiredSubstrings: ['export function isAppRouteEnabled', 'isModuleEnabled(config, routeId)'],
    },
    {
      filePath: 'src/App.tsx',
      requiredSubstrings: ['isAppRouteEnabled(store.route) ? store.route : ROUTES.home', 'isAppRouteEnabled(entry.route)'],
    },
    {
      filePath: 'src/components/SpeciesDashboardScreen.tsx',
      requiredSubstrings: ['isAppRouteEnabled(moduleId)', 'HUB_BLOCK_MODULE_IDS'],
    },
    {
      filePath: 'src/components/herd/HerdCareJournal.tsx',
      requiredSubstrings: ["isAppRouteEnabled('healthReference')"],
    },
    {
      filePath: 'src/components/settings-sync/SettingsOverviewPanel.tsx',
      requiredSubstrings: ["isAppRouteEnabled('healthReference') && onOpenHealthReference", 'Health Library'],
    },
    {
      filePath: 'src/domain/deepLinkRoutes.ts',
      requiredSubstrings: ['isRouteEnabled?: (route: DeepLinkableRouteName) => boolean'],
    },
  ],
};
