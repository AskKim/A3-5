/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Give the Encrypted Envelope One Source of Truth and Bring the Never-Launched Export Formats Current.
 * PART 2 — FOR AI / DEVELOPERS: IMP-224, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-224.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_224: ImprovementEntry = {
  id: 'IMP-224',
  title: 'Give the Encrypted Envelope One Source of Truth and Bring the Never-Launched Export Formats Current',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/app/pedigreeAppWiring.ts',
    'src/domain/encryptedExport.ts',
    'src/domain/syncAndExports.ts',
    'src/features/backup-vault/portableVault.ts',
    'src/domain/__tests__/modularLayerArchitecture.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/app/pedigreeAppWiring.ts',
      requiredSubstrings: ['ENCRYPTED_ENVELOPE_FORMAT'],
      forbiddenSubstrings: ['PEDIGREE_ENCRYPTED_ENVELOPE_FORMAT', 'PEDIGREE_LEGACY_ENCRYPTED_ENVELOPE_FORMAT', 'LEGACY_ENCRYPTED_ENVELOPE_FORMAT'],
    },
    {
      filePath: 'src/domain/encryptedExport.ts',
      requiredSubstrings: ["ENCRYPTED_ENVELOPE_FORMAT = 'pedigree-encrypted-v1'"],
    },
    {
      filePath: 'src/domain/syncAndExports.ts',
      requiredSubstrings: ['generateEvansPedigreeHtml'],
      forbiddenSubstrings: ['generateEvansHtmPedigree'],
    },
    {
      filePath: 'src/features/backup-vault/portableVault.ts',
      requiredSubstrings: ["'engine-portable-vault-v1'"],
      forbiddenSubstrings: ['core-portable-vault-v1'],
    },
  ],
};
