/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Framework Capabilities Are Gated Inside the Hub and Settings.
 * PART 2 — FOR AI / DEVELOPERS: IMP-291, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-291.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_291: ImprovementEntry = {
  id: 'IMP-291',
  title: 'Framework Capabilities Are Gated Inside the Hub and Settings',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/components/ImportExportHubScreen.tsx',
    'src/components/SettingsAndSyncScreen.tsx',
    'src/App.tsx',
    'src/components/SchedulerGantt.tsx',
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/__tests__/backupExportSurfaces.render.test.tsx',
    'src/components/__tests__/schedulerGantt.render.test.tsx',
    'docs/code-spaghetti-audit.md',
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/ImportExportHubScreen.tsx',
      requiredSubstrings: [
        'const EXPORTER_MODULE_IDS',
        "const csvImportEnabled = isAppRouteEnabled('csv-importer')",
        "const peerSyncEnabled = isAppRouteEnabled('p2p-sync')",
      ],
      rationale:
        'The hub is where every framework capability becomes a button; a predicate missing here leaves a hidden module fully usable.',
    },
    {
      filePath: 'src/components/SettingsAndSyncScreen.tsx',
      requiredSubstrings: [
        "const calendarModuleEnabled = isAppRouteEnabled('ics-calendar')",
        "const peerSyncModuleEnabled = isAppRouteEnabled('p2p-sync')",
      ],
      rationale:
        'Settings holds the second door into the calendar and sync modules; gating only the hub would leave its subunit and preview notice behind.',
    },
    {
      filePath: 'src/components/SchedulerGantt.tsx',
      requiredSubstrings: ['p2pSyncEnabled?: boolean', 'p2pSyncEnabled && showP2pDrawer'],
      rationale:
        'The scheduler drawer pairs devices over the LAN; leaving it ungated keeps the peer-sync module reachable from a content screen.',
    },
    {
      filePath: 'src/components/__tests__/backupExportSurfaces.render.test.tsx',
      requiredSubstrings: [
        'ImportExportHubScreen framework-module gating',
        "HIDDEN_MODULES.add('csv-exporter')",
      ],
      rationale:
        'The test is what proves a framework flip reaches the hub instead of only unmounting its route.',
    },
  ],
};
