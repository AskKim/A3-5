/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A refactor entry, in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-410 (one module per route, outside the boot-locked shell).
 * Registered through `./index.ts`; its prose lives in `../prose/imp-408.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_410: ImprovementEntry = {
  id: 'IMP-410',
  claimToken: 'be1caaf8-0867-4f30-bdcb-a782362db675',
  title: 'One Module Per Route, Outside The Boot-Locked Shell',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'src/App.tsx',
    'src/components/routes/index.tsx',
    'src/components/routes/types.ts',
    'src/components/ShellModals.tsx',
    'scripts/hidden-omission-plan.ts',
    'scripts/vite-plugin-omit-hidden-screens.ts',
    'scripts/verify-hidden-omission.ts',
    'src/app/__tests__/hiddenOmissionPlan.test.ts',
    'src/components/__tests__/moduleGating.render.test.tsx',
  ],
  invariants: [
    {
      filePath: 'src/App.tsx',
      requiredSubstrings: ['ROUTE_VIEWS[route].render(routeContext)'],
      },
      {
      filePath: 'src/components/ShellModals.tsx',
      requiredSubstrings: ['lazyNamedRoute'],
    },
    {
      filePath: 'src/components/routes/index.tsx',
      requiredSubstrings: [
        'ROUTE_VIEWS: Record<WorkspaceRoute, RouteView>',
        'ROUTE_LABELS: Record<WorkspaceRoute, string>',
      ],
    },
    {
      filePath: 'scripts/hidden-omission-plan.ts',
      requiredSubstrings: ['ROUTE_DIRECTORY', 'loadRouteSources', 'importer'],
    },
  ],
};
