/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The developer console is now a composition shell over eight panels and a shared type surface, and its markup is byte-identical.
 * PART 2 — FOR AI / DEVELOPERS: IMP-577 — `DevelopmentScreen.tsx` (2,788 → 751 lines) split into `src/components/development/`; see the prose entry for the state matrix and hashes.
 */
import type { ImprovementEntry } from '../types';

export const IMP_577: ImprovementEntry = {
  id: 'IMP-577',
  claimToken: '2ff5a997-c082-4e81-b996-513c2065b23b',
  title: 'The Developer Console Is A Composition Shell',
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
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
    'src/domain/improvements/entries/imp-577.ts',
    'src/domain/improvements/prose/imp-577.ts',
    'src/domain/improvements/claims/IMP-577.json',
  ],
  invariants: [
    { filePath: 'src/components/development/DevelopmentHeader.tsx', requiredSubstrings: ['export function DevelopmentHeader(', 'Open All Sections'] },
    { filePath: 'src/components/development/HostTelemetryStrip.tsx', requiredSubstrings: ['export function HostTelemetryStrip(', 'Detected Hardware Class'] },
    { filePath: 'src/components/development/CapabilityMatrix.tsx', requiredSubstrings: ['export function CapabilityMatrix(', 'data-permanent-tier-hierarchy="true"'] },
    { filePath: 'src/components/development/ConsoleWorkspaceTabs.tsx', requiredSubstrings: ['export function ConsoleWorkspaceTabs(', 'role="tablist"'] },
    { filePath: 'src/components/development/StorageWorkspace.tsx', requiredSubstrings: ['export function StorageWorkspace(', 'Run Quota Pre-Flight Probe'] },
    { filePath: 'src/components/development/RuntimeSyncWorkspace.tsx', requiredSubstrings: ['export function RuntimeSyncWorkspace(', 'Connectivity Governor'] },
    { filePath: 'src/components/development/LogsSupportWorkspace.tsx', requiredSubstrings: ['export function LogsSupportWorkspace(', 'Seed Sample Testing Data'] },
    { filePath: 'src/components/development/MaintenanceWorkspace.tsx', requiredSubstrings: ['export function MaintenanceWorkspace(', 'DestructiveResetLab'] },
    { filePath: 'src/components/development/developmentTypes.ts', requiredSubstrings: ['export interface DevelopmentScreenProps', 'export interface LiveResourceSnapshot'] },
    { filePath: 'src/components/development/runtimeBrowserMatrix.ts', requiredSubstrings: ['export function buildBrowserMatrixEntries(', "'WebAssembly (SQLite)'"] },
    { filePath: 'src/components/DevelopmentScreen.tsx', requiredSubstrings: ["from './development/StorageWorkspace'", "from './development/MaintenanceWorkspace'"], forbiddenSubstrings: ['data-permanent-tier-hierarchy'] },
  ],
};
