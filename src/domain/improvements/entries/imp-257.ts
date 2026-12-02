/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Retire the Pre-Rename Brand Spellings.
 * PART 2 — FOR AI / DEVELOPERS: IMP-257, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-257.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_257: ImprovementEntry = {
  id: 'IMP-257',
  title: 'Retire the Pre-Rename Brand Spellings',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/domain/formatTags.ts',
    'src/app/pedigreeAppWiring.ts',
    'src/domain/p2pSyncProtocol.ts',
    'src/domain/importers/pedigreeOcrParser.ts',
    'src/domain/__tests__/backupVault.test.ts',
    'src/storage/sqliteIdbPersistence.ts',
    'src/storage/localSyncChannels.ts',
    'src/storage/storageProtection.ts',
    'src/storage/crashLogger.ts',
    'src/storage/capturedIdeasStore.ts',
    'src/domain/README.md',
    'src/domain/improvements/registry-part-05.ts',
    'vite.config.ts',
    'scripts/chunk-budget.json',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/sqliteIdbPersistence.ts',
      requiredSubstrings: ["IDB_DB_NAME = 'pedigree_local_db'"],
      forbiddenSubstrings: ['LEGACY_IDB_DB_NAME'],
      rationale:
        'The main database opens under its canonical name only; a legacy constant or a copy-from hop here is what would reopen the old spelling.',
    },
    {
      filePath: 'src/storage/capturedIdeasStore.ts',
      requiredSubstrings: ["IDEAS_IDB_NAME = 'pedigree_ideas_v1'"],
      forbiddenSubstrings: ['LEGACY_IDEAS_IDB_NAME'],
      rationale:
        'Captured ideas are the one store a user writes without noticing; the old database name coming back would send new writes to a name the app no longer reads.',
    },
    {
      filePath: 'src/domain/formatTags.ts',
      requiredSubstrings: ["FORMAT_TAG_PREFIX = 'pedigree-'"],
      forbiddenSubstrings: ['LEGACY_FORMAT_TAG_PREFIX'],
      rationale:
        'One canonical prefix and one matcher is what keeps every writer and reader of backups, vaults, cohorts and canaries on the same tag.',
    },
    {
      filePath: 'src/app/pedigreeAppWiring.ts',
      requiredSubstrings: ["PEDIGREE_VAULT_FORMAT_TAG = 'pedigree-vault-v1'"],
      rationale:
        'The portable vault is the widest restore path; accepting the retired tag again would re-introduce the compatibility branch this change removed.',
    },
  ],
};
