/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The specialist panels, the prompts directory, the native shell bridge and the
 * web file-action utility now have tests over the paths they were missing — the largest unclaimed
 * dark cluster left after IMP-592.
 * PART 2 — FOR AI / DEVELOPERS: IMP-593, the execution of `handoff-coverage-gaps-7` from the measured
 * 2026-12-03 report on 59323285 (pedigreeBridge 81.60 %, webFileActions 68.30 %, BreedingCalendarPanel
 * 50.62 %, CarrierTraitCombobox 32.75 %, FacilityPenBoard 43.69 %, PairingComparisonMatrix 53.95 %,
 * CoatExplorerSandbox 50.00 %, PromptsDirectoryScreen 3.38 %, webSqliteAdapter 93.07 % lines).
 * Allocated from `claims/IMP-593.json` (claimToken below). Registered through the generated
 * `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_593: ImprovementEntry = {
  id: 'IMP-593',
  claimToken: '47ad04a4-604d-45c9-a4c3-650a90d3b69e',
  title: 'The Specialist Panels, Prompts Directory, Native Bridge And File Actions Are Tested',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/native/__tests__/pedigreeBridgePlatformCalls.test.ts',
    'src/utils/__tests__/webFileActionsBranches.test.ts',
    'src/components/__tests__/breedingCalendarPanelFlows.render.test.tsx',
    'src/components/__tests__/carrierTraitComboboxFlows.render.test.tsx',
    'src/components/__tests__/facilityPenBoardFlows.render.test.tsx',
    'src/components/__tests__/pairingComparisonMatrixFlows.render.test.tsx',
    'src/components/__tests__/coatExplorerSandboxFlows.render.test.tsx',
    'src/components/__tests__/promptsDirectoryScreenFlows.render.test.tsx',
    'src/storage/__tests__/webSqliteAdapterResiduals2.test.ts',
    'docs/plans/handoff-coverage-gaps-7.yaml',
    'src/domain/improvements/claims/IMP-593.json',
    'src/domain/improvements/entries/imp-593.ts',
    'src/domain/improvements/prose/imp-593.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/native/__tests__/pedigreeBridgePlatformCalls.test.ts',
      requiredSubstrings: ['Native storage bridge unavailable', 'BLOCKED_MALFORMED_URL'],
    },
    {
      filePath: 'src/utils/__tests__/webFileActionsBranches.test.ts',
      requiredSubstrings: ['downloaded', 'cancelled'],
    },
    {
      filePath: 'src/components/__tests__/breedingCalendarPanelFlows.render.test.tsx',
      requiredSubstrings: ['No rabbit breeding events', 'Workspace Schedule (1)'],
    },
    {
      filePath: 'src/components/__tests__/carrierTraitComboboxFlows.render.test.tsx',
      requiredSubstrings: ['No matching presets', 'Keep typing to add a custom entry.'],
    },
    {
      filePath: 'src/components/__tests__/facilityPenBoardFlows.render.test.tsx',
      requiredSubstrings: ['occupied · 3/4 head', 'Assign Anyway'],
    },
    {
      filePath: 'src/components/__tests__/pairingComparisonMatrixFlows.render.test.tsx',
      requiredSubstrings: ['Lowest Risk', 'King Crimson'],
    },
    {
      filePath: 'src/components/__tests__/coatExplorerSandboxFlows.render.test.tsx',
      requiredSubstrings: ['Broken Chestnut Agouti', 'What-If Rabbit Offspring Projections'],
    },
    {
      filePath: 'src/components/__tests__/promptsDirectoryScreenFlows.render.test.tsx',
      requiredSubstrings: ['No new scripts found', 'Live folder endpoint unavailable'],
    },
    {
      filePath: 'src/storage/__tests__/webSqliteAdapterResiduals2.test.ts',
      requiredSubstrings: ['newer version of the app', 'Legacy Survivor'],
    },
  ],
};
