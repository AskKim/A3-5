/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The six things that made the app hard to read or follow for low-vision,
 * keyboard and screen-reader users are fixed, and the measurements that proved them are re-run.
 * PART 2 — FOR AI / DEVELOPERS: IMP-380. Registered through `./index.ts`, which is generated.
 */

import type { ImprovementEntry } from '../types';

export const IMP_380: ImprovementEntry = {
  id: 'IMP-380',
  claimToken: 'bdef26a2-e2e1-480c-ba0c-135b2f4c543b',
  title: 'WCAG 2.2 AA Remediation — Measured Contrast, One Heading Per Route, Live Route Titles',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'src/engine/primitives/themeColor.ts',
    'src/domain/themePalette.ts',
    'src/index.css',
    'src/hooks/workspaceStore/workspaceRoutes.ts',
    'src/hooks/useRouteChrome.ts',
    'src/components/RouteHeading.tsx',
    'src/components/HomeSpeciesScreen.tsx',
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/ReportsScreen.tsx',
    'src/components/DevelopmentScreen.tsx',
    'src/components/EconomicsLedgerScreen.tsx',
    'src/components/FounderAndHeritabilityPanel.tsx',
    'src/components/GrowthAndSurvivalLab.tsx',
    'src/components/JudgeNotebookScreen.tsx',
    'src/components/MileageTaxPanel.tsx',
    'src/components/PairingComparisonMatrix.tsx',
    'src/components/ModuleReferenceScreen.tsx',
    'src/utils/useAccessibleDialog.ts',
    'src/App.tsx',
    'src/domain/improvementRegistry.ts',
    'src/components/BreedingScreen.tsx',
    'src/components/PedigreeScreen.tsx',
    'src/components/FounderAndHeritabilityPanel.tsx',
    'src/components/SpeciesMemoScreen.tsx',
    'scripts/verify-a11y-targets.ts',
    'scripts/verify-reflow.ts',
    'scripts/verify-reflow-browser.ts',
    'scripts/reflow-browser-sample.ts',
    'src/domain/__tests__/reflowBrowserSample.test.ts',
    'scripts/verify-sweep-parity.ts',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/engine/primitives/themeColor.ts',
      requiredSubstrings: ['controlBorder', 'mixHexColor(ink, surface, 0.3)'],
    },
    {
      filePath: 'src/index.css',
      requiredSubstrings: [
        '--workspace-control-border',
        'forced-colors: active',
        ".flex-wrap > *:not([class*='min-w-'])",
        "label:has(> input[type='checkbox'])",
      ],
    },
    {
      filePath: 'src/components/RouteHeading.tsx',
      requiredSubstrings: ['SHELL_HEADING_ROUTES', 'useRouteChrome'],
    },
    {
      filePath: 'src/utils/useAccessibleDialog.ts',
      requiredSubstrings: ['inertBackground', "bodyEl.style.overflow = 'hidden'"],
    },
    {
      filePath: 'scripts/verify-reflow.ts',
      requiredSubstrings: ['SWEPT_ROUTES', 'MAX_DECLARED_FLOOR', 'min-w-0'],
    },
    {
      filePath: 'src/components/BenchScreen.tsx',
      requiredSubstrings: ['flex-1 min-w-0 min-h-[46px]'],
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: ['"dataChunkKiB":'],
    },
  ],
};
