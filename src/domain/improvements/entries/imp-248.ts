/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finish the content-word sweep: Workspace, Facility and Bench everywhere.
 * PART 2 — FOR AI / DEVELOPERS: IMP-248, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-248.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_248: ImprovementEntry = {
  id: 'IMP-248',
  title: 'Finish the content-word sweep: Workspace, Facility and Bench everywhere',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/App.tsx',
    'index.html',
    'vite.config.ts',
    'src/app/appConfig.interface.ts',
    'src/domain/models.ts',
    'src/domain/bench.ts',
    'src/domain/journal.ts',
    'src/domain/sqliteRowMappers.ts',
    'src/domain/sqliteRowWriters.ts',
    'src/domain/backupArchive.ts',
    'src/domain/syncAndExports.ts',
    'src/domain/calendarExport.ts',
    'src/domain/pedigreePrintStyles.ts',
    'src/domain/themePalette.ts',
    'src/domain/facilityBoard.ts',
    'src/domain/sampleData.ts',
    'src/storage/webSqliteAdapter.ts',
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/models.ts',
      requiredSubstrings: ["workspaceName: 'My Workspace'", "'Maintenance',"],
    },
    {
      filePath: 'src/domain/bench.ts',
      requiredSubstrings: ['Bench Weight Check', 'Bench Note'],
    },
    {
      filePath: 'src/domain/pedigreePrintStyles.ts',
      requiredSubstrings: ['Classic Sage', 'My Theme'],
    },
  ],
};
