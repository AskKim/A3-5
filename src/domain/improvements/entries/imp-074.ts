/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Settings UI/UX Modernization, Logical Subunits, Title Header & System Links.
 * PART 2 — FOR AI / DEVELOPERS: IMP-074, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02. The object and its `prose/imp-074.ts` are unchanged; `IMPROVEMENTS.md`
 * must render identically, and `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_074: ImprovementEntry = {
  id: 'IMP-074',
  title: 'Settings UI/UX Modernization, Logical Subunits, Title Header & System Links',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/components/SettingsAndSyncScreen.tsx',
    'src/components/AboutModal.tsx',
    'src/App.tsx',
  ],
  invariants: [
    {
      filePath: 'src/components/settings-sync/SettingsOverviewPanel.tsx',
      requiredSubstrings: [
        'Settings &amp; Preferences',
        'onOpenAdmin',
        'handleOpenAboutTrigger',
        'AboutModal',
      ],
    },
    {
      filePath: 'src/components/settingsScreenStoreProps.ts',
      requiredSubstrings: ['onOpenAdmin'],
    },
    {
      filePath: 'src/components/AboutModal.tsx',
      requiredSubstrings: [
        'The Free Pedigree Project',
        '100% On-Device',
        'Zero Telemetry',
        'AGPL-3.0',
      ],
    },
    {
      filePath: 'src/App.tsx',
      requiredSubstrings: ['returnRouteFromPrompts'],
    },
  ],
};
