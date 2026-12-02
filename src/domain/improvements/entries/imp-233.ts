/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Rename the Application-State Model Cluster to the Workspace Vocabulary.
 * PART 2 — FOR AI / DEVELOPERS: IMP-233, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-233.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_233: ImprovementEntry = {
  id: 'IMP-233',
  title: 'Rename the Application-State Model Cluster to the Workspace Vocabulary',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'superseded',
  supersededBy: 'IMP-231',
  files: [
    'src/domain/models.ts',
    'src/domain/syncAndExports.ts',
    'src/domain/workspaceBackupParsing.ts',
    'src/domain/syncOutbox.ts',
    'src/domain/inputSanitization.ts',
    'src/storage/sqliteRowMappers.ts',
    'src/storage/sqliteRowWriters.ts',
    'src/storage/opfsStorage.ts',
    'src/components/HomeSpeciesScreen.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/models.ts',
      requiredSubstrings: ['export interface WorkspaceSettings', 'export interface WorkspaceSnapshot', 'export interface WorkspaceTask'],
      forbiddenSubstrings: ['export interface BarnSettings', 'export interface BarnDatabaseSnapshot', 'export interface BarnTask'],

    },
    {
      filePath: 'src/domain/workspaceBackupParsing.ts',
      requiredSubstrings: ['rawSettings.workspaceName || rawSettings.warrenName', "typeof rawSettings.workspaceNameOnboarded === 'boolean'"],

    },
    {
      // The merge half of the outbox split out of syncOutbox.ts (syncOutbox/merge.ts).
      filePath: 'src/domain/syncOutbox/merge.ts',
      requiredSubstrings: ["const fieldName = op.field_name;", 'settings as unknown as Record<string, unknown>'],

    },
    {
      filePath: 'src/storage/sqliteRowMappers.ts',
      requiredSubstrings: ['String(sRow.workspace_name)', 'extraSettings.workspaceNameOnboarded'],

    },
    {
      filePath: 'src/storage/opfsStorage.ts',
      requiredSubstrings: ['snapSettings?.workspaceName', 'parsed.workspaceName', 'JSON.stringify(next)'],

    },
  ],
};
