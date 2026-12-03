/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The developer console is a composition shell. Its header, telemetry strip,
 * tier matrix, workspace switcher and four workspaces now live in `src/components/development/`, and
 * the 2,788-line screen is 751 lines of hooks, probes and guards that mount them.
 * PART 2 — FOR AI / DEVELOPERS: IMP-596, the `DevelopmentScreen` slice of
 * `handoff-component-decomposition`. Every moved block is byte-verbatim; the equivalence harness
 * dumps 32 states from a worktree pinned at dcb0c274 and from this tree and compares them.
 * Allocated from `claims/IMP-596.json` (claimToken below). Registered through the generated
 * `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_596: ImprovementEntry = {
  id: 'IMP-596',
  claimToken: '09e0391d-a38f-408c-a74c-41146498d3ec',
  title: 'The Developer Console Is A Composition Shell Over Named Panels',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/components/DevelopmentScreen.tsx',
    'src/components/development/DevelopmentHeader.tsx',
    'src/components/development/HostTelemetryStrip.tsx',
    'src/components/development/CapabilityMatrix.tsx',
    'src/components/development/ConsoleWorkspaceTabs.tsx',
    'src/components/development/StorageWorkspace.tsx',
    'src/components/development/RuntimeSyncWorkspace.tsx',
    'src/components/development/LogsSupportWorkspace.tsx',
    'src/components/development/MaintenanceWorkspace.tsx',
    'src/components/development/developmentTypes.ts',
    'src/components/development/runtimeBrowserMatrix.ts',
    'src/components/__tests__/developmentPanels.render.test.tsx',
    'src/components/__tests__/runtimeBrowserMatrix.test.ts',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-596.json',
    'src/domain/improvements/entries/imp-596.ts',
    'src/domain/improvements/prose/imp-596.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/development/DevelopmentHeader.tsx',
      requiredSubstrings: ['export function DevelopmentHeader', 'onBackToSettings'],
    },
    {
      filePath: 'src/components/development/HostTelemetryStrip.tsx',
      requiredSubstrings: ['aria-label="Host telemetry summary"', 'export function HostTelemetryStrip'],
    },
    {
      filePath: 'src/components/development/CapabilityMatrix.tsx',
      requiredSubstrings: ['data-permanent-tier-hierarchy="true"', 'DEVICE_CAPABILITY_TIER_LIST'],
    },
    {
      filePath: 'src/components/development/ConsoleWorkspaceTabs.tsx',
      requiredSubstrings: ['aria-label="Developer tool sections"', 'export function ConsoleWorkspaceTabs'],
    },
    {
      filePath: 'src/components/development/StorageWorkspace.tsx',
      requiredSubstrings: ['role="tabpanel"', 'export function StorageWorkspace'],
    },
    {
      filePath: 'src/components/development/RuntimeSyncWorkspace.tsx',
      requiredSubstrings: ['role="tabpanel"', 'used by The Free'],
    },
    {
      filePath: 'src/components/development/LogsSupportWorkspace.tsx',
      requiredSubstrings: ['role="tabpanel"', 'export function LogsSupportWorkspace'],
    },
    {
      filePath: 'src/components/development/MaintenanceWorkspace.tsx',
      requiredSubstrings: ['DestructiveResetLab'],
    },
    {
      filePath: 'src/components/development/developmentTypes.ts',
      requiredSubstrings: ['export interface DevelopmentScreenProps', 'export interface BrowserMatrixEntry'],
    },
    {
      filePath: 'src/components/development/runtimeBrowserMatrix.ts',
      requiredSubstrings: ['export function buildBrowserMatrixEntries'],
    },
    {
      filePath: 'src/components/DevelopmentScreen.tsx',
      requiredSubstrings: ["from './development/CapabilityMatrix'", "from './development/StorageWorkspace'"],
    },
  ],
};
