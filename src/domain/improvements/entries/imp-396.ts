/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The export buttons now say what they export, the staged-file tray stops
 * calling a spreadsheet a ZIP, a merge says what it does with your copy, and the cloud toggle stops
 * asking to enable something that is already on.
 * PART 2 — FOR AI / DEVELOPERS: IMP-396 (click-through audit label slice). Registered through
 * `./index.ts`; its prose lives in `../prose/imp-396.ts` so the strings stay out of the data chunk.
 */
import type { ImprovementEntry } from '../types';

export const IMP_396: ImprovementEntry = {
  id: 'IMP-396',
  claimToken: '7c3c3013-fae7-487a-90ad-6fc199bf192f',
  title: 'Export And Import Labels Name What They Act On',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'src/components/ImportExportHubScreen.tsx',
    'src/components/ExternalImporterPanel.tsx',
    'src/components/CloudAppFolderSyncPanel.tsx',
    'src/domain/syncAndExports.ts',
    'src/domain/__tests__/exportersRegistry.test.ts',
  ],
  invariants: [
    {
      filePath: 'src/components/ImportExportHubScreen.tsx',
      requiredSubstrings: ['A matched record is replaced only when the file copy is newer'],
      rationale:
        'The extension alone labelled every spreadsheet and every pedigree document the same; the registry name is the only thing that separates them — the button itself now lives in `importExport/ExportersSection.tsx`, pinned below.',
    },
    {
      filePath: 'src/components/importExport/ExportersSection.tsx',
      requiredSubstrings: ['exp.name'],
      rationale:
        'The exporter button label is the one place the registry name reaches the owner; after the section moved out of the hub screen this is where that contract has to hold.',
    },
    {
      filePath: 'src/components/ExternalImporterPanel.tsx',
      requiredSubstrings: ["'Staged Files'", "'File'"],
      rationale:
        'Without the universal-importer branch the tray calls a staged .csv a ZIP again, which is what the audit reported.',
    },
    {
      filePath: 'src/domain/__tests__/exportersRegistry.test.ts',
      requiredSubstrings: ['distinct display name', 'new Set(names).size'],
      rationale:
        'Two exporters may share an extension but never a name; this is the check that keeps a future exporter from collapsing two buttons into one label.',
    },
  ],
};