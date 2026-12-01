/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A refactor entry, in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-408 (one module per route, outside the boot-locked shell).
 * Registered through `./index.ts`; its prose lives in `../prose/imp-408.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_408: ImprovementEntry = {
  id: 'IMP-408',
  claimToken: '8069a70c-c43b-4a69-adce-430081236b85',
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
      forbiddenSubstrings: ['lazyNamedRoute'],
      rationale:
        'The shell mounting `ROUTE_VIEWS[route]` is what keeps a new screen out of `src/App.tsx`; a lazy screen declared or imported here puts the boot-SHA re-pin back on every screen builder.',
    },
    {
      filePath: 'src/components/routes/index.tsx',
      requiredSubstrings: [
        'ROUTE_VIEWS: Record<WorkspaceRoute, RouteView>',
        'ROUTE_LABELS: Record<WorkspaceRoute, string>',
      ],
      rationale:
        'Both records are total over `WorkspaceRoute`, so a new route id without a module or a label fails the typecheck instead of rendering nothing.',
    },
    {
      filePath: 'scripts/hidden-omission-plan.ts',
      requiredSubstrings: ['ROUTE_DIRECTORY', 'loadRouteSources', 'importer'],
      rationale:
        'The hider reads the route folder, not `src/App.tsx`; reverting to the shell parse would leave every hidden module shipping its screen while the gate still passed.',
    },
  ],
};
