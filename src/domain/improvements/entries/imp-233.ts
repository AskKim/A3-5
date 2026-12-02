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
  status: 'active',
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
      rationale:
        'These three types are the shared vocabulary every screen and storage mapper names; a stray barn type re-enters through the domain barrel and pulls the old wording back with it.',
    },
    {
      filePath: 'src/domain/workspaceBackupParsing.ts',
      requiredSubstrings: ['rawSettings.workspaceName || rawSettings.warrenName', "typeof rawSettings.workspaceNameOnboarded === 'boolean'"],
      rationale:
        'A backup written before the rename carries the old keys; without the fallback the stored name silently reverts to the default on import. The reader moved here with IMP-475, so the pin follows the code.',
    },
    {
      filePath: 'src/domain/syncOutbox.ts',
      requiredSubstrings: ["const fieldName = op.field_name;", 'settings as unknown as Record<string, unknown>'],
      rationale:
        'A device still on the old build sends the old field names, which must land on the current property rather than create a key the store never reads.',
    },
    {
      filePath: 'src/storage/sqliteRowMappers.ts',
      requiredSubstrings: ['String(sRow.workspace_name)', 'extraSettings.workspaceNameOnboarded'],
      rationale:
        'The physical column and the extra-settings key are data contracts; the mapper is the only place allowed to know the old spelling.',
    },
    {
      filePath: 'src/storage/opfsStorage.ts',
      requiredSubstrings: ['snapSettings?.workspaceName', 'parsed.workspaceName', 'JSON.stringify(next)'],
      rationale:
        'The archive listing reads snapshots written by earlier builds, and the prior-use sentinel is the guard against mistaking a wiped database for a fresh install, so it must work in both directions.',
    },
  ],
};
