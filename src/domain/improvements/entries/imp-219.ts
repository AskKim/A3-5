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
      rationale:
        'Writers and readers share the one short prefix, so export and import cannot drift apart; the pre-rename spelling is gone entirely (IMP-257).',
    },
    {
      filePath: 'src/storage/sqliteIdbPersistence.ts',
      requiredSubstrings: ["IDB_DB_NAME = 'pedigree_local_db'"],
      rationale:
        'The herd database has one declaration and one on-disk name; the pre-rename name it used to copy from was retired in IMP-257.',
    },
    {
      filePath: 'src/domain/importers/csvStarterTemplate.ts',
      requiredSubstrings: ["'free-pedigree-starter-template.csv'"],
      rationale:
        'This is the boundary marker: a user download keeps the product name while internal ids are clipped, so a future sweep must not clip this one too.',
    },
    {
      filePath: 'src/domain/__tests__/binder.test.ts',
      requiredSubstrings: ["'free-pedigree-archive.zip'"],
      rationale:
        'A downloaded archive filename stands for what the user sees in their downloads folder, so the test fixture keeps the branded spelling.',
    },
    {
      filePath: 'src/domain/calendarExport.ts',
      requiredSubstrings: ['@pedigree.local', 'pedigree-task:'],
      rationale:
        'The UID domain and event-id salt are identity keys, renamed once here before any install synced a calendar; the forbidden tokens stop the old keys coming back and duplicating events.',
    },
  ],
};
