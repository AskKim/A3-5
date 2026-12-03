/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The workspace settings screen is a composition shell. Its overview header and
 * its six subunit sections now live in `src/components/settings-sync/`, its state, probes, locks and
 * handlers live in one bindings hook, and the 3,042-line screen is 476 lines that mount them.
 * PART 2 — FOR AI / DEVELOPERS: IMP-597, the `SettingsAndSyncScreen` slice of
 * `handoff-component-decomposition`. Every moved block is byte-verbatim; the equivalence harness
 * dumps 13 states from a worktree pinned at the pre-split tip 319dfe70 and from the landed tree and compares them.
 * Allocated from `claims/IMP-597.json` (claimToken below). Registered through the generated
 * `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_597: ImprovementEntry = {
  id: 'IMP-597',
  claimToken: 'bce3b636-95e5-4c8f-a0e4-739621d31e5c',
  title: 'The Settings And Sync Screen Is A Composition Shell Over Named Panels',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/components/SettingsAndSyncScreen.tsx',
    'src/components/settings-sync/SettingsOverviewPanel.tsx',
    'src/components/settings-sync/IdentitySection.tsx',
    'src/components/settings-sync/SpeciesStandardsSection.tsx',
    'src/components/settings-sync/StorageMemorySection.tsx',
    'src/components/settings-sync/AppearanceSection.tsx',
    'src/components/settings-sync/CalendarSection.tsx',
    'src/components/settings-sync/BackupInstallShortcutsSection.tsx',
    'src/components/settings-sync/settingsSyncTypes.tsx',
    'src/components/settings-sync/useSettingsSyncBindings.tsx',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-597.json',
    'src/domain/improvements/entries/imp-597.ts',
    'src/domain/improvements/prose/imp-597.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/settings-sync/SettingsOverviewPanel.tsx',
      requiredSubstrings: [
        'export function SettingsOverviewPanel',
        'Quick Launchers &amp; System Tools',
        'Open All',
      ],
    },
    {
      filePath: 'src/components/settings-sync/IdentitySection.tsx',
      requiredSubstrings: [
        'export function IdentitySection',
        'id={`${baseId}-section-identity`}',
      ],
    },
    {
      filePath: 'src/components/settings-sync/SpeciesStandardsSection.tsx',
      requiredSubstrings: ['export function SpeciesStandardsSection', 'Kilograms (Metric)'],
    },
    {
      filePath: 'src/components/settings-sync/StorageMemorySection.tsx',
      requiredSubstrings: ['export function StorageMemorySection', 'opfsSupported'],
    },
    {
      filePath: 'src/components/settings-sync/AppearanceSection.tsx',
      requiredSubstrings: ['export function AppearanceSection', 'handleApplyPreset'],
    },
    {
      filePath: 'src/components/settings-sync/CalendarSection.tsx',
      requiredSubstrings: ['export function CalendarSection', 'calendarImportOpen'],
    },
    {
      filePath: 'src/components/settings-sync/BackupInstallShortcutsSection.tsx',
      requiredSubstrings: ['export function BackupInstallShortcutsSection', 'Prefer native Android APK with hardware printing'],
    },
    {
      filePath: 'src/components/settings-sync/settingsSyncTypes.tsx',
      requiredSubstrings: [
        'export interface SettingsAndSyncScreenProps',
        'export const SETTINGS_SECTION_IDS',
        'export function createDefaultSubunitOpenMap',
      ],
    },
    {
      filePath: 'src/components/settings-sync/useSettingsSyncBindings.tsx',
      requiredSubstrings: [
        'export function useSettingsSyncBindings',
        'export type SettingsSyncBindings = ReturnType<typeof useSettingsSyncBindings>',
        'normalizeCalendarSyncSettings',
      ],
    },
    {
      filePath: 'src/components/SettingsAndSyncScreen.tsx',
      requiredSubstrings: [
        "from './settings-sync/CalendarSection'",
        'useSettingsSyncBindings(props)',
      ],
    },
  ],
};
