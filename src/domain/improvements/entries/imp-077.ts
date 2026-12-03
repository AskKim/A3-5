/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Settings Consolidation, Collapsible Subunits, Open All Control & Jump Navigation.
 * PART 2 — FOR AI / DEVELOPERS: IMP-077, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02. The object and its `prose/imp-077.ts` are unchanged; `IMPROVEMENTS.md`
 * must render identically, and `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_077: ImprovementEntry = {
  id: 'IMP-077',
  title: 'Settings Consolidation, Collapsible Subunits, Open All Control & Jump Navigation',
  category: 'workflow-polish',
  source: 'session',
  release: 'alpha-3',
  files: ['src/components/SettingsAndSyncScreen.tsx'],
  invariants: [
    {
      filePath: 'src/components/settings-sync/settingsSyncTypes.tsx',
      requiredSubstrings: ['createDefaultSubunitOpenMap'],
    },
    {
      filePath: 'src/components/settings-sync/SettingsOverviewPanel.tsx',
      requiredSubstrings: ['handleToggleOpenAll', 'Open All', 'Collapse All', 'jumpToSection'],
    },
    {
      filePath: 'src/components/settings-sync/SpeciesStandardsSection.tsx',
      requiredSubstrings: ['Species, Workspace &amp; Pedigree Standards'],
    },
    {
      filePath: 'src/components/settings-sync/BackupInstallShortcutsSection.tsx',
      requiredSubstrings: ['Backup, Sync, Install &amp; Shortcuts'],
    },
  ],
};
