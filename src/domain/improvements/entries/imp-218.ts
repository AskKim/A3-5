/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Move Persisted Storage and Export Names to the New Brand.
 * PART 2 — FOR AI / DEVELOPERS: IMP-218, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-218.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_218: ImprovementEntry = {
  id: 'IMP-218',
  title: 'Move Persisted Storage and Export Names to the New Brand',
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
    'src/domain/backupVault.ts',
    'src/domain/backupArchive.ts',
    'src/domain/encryptedExport.ts',
    'src/domain/syncAndExports.ts',
    'src/domain/syncOutbox.ts',
    'src/domain/cloudAppFolderSync.ts',
    'src/domain/supportBundle.ts',
    'src/domain/suggestionsBacklog.ts',
    'src/domain/promptRegistry.ts',
    'src/domain/improvementRegistry.ts',
    'src/domain/p2pSyncProtocol.ts',
    'src/features/backup-vault/portableVault.ts',
    'src/app/pedigreeAppWiring.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/sqliteIdbPersistence.ts',
      requiredSubstrings: ["IDB_DB_NAME = 'pedigree_local_db'"],
      forbiddenSubstrings: ['LEGACY_IDB_DB_NAME'],
      rationale:
        'The herd database opens under one name only; IMP-257 removed the copy-from-legacy path because no device has ever written the pre-rename database.',
    },
    {
      filePath: 'src/domain/formatTags.ts',
      requiredSubstrings: ["FORMAT_TAG_PREFIX = 'pedigree-'", 'formatTagMatches'],
      forbiddenSubstrings: ['LEGACY_FORMAT_TAG_PREFIX'],
      rationale:
        'Writers and readers go through the canonical prefix and this one matcher; IMP-257 deleted the pre-rename prefix because no backup was ever written under it.',
    },
    {
      filePath: 'src/domain/encryptedExport.ts',
      requiredSubstrings: ["ENCRYPTED_ENVELOPE_FORMAT = 'pedigree-encrypted-v1'"],
      forbiddenSubstrings: ["LEGACY_ENCRYPTED_ENVELOPE_FORMAT = 'pedigree-encrypted-v1'"],
      rationale:
        'Passphrase-encrypted archives are the hardest files to recover by hand, so the envelope value stays declared in one place; the pre-rename spelling was deleted in IMP-229 because no encrypted file from this app has ever existed outside it.',
    },
    {
      filePath: 'src/storage/localSyncChannels.ts',
      requiredSubstrings: [
        "SYNC_IDB_NAME = 'pedigree_sync_v1'",
        "TAB_SYNC_CHANNEL_NAME = 'pedigree_tab_sync_v1'",
      ],
      rationale:
        'The sync database is renamed by copy, while the BroadcastChannel is renamed outright because two tabs of the same build only ever need to agree with each other.',
    },
    {
      filePath: 'src/domain/calendarExport.ts',
      requiredSubstrings: ['@pedigree.local', 'pedigree-task:'],
      rationale:
        'Both are identity keys: once a device or Google account has synced an event, changing them makes the next sync create a duplicate instead of updating it. They were renamed once, before any install synced a calendar (IMP-219), and must not move again.',
    },
  ],
};
