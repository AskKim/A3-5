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
      rationale:
        'The app must consume the domain format constant, not own a second literal; IMP-229 then deleted the pre-rename tag entirely, so the app reads exactly one value.',
    },
    {
      filePath: 'src/domain/encryptedExport.ts',
      requiredSubstrings: ["ENCRYPTED_ENVELOPE_FORMAT = 'pedigree-encrypted-v1'"],
      rationale:
        'This module is the only place the envelope value is written down; IMP-229 removed the pre-rename tag once the owner confirmed no encrypted file from this app has ever existed outside it.',
    },
    {
      filePath: 'src/domain/syncAndExports.ts',
      requiredSubstrings: ['generateEvansPedigreeHtml'],
      forbiddenSubstrings: ['generateEvansHtmPedigree'],
      rationale:
        'The Evans printable is the only generator that abbreviated the output format and reversed the noun order; keeping the rename stops the family from splitting again.',
    },
    {
      filePath: 'src/features/backup-vault/portableVault.ts',
      requiredSubstrings: ["'engine-portable-vault-v1'"],
      forbiddenSubstrings: ['core-portable-vault-v1'],
      rationale:
        'The portable-vault envelope tag is a persisted id that used the reserved word core; it was never released, so it is safe to keep on the layer vocabulary rather than the old core prefix.',
    },
  ],
};
