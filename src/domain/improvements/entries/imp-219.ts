/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Clip Internal Identifiers Down to the Content-Neutral Pedigree Token.
 * PART 2 — FOR AI / DEVELOPERS: IMP-219, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-219.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_219: ImprovementEntry = {
  id: 'IMP-219',
  title: 'Clip Internal Identifiers Down to the Content-Neutral Pedigree Token',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/domain/formatTags.ts',
    'src/storage/sqliteIdbPersistence.ts',
    'src/storage/localSyncChannels.ts',
    'src/storage/capturedIdeasStore.ts',
    'src/storage/crashLogger.ts',
    'src/storage/storageProtection.ts',
    'src/storage/cloudAppFolderSync.ts',
    'src/storage/p2pLanChannel.ts',
    'src/storage/opfsStorage.ts',
    'src/storage/vetDocsFolder.ts',
    'src/app/appConfig.interface.ts',
    'src/app/pedigreeAppWiring.ts',
    'src/domain/calendarExport.ts',
    'src/domain/encryptedExport.ts',
    'src/domain/backupVault.ts',
    'src/domain/backupArchive.ts',
    'src/domain/syncAndExports.ts',
    'src/domain/syncOutbox.ts',
    'src/domain/cloudAppFolderSync.ts',
    'src/domain/supportBundle.ts',
    'src/domain/suggestionsBacklog.ts',
    'src/domain/promptRegistry.ts',
    'src/domain/improvementRegistry.ts',
    'src/domain/p2pSyncProtocol.ts',
    'src/features/backup-vault/portableVault.ts',
    'src/domain/improvements/registry-part-05.ts',
    'src/domain/README.md',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/formatTags.ts',
      requiredSubstrings: ["FORMAT_TAG_PREFIX = 'pedigree-'"],
    },
    {
      filePath: 'src/storage/sqliteIdbPersistence.ts',
      requiredSubstrings: ["IDB_DB_NAME = 'pedigree_local_db'"],
    },
    {
      filePath: 'src/domain/importers/csvStarterTemplate.ts',
      requiredSubstrings: ["'free-pedigree-starter-template.csv'"],
    },
    {
      filePath: 'src/domain/__tests__/binder.test.ts',
      requiredSubstrings: ["'free-pedigree-archive.zip'"],
    },
    {
      filePath: 'src/domain/calendarExport.ts',
      requiredSubstrings: ['@pedigree.local', 'pedigree-task:'],
    },
  ],
};
